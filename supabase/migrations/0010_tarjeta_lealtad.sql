-- =====================================================================
-- Nura · 0010 · tarjeta de lealtad (sellos por asistencia)
--
-- Cómo usarlo: Supabase > SQL Editor > New query > pega TODO este archivo
-- > Run. Se corre una sola vez, después de 0009.
--
-- Qué agrega:
--   1. El encargado crea tarjetas: cuántos espacios (sellos) tienen y qué
--      beneficios dan. Un beneficio va en un sello (a la mitad o al final);
--      varios en el mismo sello = el cliente elige uno.
--   2. El equipo marca la asistencia de cada cliente (un sello) y entrega
--      los beneficios. Al entregar el del último sello, la tarjeta vuelve a
--      empezar.
--   3. Quien reservó con su cuenta ve cómo va su tarjeta ("Mis tarjetas").
--   Clientes, sellos y entregas nunca son públicos.
-- =====================================================================

-- ---------- 1. Tarjetas y beneficios -----------------------------------
create table if not exists public.tarjetas_lealtad (
  id        uuid primary key default gen_random_uuid(),
  salon_id  uuid not null references public.salones (id) on delete cascade,
  nombre    text not null check (char_length(btrim(nombre)) between 2 and 60),
  espacios  int not null check (espacios between 3 and 30),
  activa    boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (salon_id, id)
);

create table if not exists public.tarjeta_beneficios (
  id          uuid primary key default gen_random_uuid(),
  salon_id    uuid not null,
  tarjeta_id  uuid not null,
  en_sello    int not null check (en_sello >= 1),
  descripcion text not null check (char_length(btrim(descripcion)) between 2 and 80),
  creado_en   timestamptz not null default now(),
  foreign key (salon_id, tarjeta_id) references public.tarjetas_lealtad (salon_id, id) on delete cascade
);
create index if not exists beneficios_por_tarjeta on public.tarjeta_beneficios (tarjeta_id, en_sello);

-- Un beneficio no puede ir después del último espacio.
create or replace function public.revisar_beneficio()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.en_sello > (select espacios from public.tarjetas_lealtad where id = new.tarjeta_id) then
    raise exception 'beneficio_fuera_de_tarjeta';
  end if;
  return new;
end;
$$;
drop trigger if exists beneficio_dentro_de_tarjeta on public.tarjeta_beneficios;
create trigger beneficio_dentro_de_tarjeta before insert or update on public.tarjeta_beneficios
  for each row execute function public.revisar_beneficio();

alter table public.tarjetas_lealtad enable row level security;
alter table public.tarjeta_beneficios enable row level security;
revoke all on public.tarjetas_lealtad, public.tarjeta_beneficios from anon, authenticated;
grant select on public.tarjetas_lealtad, public.tarjeta_beneficios to anon, authenticated;
grant insert, update, delete on public.tarjetas_lealtad, public.tarjeta_beneficios to authenticated;

create policy "tarjetas: el equipo las ve" on public.tarjetas_lealtad
  for select to authenticated using (public.es_miembro(salon_id));
create policy "tarjetas: el público ve las activas" on public.tarjetas_lealtad
  for select to anon, authenticated using (activa and exists (select 1 from public.salones s where s.id = salon_id and s.publicado));
create policy "tarjetas: el encargado las crea" on public.tarjetas_lealtad
  for insert to authenticated with check (public.es_dueno(salon_id));
create policy "tarjetas: el encargado las cambia" on public.tarjetas_lealtad
  for update to authenticated using (public.es_dueno(salon_id)) with check (public.es_dueno(salon_id));
create policy "tarjetas: el encargado las borra" on public.tarjetas_lealtad
  for delete to authenticated using (public.es_dueno(salon_id));

create policy "beneficios: el equipo los ve" on public.tarjeta_beneficios
  for select to authenticated using (public.es_miembro(salon_id));
create policy "beneficios: el público ve los de tarjetas activas" on public.tarjeta_beneficios
  for select to anon, authenticated using (exists (
    select 1 from public.tarjetas_lealtad t join public.salones s on s.id = t.salon_id
    where t.id = tarjeta_id and t.activa and s.publicado));
create policy "beneficios: el encargado los crea" on public.tarjeta_beneficios
  for insert to authenticated with check (public.es_dueno(salon_id));
create policy "beneficios: el encargado los cambia" on public.tarjeta_beneficios
  for update to authenticated using (public.es_dueno(salon_id)) with check (public.es_dueno(salon_id));
create policy "beneficios: el encargado los borra" on public.tarjeta_beneficios
  for delete to authenticated using (public.es_dueno(salon_id));

-- ---------- 2. Sellos de cada cliente y beneficios entregados -----------
create table if not exists public.lealtad_clientes (
  salon_id      uuid not null,
  tarjeta_id    uuid not null,
  cliente_id    uuid not null,
  sellos        int not null default 0 check (sellos >= 0),
  ronda         int not null default 1,
  actualizado_en timestamptz not null default now(),
  primary key (tarjeta_id, cliente_id),
  foreign key (salon_id, tarjeta_id) references public.tarjetas_lealtad (salon_id, id) on delete cascade,
  foreign key (salon_id, cliente_id) references public.clientes (salon_id, id) on delete cascade
);

create table if not exists public.lealtad_entregas (
  id          uuid primary key default gen_random_uuid(),
  salon_id    uuid not null,
  tarjeta_id  uuid not null,
  cliente_id  uuid not null,
  ronda       int not null,
  en_sello    int not null,
  beneficio   text not null,
  entregado_por uuid default auth.uid(),
  creado_en   timestamptz not null default now(),
  unique (tarjeta_id, cliente_id, ronda, en_sello),
  foreign key (salon_id, tarjeta_id) references public.tarjetas_lealtad (salon_id, id) on delete cascade,
  foreign key (salon_id, cliente_id) references public.clientes (salon_id, id) on delete cascade
);

alter table public.lealtad_clientes enable row level security;
alter table public.lealtad_entregas enable row level security;
revoke all on public.lealtad_clientes, public.lealtad_entregas from anon, authenticated;
grant select on public.lealtad_clientes, public.lealtad_entregas to authenticated;

-- Solo el equipo de la barbería los ve; se cambian únicamente con las funciones de abajo.
create policy "sellos: el equipo los ve" on public.lealtad_clientes
  for select to authenticated using (public.es_miembro(salon_id));
create policy "entregas: el equipo las ve" on public.lealtad_entregas
  for select to authenticated using (public.es_miembro(salon_id));

-- Marcar (+1) o quitar (-1) una asistencia. No baja de 0 ni pasa del último espacio.
create or replace function public.marcar_sello(p_tarjeta uuid, p_cliente uuid, p_cambio int default 1)
returns int language plpgsql security definer set search_path = public as $$
declare
  t public.tarjetas_lealtad%rowtype;
  v_sellos int;
begin
  select * into t from public.tarjetas_lealtad where id = p_tarjeta;
  if not found or not public.es_miembro(t.salon_id) then raise exception 'sin_permiso'; end if;
  if not exists (select 1 from public.clientes where id = p_cliente and salon_id = t.salon_id) then raise exception 'sin_permiso'; end if;
  if p_cambio not in (1, -1) then raise exception 'cambio_invalido'; end if;
  if p_cambio = 1 and not t.activa then raise exception 'tarjeta_pausada'; end if;

  insert into public.lealtad_clientes (salon_id, tarjeta_id, cliente_id, sellos)
  values (t.salon_id, t.id, p_cliente, 0)
  on conflict (tarjeta_id, cliente_id) do nothing;

  update public.lealtad_clientes
     set sellos = greatest(0, least(t.espacios, sellos + p_cambio)), actualizado_en = now()
   where tarjeta_id = t.id and cliente_id = p_cliente
  returning sellos into v_sellos;
  return v_sellos;
end;
$$;

-- Entregar un beneficio ya ganado. El del último sello reinicia la tarjeta.
create or replace function public.entregar_beneficio(p_tarjeta uuid, p_cliente uuid, p_beneficio uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  t public.tarjetas_lealtad%rowtype;
  b public.tarjeta_beneficios%rowtype;
  p public.lealtad_clientes%rowtype;
begin
  select * into t from public.tarjetas_lealtad where id = p_tarjeta;
  if not found or not public.es_miembro(t.salon_id) then raise exception 'sin_permiso'; end if;
  select * into b from public.tarjeta_beneficios where id = p_beneficio and tarjeta_id = t.id;
  if not found then raise exception 'beneficio_invalido'; end if;
  select * into p from public.lealtad_clientes where tarjeta_id = t.id and cliente_id = p_cliente for update;
  if not found or p.sellos < b.en_sello then raise exception 'faltan_sellos'; end if;
  if exists (select 1 from public.lealtad_entregas where tarjeta_id = t.id and cliente_id = p_cliente and ronda = p.ronda and en_sello = b.en_sello) then
    raise exception 'ya_entregado';
  end if;

  insert into public.lealtad_entregas (salon_id, tarjeta_id, cliente_id, ronda, en_sello, beneficio)
  values (t.salon_id, t.id, p_cliente, p.ronda, b.en_sello, b.descripcion);

  if b.en_sello >= t.espacios then
    update public.lealtad_clientes set sellos = 0, ronda = ronda + 1, actualizado_en = now()
     where tarjeta_id = t.id and cliente_id = p_cliente;
    return 0;
  end if;
  return p.sellos;
end;
$$;

-- ---------- 3. Mis tarjetas (quien reservó con su cuenta) ----------------
-- El cliente de la barbería se reconoce por sus citas hechas con su cuenta.
create or replace function public.mis_tarjetas()
returns table (salon text, slug text, tarjeta text, espacios int, sellos int, beneficios jsonb)
language sql stable security definer set search_path = public as $$
  select s.nombre, s.slug, t.nombre, t.espacios, lc.sellos,
         coalesce((select jsonb_agg(jsonb_build_object('en_sello', b.en_sello, 'descripcion', b.descripcion) order by b.en_sello)
                   from public.tarjeta_beneficios b where b.tarjeta_id = t.id), '[]'::jsonb)
  from public.lealtad_clientes lc
  join public.tarjetas_lealtad t on t.id = lc.tarjeta_id
  join public.salones s on s.id = lc.salon_id
  where auth.uid() is not null
    and lc.cliente_id in (select distinct c.cliente_id from public.citas c where c.usuario_id = auth.uid() and c.cliente_id is not null)
  order by lc.actualizado_en desc
  limit 30;
$$;

revoke execute on function public.marcar_sello(uuid, uuid, int) from public;
revoke execute on function public.entregar_beneficio(uuid, uuid, uuid) from public;
revoke execute on function public.mis_tarjetas() from public;
grant execute on function public.marcar_sello(uuid, uuid, int) to authenticated;
grant execute on function public.entregar_beneficio(uuid, uuid, uuid) to authenticated;
grant execute on function public.mis_tarjetas() to authenticated;
