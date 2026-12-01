-- =====================================================================
-- Nura · 0009 · seguir barberías y barberos, y guardar trabajos
--
-- Cómo usarlo: Supabase > SQL Editor > New query > pega TODO este archivo
-- > Run. Se corre una sola vez, después de 0008.
--
-- Qué agrega:
--   1. Seguir: una persona con cuenta sigue a una barbería o a un barbero.
--      Cada quien ve solo a quién sigue; el público ve solo el número.
--      El equipo de una barbería no puede seguirse a sí mismo (no infla números).
--   2. Guardar: una persona guarda trabajos publicados para verlos después.
--      Nadie más ve lo que guardó.
-- =====================================================================

-- ---------- 1. Seguir -------------------------------------------------------
-- Sin estilista_id: sigue a la barbería. Con estilista_id: sigue a ese barbero.
create table if not exists public.seguimientos (
  id           uuid primary key default gen_random_uuid(),
  usuario_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  salon_id     uuid not null references public.salones (id) on delete cascade,
  estilista_id uuid references public.estilistas (id) on delete cascade,
  creado_en    timestamptz not null default now()
);
create unique index if not exists seguir_barberia_una_vez on public.seguimientos (usuario_id, salon_id) where estilista_id is null;
create unique index if not exists seguir_barbero_una_vez on public.seguimientos (usuario_id, estilista_id) where estilista_id is not null;
create index if not exists seguidores_por_salon on public.seguimientos (salon_id, estilista_id);

alter table public.seguimientos enable row level security;
revoke all on public.seguimientos from anon, authenticated;
grant select, insert, delete on public.seguimientos to authenticated;

create policy "seguimientos: cada quien ve a quién sigue" on public.seguimientos
  for select to authenticated using (usuario_id = auth.uid());
create policy "seguimientos: seguir barberías publicadas" on public.seguimientos
  for insert to authenticated with check (
    usuario_id = auth.uid()
    and not public.es_miembro(salon_id)
    and exists (select 1 from public.salones s where s.id = salon_id and s.publicado)
    and (estilista_id is null or exists (
      select 1 from public.estilistas e where e.id = estilista_id and e.salon_id = seguimientos.salon_id and e.activo
    ))
  );
create policy "seguimientos: dejar de seguir" on public.seguimientos
  for delete to authenticated using (usuario_id = auth.uid());

-- Número de seguidores de una barbería y de cada barbero (sin decir quiénes).
create or replace function public.seguidores_de(p_salon uuid)
returns table (estilista_id uuid, total int)
language sql stable security definer set search_path = public as $$
  select g.estilista_id, count(*)::int
  from public.seguimientos g
  where g.salon_id = p_salon
  group by g.estilista_id;
$$;
revoke execute on function public.seguidores_de(uuid) from public;
grant execute on function public.seguidores_de(uuid) to anon, authenticated;

-- ---------- 2. Guardar ------------------------------------------------------
create table if not exists public.guardados (
  id         uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  salon_id   uuid not null references public.salones (id) on delete cascade,
  trabajo_id uuid not null references public.trabajos (id) on delete cascade,
  creado_en  timestamptz not null default now(),
  unique (usuario_id, trabajo_id)
);
create index if not exists guardados_por_usuario on public.guardados (usuario_id, creado_en desc);

alter table public.guardados enable row level security;
revoke all on public.guardados from anon, authenticated;
grant select, insert, delete on public.guardados to authenticated;

create policy "guardados: cada quien ve los suyos" on public.guardados
  for select to authenticated using (usuario_id = auth.uid());
create policy "guardados: solo trabajos publicados" on public.guardados
  for insert to authenticated with check (
    usuario_id = auth.uid()
    and exists (select 1 from public.trabajos t where t.id = trabajo_id and t.salon_id = guardados.salon_id and t.publicado)
  );
create policy "guardados: quitar" on public.guardados
  for delete to authenticated using (usuario_id = auth.uid());
