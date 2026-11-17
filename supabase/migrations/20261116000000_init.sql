-- Dashboard Truco — schema inicial
-- Aplique com `npx supabase db push` (Supabase CLI) ou cole no SQL Editor do Supabase.
-- As regras do placar aqui espelham src/lib/domain/score.ts. Mantenha os dois em sincronia.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tipos
create type public.match_mode as enum ('ao_vivo', 'ja_jogada');
create type public.match_status as enum ('em_andamento', 'encerrada', 'cancelada');
create type public.team_side as enum ('us', 'them');
create type public.admin_role as enum ('owner', 'admin');
create type public.score_event_kind as enum ('registro', 'ponto', 'edicao');

-- ---------------------------------------------------------------- tabelas
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  created_at timestamptz not null default now()
);

create table public.championships (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id),
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  team_size smallint not null default 3 check (team_size between 1 and 3),
  target_points smallint not null default 12 check (target_points between 1 and 30),
  points_per_win smallint not null default 1 check (points_per_win between 1 and 10),
  relegation_count smallint not null default 3 check (relegation_count between 0 and 10),
  play_days smallint[] not null default '{2,4}', -- 0 = domingo … 6 = sábado
  starts_on date,
  ends_on date,
  share_token text not null unique
    default translate(encode(gen_random_bytes(18), 'base64'), '+/=', '-_'),
  status text not null default 'ativo' check (status in ('ativo', 'encerrado')),
  created_at timestamptz not null default now()
);

create table public.championship_admins (
  championship_id uuid not null references public.championships (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role public.admin_role not null default 'admin',
  primary key (championship_id, profile_id)
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  championship_id uuid not null references public.championships (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  nickname text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index players_unique_name on public.players (championship_id, lower(name));

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  championship_id uuid not null references public.championships (id) on delete cascade,
  number integer not null,
  mode public.match_mode not null,
  status public.match_status not null default 'em_andamento',
  score_us smallint not null default 0 check (score_us between 0 and 30),
  score_them smallint not null default 0 check (score_them between 0 and 30),
  winner public.team_side,
  played_at timestamptz not null default now(),
  finished_at timestamptz,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (championship_id, number),
  check ((status = 'encerrada') = (winner is not null))
);
create index matches_by_championship on public.matches (championship_id, played_at desc);

create table public.match_players (
  match_id uuid not null references public.matches (id) on delete cascade,
  player_id uuid not null references public.players (id),
  side public.team_side not null,
  primary key (match_id, player_id)
);

create table public.score_events (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches (id) on delete cascade,
  kind public.score_event_kind not null,
  side public.team_side,
  tap_id uuid,
  score_us_after smallint not null,
  score_them_after smallint not null,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (match_id, tap_id)
);

-- ---------------------------------------------------------------- helpers
create or replace function public.is_admin(p_championship uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from championship_admins
    where championship_id = p_championship and profile_id = auth.uid()
  );
$$;

-- Perfil criado junto com o usuário do Supabase Auth.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)));
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Quem cria o campeonato vira owner.
create or replace function public.add_owner_as_admin()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into championship_admins (championship_id, profile_id, role)
  values (new.id, new.owner_id, 'owner');
  return new;
end;
$$;
create trigger on_championship_created
  after insert on public.championships for each row execute function public.add_owner_as_admin();

-- ---------------------------------------------------------------- regras do placar

-- Cria uma partida: ao vivo (0 × 0) ou já jogada (exatamente um lado no alvo).
create or replace function public.register_match(
  p_championship uuid,
  p_mode public.match_mode,
  p_us uuid[],
  p_them uuid[],
  p_score_us smallint default 0,
  p_score_them smallint default 0,
  p_played_at timestamptz default now()
) returns public.matches
language plpgsql security invoker set search_path = public
as $$
declare
  c championships;
  m matches;
  v_next integer;
begin
  if not is_admin(p_championship) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into c from championships where id = p_championship for update;

  if coalesce(array_length(p_us, 1), 0) <> c.team_size
     or coalesce(array_length(p_them, 1), 0) <> c.team_size then
    raise exception 'invalid_teams: cada lado precisa de % jogadores', c.team_size;
  end if;
  if (select count(distinct x) from unnest(p_us || p_them) x) <> 2 * c.team_size then
    raise exception 'invalid_teams: jogador repetido';
  end if;
  if (select count(*) from players
      where id = any (p_us || p_them) and championship_id = p_championship and active)
     <> 2 * c.team_size then
    raise exception 'invalid_teams: jogador fora do campeonato ou inativo';
  end if;

  if p_mode = 'ja_jogada' then
    if p_score_us < 0 or p_score_them < 0
       or p_score_us > c.target_points or p_score_them > c.target_points
       or ((p_score_us = c.target_points) = (p_score_them = c.target_points)) then
      raise exception 'invalid_score: um time precisa ter exatamente %', c.target_points;
    end if;
  else
    p_score_us := 0;
    p_score_them := 0;
  end if;

  select coalesce(max(number), 0) + 1 into v_next from matches where championship_id = p_championship;

  insert into matches (championship_id, number, mode, status, score_us, score_them, winner,
                       played_at, finished_at, created_by)
  values (
    p_championship, v_next, p_mode,
    case when p_mode = 'ja_jogada' then 'encerrada'::match_status else 'em_andamento'::match_status end,
    p_score_us, p_score_them,
    case when p_mode = 'ja_jogada' then
      case when p_score_us = c.target_points then 'us'::team_side else 'them'::team_side end
    end,
    p_played_at,
    case when p_mode = 'ja_jogada' then now() end,
    auth.uid()
  ) returning * into m;

  insert into match_players (match_id, player_id, side)
  select m.id, x, 'us'::team_side from unnest(p_us) x
  union all
  select m.id, x, 'them'::team_side from unnest(p_them) x;

  insert into score_events (match_id, kind, score_us_after, score_them_after, created_by)
  values (m.id, 'registro', m.score_us, m.score_them, auth.uid());

  return m;
end;
$$;

-- +1 por toque na manilha. Idempotente por p_tap (o cliente gera um uuid por toque).
create or replace function public.add_point(p_match uuid, p_side public.team_side, p_tap uuid default null)
returns public.matches
language plpgsql security invoker set search_path = public
as $$
declare
  m matches;
  v_target smallint;
begin
  select * into m from matches where id = p_match for update;
  if not found then raise exception 'match_not_found'; end if;
  if not is_admin(m.championship_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_tap is not null and exists (select 1 from score_events where match_id = p_match and tap_id = p_tap) then
    return m; -- toque repetido (rede ruim): não conta de novo
  end if;
  if m.status <> 'em_andamento' then
    raise exception 'match_closed: partida encerrada não aceita pontos';
  end if;

  select target_points into v_target from championships where id = m.championship_id;

  if p_side = 'us' then m.score_us := m.score_us + 1; else m.score_them := m.score_them + 1; end if;
  if m.score_us >= v_target then
    m.status := 'encerrada'; m.winner := 'us'; m.finished_at := now();
  elsif m.score_them >= v_target then
    m.status := 'encerrada'; m.winner := 'them'; m.finished_at := now();
  end if;

  update matches
     set score_us = m.score_us, score_them = m.score_them, status = m.status,
         winner = m.winner, finished_at = m.finished_at
   where id = p_match
  returning * into m;

  insert into score_events (match_id, kind, side, tap_id, score_us_after, score_them_after, created_by)
  values (p_match, 'ponto', p_side, p_tap, m.score_us, m.score_them, auth.uid());

  return m;
end;
$$;

-- Editar placar: 0..alvo por lado, recusa alvo × alvo; com alvo fecha, sem alvo (re)abre.
create or replace function public.set_score(p_match uuid, p_us smallint, p_them smallint)
returns public.matches
language plpgsql security invoker set search_path = public
as $$
declare
  m matches;
  v_target smallint;
begin
  select * into m from matches where id = p_match for update;
  if not found then raise exception 'match_not_found'; end if;
  if not is_admin(m.championship_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if m.status = 'cancelada' then raise exception 'match_canceled'; end if;

  select target_points into v_target from championships where id = m.championship_id;

  if p_us < 0 or p_them < 0 or p_us > v_target or p_them > v_target then
    raise exception 'out_of_range: cada lado vai de 0 a %', v_target;
  end if;
  if p_us = v_target and p_them = v_target then
    raise exception 'both_at_target: só um time pode ter %', v_target;
  end if;

  update matches
     set score_us = p_us,
         score_them = p_them,
         status = case when p_us = v_target or p_them = v_target
                       then 'encerrada'::match_status else 'em_andamento'::match_status end,
         winner = case when p_us = v_target then 'us'::team_side
                       when p_them = v_target then 'them'::team_side end,
         finished_at = case when p_us = v_target or p_them = v_target
                            then coalesce(finished_at, now()) end
   where id = p_match
  returning * into m;

  insert into score_events (match_id, kind, score_us_after, score_them_after, created_by)
  values (p_match, 'edicao', m.score_us, m.score_them, auth.uid());

  return m;
end;
$$;

-- ---------------------------------------------------------------- ranking
-- Pontos, vitórias e posição. Zona de rebaixamento e últimas 5 ficam em
-- src/lib/domain/standings.ts (a mesma ordem: pontos, aproveitamento, nome).
create or replace view public.standings with (security_invoker = true) as
with results as (
  select mp.player_id, (mp.side = m.winner) as won
  from public.match_players mp
  join public.matches m on m.id = mp.match_id
  where m.status = 'encerrada'
),
agg as (
  select p.id as player_id, p.championship_id, p.name,
         count(*) filter (where r.won) as wins,
         count(*) filter (where not r.won) as losses
  from public.players p
  left join results r on r.player_id = p.id
  where p.active
  group by p.id, p.championship_id, p.name
)
select a.player_id, a.championship_id, a.name, a.wins, a.losses,
       a.wins * c.points_per_win as points,
       case when a.wins + a.losses > 0
            then round(100.0 * a.wins / (a.wins + a.losses))::int else 0 end as win_pct,
       row_number() over (
         partition by a.championship_id
         order by a.wins * c.points_per_win desc,
                  case when a.wins + a.losses > 0
                       then a.wins::numeric / (a.wins + a.losses) else 0 end desc,
                  a.name
       ) as position
from agg a
join public.championships c on c.id = a.championship_id;

-- ---------------------------------------------------------------- link público (só leitura)
create or replace function public.public_championship(p_token text)
returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'championship', jsonb_build_object(
      'id', c.id, 'name', c.name, 'team_size', c.team_size,
      'target_points', c.target_points, 'points_per_win', c.points_per_win,
      'relegation_count', c.relegation_count),
    'players', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name) order by p.name)
      from players p where p.championship_id = c.id and p.active), '[]'::jsonb),
    'matches', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'number', m.number, 'status', m.status,
        'score_us', m.score_us, 'score_them', m.score_them, 'winner', m.winner,
        'played_at', m.played_at,
        'us', (select coalesce(jsonb_agg(mp.player_id), '[]'::jsonb) from match_players mp
               where mp.match_id = m.id and mp.side = 'us'),
        'them', (select coalesce(jsonb_agg(mp.player_id), '[]'::jsonb) from match_players mp
                 where mp.match_id = m.id and mp.side = 'them')
      ) order by m.number desc)
      from matches m where m.championship_id = c.id and m.status <> 'cancelada'), '[]'::jsonb)
  )
  from championships c
  where c.share_token = p_token;
$$;

-- ---------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.championships enable row level security;
alter table public.championship_admins enable row level security;
alter table public.players enable row level security;
alter table public.matches enable row level security;
alter table public.match_players enable row level security;
alter table public.score_events enable row level security;

create policy "perfil próprio" on public.profiles
  for select using (id = auth.uid());
create policy "edita perfil próprio" on public.profiles
  for update using (id = auth.uid());

create policy "admin lê campeonato" on public.championships
  for select using (public.is_admin(id));
create policy "organizador cria campeonato" on public.championships
  for insert with check (owner_id = auth.uid());
create policy "admin edita campeonato" on public.championships
  for update using (public.is_admin(id));
create policy "owner apaga campeonato" on public.championships
  for delete using (owner_id = auth.uid());

create policy "admin vê admins" on public.championship_admins
  for select using (public.is_admin(championship_id));

create policy "admin gerencia jogadores" on public.players
  for all using (public.is_admin(championship_id)) with check (public.is_admin(championship_id));

create policy "admin lê partidas" on public.matches
  for select using (public.is_admin(championship_id));
create policy "admin cria partidas" on public.matches
  for insert with check (public.is_admin(championship_id));
create policy "admin edita partidas" on public.matches
  for update using (public.is_admin(championship_id));
create policy "admin apaga partidas" on public.matches
  for delete using (public.is_admin(championship_id));

create policy "admin gerencia times" on public.match_players
  for all using (exists (select 1 from public.matches m where m.id = match_id and public.is_admin(m.championship_id)))
  with check (exists (select 1 from public.matches m where m.id = match_id and public.is_admin(m.championship_id)));

create policy "admin lê eventos" on public.score_events
  for select using (exists (select 1 from public.matches m where m.id = match_id and public.is_admin(m.championship_id)));
create policy "admin grava eventos" on public.score_events
  for insert with check (exists (select 1 from public.matches m where m.id = match_id and public.is_admin(m.championship_id)));

-- ---------------------------------------------------------------- permissões de funções
revoke execute on function public.register_match(uuid, public.match_mode, uuid[], uuid[], smallint, smallint, timestamptz) from public, anon;
revoke execute on function public.add_point(uuid, public.team_side, uuid) from public, anon;
revoke execute on function public.set_score(uuid, smallint, smallint) from public, anon;
grant execute on function public.register_match(uuid, public.match_mode, uuid[], uuid[], smallint, smallint, timestamptz) to authenticated;
grant execute on function public.add_point(uuid, public.team_side, uuid) to authenticated;
grant execute on function public.set_score(uuid, smallint, smallint) to authenticated;
grant execute on function public.public_championship(text) to anon, authenticated;

-- Tempo real do placar para o admin (o link público entra na fase 5).
alter publication supabase_realtime add table public.matches;
