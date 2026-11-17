-- Capa do campeonato: textura e cor escolhidas pelo organizador. Nulo = padrão pelo slug (ver src/lib/cover.ts).
alter table public.championships
  add column cover_texture text check (cover_texture in ('mesa', 'liso', 'baralho', 'xadrez')),
  add column cover_color text check (cover_color in ('verde', 'vinho', 'grafite', 'azul', 'cobre', 'ameixa'));

-- O link público mostra o mesmo que a página do organizador: capa escolhida, início e fim.
create or replace function public.public_championship(p_token text)
returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'championship', jsonb_build_object(
      'id', c.id, 'name', c.name, 'team_size', c.team_size,
      'target_points', c.target_points, 'points_per_win', c.points_per_win,
      'relegation_count', c.relegation_count,
      'starts_on', c.starts_on, 'ends_on', c.ends_on,
      'cover_texture', c.cover_texture, 'cover_color', c.cover_color),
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
