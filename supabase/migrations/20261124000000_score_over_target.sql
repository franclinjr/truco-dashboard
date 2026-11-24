-- O placar pode passar do alvo: a mão vale 3, 6, 9 ou 12, então 11 + 3 termina em 14 e todos os pontos contam.
-- Antes: 0..alvo por lado, com alvo exato. Agora: 0..least(30, alvo + 12) por lado, a partida fecha com alvo ou mais,
-- e os dois lados nunca chegam juntos ao alvo (a partida acaba no primeiro que chega).
-- (Mantenha em sincronia com src/lib/domain/score.ts.)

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
  v_max smallint;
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
    v_max := least(30, c.target_points + 12);
    if p_score_us < 0 or p_score_them < 0 or p_score_us > v_max or p_score_them > v_max
       or ((p_score_us >= c.target_points) = (p_score_them >= c.target_points)) then
      raise exception 'invalid_score: um time precisa ter % ou mais (e só um)', c.target_points;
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
      case when p_score_us >= c.target_points then 'us'::team_side else 'them'::team_side end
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

create or replace function public.set_score(p_match uuid, p_us smallint, p_them smallint)
returns public.matches
language plpgsql security invoker set search_path = public
as $$
declare
  m matches;
  v_target smallint;
  v_max smallint;
begin
  select * into m from matches where id = p_match for update;
  if not found then raise exception 'match_not_found'; end if;
  if not is_admin(m.championship_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if m.status = 'cancelada' then raise exception 'match_canceled'; end if;

  select target_points into v_target from championships where id = m.championship_id;
  v_max := least(30, v_target + 12);

  if p_us < 0 or p_them < 0 or p_us > v_max or p_them > v_max then
    raise exception 'out_of_range: cada lado vai de 0 a %', v_max;
  end if;
  if p_us >= v_target and p_them >= v_target then
    raise exception 'both_at_target: só um time pode ter % ou mais', v_target;
  end if;

  update matches
     set score_us = p_us,
         score_them = p_them,
         status = case when p_us >= v_target or p_them >= v_target
                       then 'encerrada'::match_status else 'em_andamento'::match_status end,
         winner = case when p_us >= v_target then 'us'::team_side
                       when p_them >= v_target then 'them'::team_side end,
         finished_at = case when p_us >= v_target or p_them >= v_target
                            then coalesce(finished_at, now()) end
   where id = p_match
  returning * into m;

  insert into score_events (match_id, kind, score_us_after, score_them_after, created_by)
  values (p_match, 'edicao', m.score_us, m.score_them, auth.uid());

  return m;
end;
$$;
