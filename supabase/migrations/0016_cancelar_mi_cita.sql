-- =====================================================================
-- Nura · 0016 · el cliente cancela su reservación
--
-- Cómo usarlo: Supabase > SQL Editor > New query > pega TODO este archivo
-- > Run. Se puede correr más de una vez sin problema.
--
-- Qué agrega:
--   1. cancelar_mi_cita: quien reservó con su cuenta cancela su propia cita,
--      solo si todavía no empieza. El horario queda libre para otra reserva.
--   2. citas.cancelada_por: la barbería ve que la canceló el cliente.
--   3. mis_citas devuelve también quién la canceló.
-- =====================================================================

alter table public.citas add column if not exists cancelada_por text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'citas_cancelada_por_valida') then
    alter table public.citas add constraint citas_cancelada_por_valida
      check (cancelada_por is null or cancelada_por in ('cliente', 'barberia'));
  end if;
end $$;

create or replace function public.cancelar_mi_cita(p_cita uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.citas%rowtype;
begin
  if auth.uid() is null then raise exception 'sin_sesion'; end if;
  select * into v from public.citas where id = p_cita and usuario_id = auth.uid() for update;
  if not found then raise exception 'cita_no_encontrada'; end if;
  if v.estado not in ('por_confirmar', 'confirmada') then raise exception 'ya_no_se_puede'; end if;
  if v.inicio <= now() then raise exception 'ya_empezo'; end if;

  update public.citas set estado = 'cancelada', cancelada_por = 'cliente' where id = v.id;
  -- Si usó un cupón, se le regresa ese uso a la barbería.
  if v.cupon_id is not null then
    update public.cupones set usos = greatest(usos - 1, 0) where id = v.cupon_id;
  end if;
end;
$$;
revoke execute on function public.cancelar_mi_cita(uuid) from public;
grant execute on function public.cancelar_mi_cita(uuid) to authenticated;

-- Mis reservas: igual que en 0008, más quién la canceló.
drop function if exists public.mis_citas();
create function public.mis_citas()
returns table (
  id uuid, inicio timestamptz, fin timestamptz, estado text, precio int, descuento int,
  servicio text, estilista text, salon text, slug text, colonia text, direccion text, whatsapp text,
  cancelada_por text
)
language sql stable security definer set search_path = public as $$
  select c.id, c.inicio, c.fin, c.estado::text, c.precio, coalesce(c.descuento, 0),
         sv.nombre, e.nombre, s.nombre, s.slug, s.colonia, s.direccion, s.whatsapp,
         c.cancelada_por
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
