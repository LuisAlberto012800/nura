-- =====================================================================
-- Nura · 0017 · citas en vivo
--
-- Cómo usarlo: Supabase > SQL Editor > New query > pega TODO este archivo
-- > Run. Se puede correr más de una vez sin problema.
--
-- Qué hace: avisa al momento a las pantallas de Hoy y Agenda cuando entra,
-- cambia o se cancela una cita, para que se actualicen solas. Cada quien
-- solo recibe avisos de las citas que ya puede ver (las de su barbería).
-- =====================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'citas') then
    alter publication supabase_realtime add table public.citas;
  end if;
end $$;
