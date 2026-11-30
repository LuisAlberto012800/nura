-- =====================================================================
-- Nura · 0008 · ubicación de la barbería y reservas ligadas a la cuenta
--
-- Cómo usarlo: Supabase > SQL Editor > New query > pega TODO este archivo
-- > Run. Se corre una sola vez, después de 0007.
--
-- Qué agrega:
--   1. Ubicación de cada barbería (latitud y longitud) para mostrar primero
--      los trabajos más cerca de quien busca. La pone el encargado.
--   2. Cada reserva hecha con cuenta queda ligada a esa persona, para que
--      vea sus citas en "Reservas". Las del bot de WhatsApp no llevan cuenta.
--   3. "Mis reservas": la persona ve solo sus citas y solo datos seguros
--      (nunca las notas internas de la barbería).
-- =====================================================================

-- ---------- 1. Ubicación de la barbería -----------------------------------
alter table public.salones
  add column if not exists lat double precision check (lat between -90 and 90),
  add column if not exists lng double precision check (lng between -180 and 180);
grant update (lat, lng) on public.salones to authenticated;

-- ---------- 2. Reserva ligada a la cuenta ---------------------------------
alter table public.citas
  add column if not exists usuario_id uuid references auth.users (id) on delete set null;
create index if not exists citas_por_usuario on public.citas (usuario_id, inicio desc) where usuario_id is not null;

-- La misma reserva de 0007; ahora guarda quién reservó (si entró con su cuenta).
create or replace function public.reservar(
  p_salon uuid, p_estilista uuid, p_servicio uuid, p_inicio timestamptz, p_nombre text, p_telefono text,
  p_cupon text default null
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_duracion int;
  v_precio int;
  v_fin timestamptz;
  v_local timestamp;
  v_cliente uuid;
  v_pendientes int;
  v_cita uuid;
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_cupon uuid;
  v_descuento int := 0;
begin
  if not exists (select 1 from public.salones where id = p_salon and publicado) then
    raise exception 'salon_no_disponible';
  end if;
  if not exists (select 1 from public.estilistas where id = p_estilista and salon_id = p_salon and activo) then
    raise exception 'estilista_no_disponible';
  end if;
  select duracion_min, precio into v_duracion, v_precio
  from public.servicios where id = p_servicio and salon_id = p_salon and activo;
  if v_duracion is null then raise exception 'servicio_no_disponible'; end if;
  if char_length(v_nombre) < 2 or char_length(v_nombre) > 80 then raise exception 'nombre_invalido'; end if;
  if coalesce(p_telefono, '') !~ '^[0-9]{10}$' then raise exception 'telefono_invalido'; end if;
  if p_inicio < now() + interval '30 minutes' or p_inicio > now() + interval '60 days' then
    raise exception 'fecha_invalida';
  end if;

  v_fin := p_inicio + make_interval(mins => v_duracion);
  v_local := p_inicio at time zone 'America/Mexico_City';
  if not exists (
    select 1 from public.horarios h
    where h.salon_id = p_salon and h.estilista_id = p_estilista
      and h.dia = extract(dow from v_local)::int
      and v_local::time >= h.inicio
      and (v_local + make_interval(mins => v_duracion))::time <= h.fin
      and (v_local + make_interval(mins => v_duracion))::date = v_local::date
  ) then
    raise exception 'fuera_de_horario';
  end if;
  if exists (
    select 1 from public.bloqueos
    where salon_id = p_salon and estilista_id = p_estilista and inicio < v_fin and fin > p_inicio
  ) then
    raise exception 'horario_ocupado';
  end if;

  select id into v_cliente from public.clientes where salon_id = p_salon and telefono = p_telefono;
  if v_cliente is null then
    insert into public.clientes (salon_id, nombre, telefono, origen)
    values (p_salon, v_nombre, p_telefono, 'reserva') returning id into v_cliente;
  end if;

  -- Freno a reservas falsas: máximo 2 reservas por confirmar por teléfono.
  select count(*) into v_pendientes from public.citas
  where salon_id = p_salon and cliente_id = v_cliente and estado = 'por_confirmar' and inicio > now();
  if v_pendientes >= 2 then raise exception 'demasiadas_reservas'; end if;

  -- Cupón: se revisa aquí y se descuenta del precio exacto.
  if nullif(btrim(coalesce(p_cupon, '')), '') is not null then
    select c.id, c.descuento into v_cupon, v_descuento from public.calcular_cupon(p_salon, p_servicio, p_cupon) c;
    if v_cupon is null then raise exception 'cupon_invalido'; end if;
    update public.cupones set usos = usos + 1 where id = v_cupon;
  end if;

  begin
    insert into public.citas (salon_id, estilista_id, cliente_id, servicio_id, inicio, fin, estado, precio, cupon_id, descuento, usuario_id)
    values (p_salon, p_estilista, v_cliente, p_servicio, p_inicio, v_fin, 'por_confirmar', v_precio - v_descuento, v_cupon, v_descuento, auth.uid())
    returning id into v_cita;
  exception when exclusion_violation then
    raise exception 'horario_ocupado';
  end;
  return v_cita;
end;
$$;

revoke execute on function public.reservar(uuid, uuid, uuid, timestamptz, text, text, text) from public;
grant execute on function public.reservar(uuid, uuid, uuid, timestamptz, text, text, text) to anon, authenticated;

-- ---------- 3. Mis reservas ----------------------------------------------
create or replace function public.mis_citas()
returns table (
  id uuid, inicio timestamptz, fin timestamptz, estado text, precio int, descuento int,
  servicio text, estilista text, salon text, slug text, colonia text, direccion text, whatsapp text
)
language sql stable security definer set search_path = public as $$
  select c.id, c.inicio, c.fin, c.estado::text, c.precio, coalesce(c.descuento, 0),
         sv.nombre, e.nombre, s.nombre, s.slug, s.colonia, s.direccion, s.whatsapp
  from public.citas c
  join public.salones s on s.id = c.salon_id
  left join public.servicios sv on sv.id = c.servicio_id
  left join public.estilistas e on e.id = c.estilista_id
  where auth.uid() is not null and c.usuario_id = auth.uid()
  order by c.inicio desc
  limit 60;
$$;
revoke execute on function public.mis_citas() from public;
grant execute on function public.mis_citas() to authenticated;
