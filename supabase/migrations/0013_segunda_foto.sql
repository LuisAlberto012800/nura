-- =====================================================================
-- Nura · 0013 · segunda foto del trabajo (sin antes y después)
--
-- Cómo usarlo: Supabase > SQL Editor > New query > pega TODO este archivo
-- > Run. Se corre una sola vez, después de 0012.
--
-- Qué agrega: un trabajo lleva una o dos fotos. Ya no hace falta un antes y
-- un después: la segunda puede ser otro ángulo del mismo trabajo. Si es el
-- antes, se sigue guardando como antes. La foto principal (el resultado)
-- sigue siendo obligatoria para publicar.
-- =====================================================================

alter table public.trabajos
  add column if not exists foto_extra text;

-- Máximo dos fotos: la segunda es "otro ángulo" o "el antes", no las dos.
alter table public.trabajos drop constraint if exists maximo_dos_fotos;
alter table public.trabajos add constraint maximo_dos_fotos check (foto_extra is null or foto_antes is null);

grant insert (foto_extra), update (foto_extra) on public.trabajos to authenticated;
