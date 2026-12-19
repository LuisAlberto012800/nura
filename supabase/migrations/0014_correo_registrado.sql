-- 0014 · Revisar si un correo ya tiene cuenta, para "Olvidé mi contraseña".
--
-- Responde una sola palabra y nada más del usuario:
--   'no'          el correo no tiene cuenta en Nura
--   'contrasena'  tiene cuenta con correo y contraseña
--   'google', 'facebook'…  tiene cuenta, pero entró solo con ese botón
--
-- Nota: con esto cualquiera puede saber si un correo está registrado en
-- Nura. Es la decisión de producto para dar la opción de crear la cuenta.

create or replace function public.correo_registrado(p_correo text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_correo text := lower(trim(coalesce(p_correo, '')));
  v_usuario uuid;
  v_proveedor text;
begin
  if v_correo = '' or position('@' in v_correo) = 0 or char_length(v_correo) > 254 then
    return 'no';
  end if;

  select u.id into v_usuario
  from auth.users u
  where lower(u.email) = v_correo
    and u.deleted_at is null
  limit 1;

  if v_usuario is null then
    return 'no';
  end if;

  if exists (select 1 from auth.identities i where i.user_id = v_usuario and i.provider = 'email') then
    return 'contrasena';
  end if;

  select i.provider into v_proveedor
  from auth.identities i
  where i.user_id = v_usuario
  order by i.created_at
  limit 1;

  -- Cuenta sin identidades registradas: se trata como de contraseña.
  return coalesce(v_proveedor, 'contrasena');
end;
$$;

revoke all on function public.correo_registrado(text) from public;
grant execute on function public.correo_registrado(text) to anon, authenticated;
