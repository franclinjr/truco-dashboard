-- Corrige a criação de campeonato.
-- O insert usa `.select()` (RETURNING), que aplica a política de SELECT. Nela, is_admin() é `stable`
-- e não enxerga a linha de championship_admins inserida pelo trigger no mesmo comando,
-- então o RETURNING falha com 42501. O dono precisa poder ler o próprio campeonato.

drop policy if exists "admin lê campeonato" on public.championships;
create policy "admin lê campeonato" on public.championships
  for select using (owner_id = auth.uid() or public.is_admin(id));
