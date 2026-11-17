-- Remove o tempo real. O link público só mostra o estado de quando a página é aberta,
-- e o placar do organizador é atualizado pela própria tela (Server Action), sem canais.
-- Idempotente: serve tanto para quem aplicou o gatilho de broadcast quanto para quem não aplicou.

drop trigger if exists on_match_change_broadcast on public.matches;
drop function if exists public.broadcast_match_change();

do $$
begin
  if exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'matches'
  ) then
    alter publication supabase_realtime drop table public.matches;
  end if;
end
$$;
