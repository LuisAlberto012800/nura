-- =====================================================================
-- Nura · 0012 · productos usados en cada trabajo
--
-- Cómo usarlo: Supabase > SQL Editor > New query > pega TODO este archivo
-- > Run. Se corre una sola vez, después de 0011.
--
-- Qué agrega: al subir un trabajo, la barbería puede anotar (si quiere)
-- los productos que usó, por ejemplo "Cera fijadora" o "Secadora". Salen en
-- los resultados de búsqueda y en la página del trabajo.
-- =====================================================================

alter table public.trabajos
  add column if not exists productos text[] not null default '{}';

alter table public.trabajos drop constraint if exists productos_razonables;
alter table public.trabajos add constraint productos_razonables check (
  cardinality(productos) <= 8
  and coalesce(char_length(array_to_string(productos, '')), 0) <= 8 * 40
);

-- Lo escribe el equipo de la barbería, igual que el resto del trabajo.
grant insert (productos), update (productos) on public.trabajos to authenticated;
