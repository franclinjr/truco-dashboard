-- Teto de jogadores: um campeonato tem no máximo 2 × team_size jogadores ativos (as vagas dos dois times).
-- Para trocar alguém: desativar um jogador e adicionar outro. Espelha maxActivePlayers em src/lib/domain/championship.ts.
-- Só vale para novas entradas e reativações; campeonatos que já passam do teto continuam funcionando.

create or replace function public.enforce_player_cap()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_cap integer;
  v_active integer;
begin
  if not new.active then
    return new;
  end if;
  -- Edição de um jogador que já estava ativo (renomear) não muda o total.
  if tg_op = 'UPDATE' and old.active then
    return new;
  end if;

  select team_size * 2 into v_cap from championships where id = new.championship_id for share;
  select count(*) into v_active from players where championship_id = new.championship_id and active and id <> new.id;

  if v_active + 1 > v_cap then
    raise exception 'player_limit: o campeonato comporta % jogadores ativos', v_cap using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists on_player_cap on public.players;
create trigger on_player_cap
  before insert or update of active on public.players
  for each row execute function public.enforce_player_cap();
