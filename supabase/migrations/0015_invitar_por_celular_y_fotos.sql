-- =====================================================================
-- Nura · 0015 · invitar barberos por celular y fotos de perfil
--
-- Cómo usarlo: Supabase > SQL Editor > New query > pega TODO este archivo
-- > Run. Se puede correr más de una vez sin problema.
--
-- Qué agrega:
--   1. El encargado invita a un barbero que ya tiene cuenta escribiendo su
--      celular. Al barbero le llega una solicitud y él la acepta o no.
--   2. Foto personal de cada cuenta en la carpeta perfiles/<su cuenta>.
--   3. Foto del barbero en la página de la barbería: si el barbero tiene
--      cuenta, la foto que pone el encargado queda como propuesta hasta que
--      él la acepte. Lo cuida la base de datos, no solo la pantalla.
-- =====================================================================

-- ---------- 1. Invitaciones de la barbería al barbero -----------------
alter table public.solicitudes
  add column if not exists origen text not null default 'barbero',
  add column if not exists estilista_id uuid references public.estilistas (id) on delete set null;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'solicitudes_origen_valido') then
    alter table public.solicitudes add constraint solicitudes_origen_valido check (origen in ('barbero', 'barberia'));
  end if;
end $$;

-- Busca la cuenta por celular (los 10 dígitos) y le manda la invitación.
-- Devuelve el nombre de la cuenta para confirmarle al encargado a quién llegó.
create or replace function public.invitar_por_celular(p_salon uuid, p_celular text, p_estilista uuid default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_cel text := right(regexp_replace(coalesce(p_celular, ''), '\D', '', 'g'), 10);
  v_usuario uuid;
  v_nombre text;
  v_profesionales int;
  v_total int;
begin
  if not public.es_dueno(p_salon) then raise exception 'sin_permiso'; end if;
  if char_length(v_cel) <> 10 then raise exception 'celular_invalido'; end if;

  if (select count(*) from public.solicitudes
      where salon_id = p_salon and origen = 'barberia' and estado = 'pendiente') >= 15 then
    raise exception 'demasiadas_invitaciones';
  end if;

  -- Cuentas con ese celular. Si hay varias, se prefiere la de profesional.
  with candidatos as (
    select u.id,
           coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', u.raw_user_meta_data ->> 'nombre') as nombre,
           coalesce((u.raw_user_meta_data ->> 'rol') = 'profesional', false) as profesional
    from auth.users u
    where u.deleted_at is null
      and (right(regexp_replace(coalesce(u.raw_user_meta_data ->> 'telefono', ''), '\D', '', 'g'), 10) = v_cel
        or right(regexp_replace(coalesce(u.phone, ''), '\D', '', 'g'), 10) = v_cel)
  )
  select count(*) filter (where profesional), count(*) into v_profesionales, v_total from candidatos;

  if v_total = 0 then raise exception 'celular_no_encontrado'; end if;
  if v_profesionales > 1 or (v_profesionales = 0 and v_total > 1) then raise exception 'celular_repetido'; end if;

  select u.id,
         coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', u.raw_user_meta_data ->> 'nombre')
    into v_usuario, v_nombre
  from auth.users u
  where u.deleted_at is null
    and (right(regexp_replace(coalesce(u.raw_user_meta_data ->> 'telefono', ''), '\D', '', 'g'), 10) = v_cel
      or right(regexp_replace(coalesce(u.phone, ''), '\D', '', 'g'), 10) = v_cel)
  order by coalesce((u.raw_user_meta_data ->> 'rol') = 'profesional', false) desc
  limit 1;

  if v_usuario = auth.uid() then raise exception 'eres_tu'; end if;
  if exists (select 1 from public.miembros where salon_id = p_salon and usuario_id = v_usuario) then
    raise exception 'ya_es_parte';
  end if;
  -- En Nura cada barbero trabaja en una barbería a la vez.
  if exists (select 1 from public.miembros where usuario_id = v_usuario) then
    raise exception 'en_otra_barberia';
  end if;
  if p_estilista is not null and not exists (
    select 1 from public.estilistas where id = p_estilista and salon_id = p_salon and usuario_id is null
  ) then
    raise exception 'perfil_ocupado';
  end if;

  v_nombre := btrim(coalesce(nullif(v_nombre, ''),
    (select nombre from public.estilistas where id = p_estilista), 'Barbero'));
  if char_length(v_nombre) < 2 then v_nombre := 'Barbero'; end if;

  insert into public.solicitudes (salon_id, usuario_id, nombre, origen, estilista_id)
  values (p_salon, v_usuario, left(v_nombre, 80), 'barberia', p_estilista)
  on conflict (salon_id, usuario_id) do update
    set estado = 'pendiente', origen = 'barberia', estilista_id = excluded.estilista_id,
        nombre = excluded.nombre, creado_en = now(), respondida_en = null;

  return split_part(v_nombre, ' ', 1);
end;
$$;

-- El barbero acepta o rechaza la invitación de la barbería.
create or replace function public.responder_invitacion(p_solicitud uuid, p_aceptar boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v public.solicitudes%rowtype;
  v_estilista uuid;
  v_nombre text;
  v_foto text;
begin
  select * into v from public.solicitudes
  where id = p_solicitud and estado = 'pendiente' and origen = 'barberia' and usuario_id = auth.uid()
  for update;
  if not found then raise exception 'invitacion_no_encontrada'; end if;

  if not p_aceptar then
    update public.solicitudes set estado = 'rechazada', respondida_en = now() where id = v.id;
    return null;
  end if;

  if exists (select 1 from public.miembros where usuario_id = auth.uid()) then
    raise exception 'en_otra_barberia';
  end if;

  select coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', v.nombre),
         u.raw_user_meta_data ->> 'foto'
    into v_nombre, v_foto
  from auth.users u where u.id = auth.uid();
  -- Solo una foto personal subida a Nura sirve de foto inicial.
  if v_foto is not null and position(('/storage/v1/object/public/trabajos/perfiles/' || auth.uid()::text || '/') in v_foto) = 0 then
    v_foto := null;
  end if;

  if v.estilista_id is not null then
    update public.estilistas
      set usuario_id = auth.uid(), activo = true, foto_url = coalesce(foto_url, v_foto)
    where id = v.estilista_id and salon_id = v.salon_id and usuario_id is null
    returning id into v_estilista;
  end if;
  if v_estilista is null then
    insert into public.estilistas (salon_id, usuario_id, nombre, foto_url)
    values (v.salon_id, auth.uid(), left(btrim(v_nombre), 80), v_foto)
    returning id into v_estilista;
  end if;

  insert into public.miembros (salon_id, usuario_id, rol) values (v.salon_id, auth.uid(), 'estilista')
  on conflict (salon_id, usuario_id) do nothing;
  update public.solicitudes set estado = 'aceptada', respondida_en = now() where id = v.id;
  return v_estilista;
end;
$$;

-- El encargado retira una invitación que todavía no responden.
create or replace function public.cancelar_invitacion(p_solicitud uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.solicitudes s
  where s.id = p_solicitud and s.origen = 'barberia' and s.estado = 'pendiente' and public.es_dueno(s.salon_id);
end;
$$;

-- El encargado solo responde solicitudes que mandó el barbero; las
-- invitaciones de la barbería las responde el barbero.
create or replace function public.responder_solicitud(p_solicitud uuid, p_aceptar boolean, p_estilista uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v public.solicitudes%rowtype;
  v_estilista uuid;
begin
  select * into v from public.solicitudes
  where id = p_solicitud and estado = 'pendiente' and origen = 'barbero'
  for update;
  if not found then raise exception 'solicitud_no_encontrada'; end if;
  if not public.es_dueno(v.salon_id) then raise exception 'sin_permiso'; end if;

  if not p_aceptar then
    update public.solicitudes set estado = 'rechazada', respondida_en = now() where id = v.id;
    return null;
  end if;

  if p_estilista is not null then
    update public.estilistas set usuario_id = v.usuario_id, activo = true
    where id = p_estilista and salon_id = v.salon_id and usuario_id is null
    returning id into v_estilista;
    if v_estilista is null then raise exception 'perfil_ocupado'; end if;
  else
    insert into public.estilistas (salon_id, usuario_id, nombre)
    values (v.salon_id, v.usuario_id, v.nombre) returning id into v_estilista;
  end if;

  insert into public.miembros (salon_id, usuario_id, rol) values (v.salon_id, v.usuario_id, 'estilista')
  on conflict (salon_id, usuario_id) do nothing;
  update public.solicitudes set estado = 'aceptada', respondida_en = now() where id = v.id;
  return v_estilista;
end;
$$;

-- Nombre de la barbería que invita, para la tarjeta del barbero.
create or replace function public.mis_invitaciones()
returns table (id uuid, salon text, colonia text, creado_en timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id, sa.nombre, sa.colonia, s.creado_en
  from public.solicitudes s join public.salones sa on sa.id = s.salon_id
  where s.usuario_id = auth.uid() and s.origen = 'barberia' and s.estado = 'pendiente'
  order by s.creado_en desc;
$$;

revoke execute on function public.invitar_por_celular(uuid, text, uuid) from public;
revoke execute on function public.responder_invitacion(uuid, boolean) from public;
revoke execute on function public.cancelar_invitacion(uuid) from public;
revoke execute on function public.mis_invitaciones() from public;
grant execute on function public.invitar_por_celular(uuid, text, uuid) to authenticated;
grant execute on function public.responder_invitacion(uuid, boolean) to authenticated;
grant execute on function public.cancelar_invitacion(uuid) to authenticated;
grant execute on function public.mis_invitaciones() to authenticated;

-- ---------- 2. Foto personal: carpeta perfiles/<id de la cuenta> -------
drop policy if exists "fotos: cada cuenta sube su foto personal" on storage.objects;
drop policy if exists "fotos: cada cuenta cambia su foto personal" on storage.objects;
drop policy if exists "fotos: cada cuenta borra su foto personal" on storage.objects;
create policy "fotos: cada cuenta sube su foto personal" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'trabajos' and (storage.foldername(name))[1] = 'perfiles' and (storage.foldername(name))[2] = auth.uid()::text);
create policy "fotos: cada cuenta cambia su foto personal" on storage.objects
  for update to authenticated
  using (bucket_id = 'trabajos' and (storage.foldername(name))[1] = 'perfiles' and (storage.foldername(name))[2] = auth.uid()::text);
create policy "fotos: cada cuenta borra su foto personal" on storage.objects
  for delete to authenticated
  using (bucket_id = 'trabajos' and (storage.foldername(name))[1] = 'perfiles' and (storage.foldername(name))[2] = auth.uid()::text);

-- ---------- 3. Foto propuesta por la barbería -------------------------
alter table public.estilistas add column if not exists foto_propuesta text;

-- Si el barbero tiene cuenta, nadie más le cambia la foto: lo que ponga el
-- encargado se guarda como propuesta y la foto actual se queda.
create or replace function public.proteger_foto_barbero()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.foto_url is distinct from old.foto_url
     and old.usuario_id is not null
     and auth.uid() is not null
     and auth.uid() <> old.usuario_id then
    new.foto_propuesta := new.foto_url;
    new.foto_url := old.foto_url;
  end if;
  return new;
end;
$$;
drop trigger if exists proteger_foto_barbero on public.estilistas;
create trigger proteger_foto_barbero before update on public.estilistas
  for each row execute function public.proteger_foto_barbero();

-- El barbero acepta (la propuesta pasa a ser su foto) o la rechaza.
-- Devuelve la foto que deja de usarse, para borrar el archivo.
create or replace function public.responder_foto(p_salon uuid, p_aceptar boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_actual text;
  v_propuesta text;
begin
  select foto_url, foto_propuesta into v_actual, v_propuesta
  from public.estilistas where salon_id = p_salon and usuario_id = auth.uid() for update;
  if v_propuesta is null then raise exception 'sin_propuesta'; end if;
  update public.estilistas
    set foto_url = case when p_aceptar then v_propuesta else v_actual end,
        foto_propuesta = null
  where salon_id = p_salon and usuario_id = auth.uid();
  return case when p_aceptar then v_actual else v_propuesta end;
end;
$$;
revoke execute on function public.responder_foto(uuid, boolean) from public;
grant execute on function public.responder_foto(uuid, boolean) to authenticated;
