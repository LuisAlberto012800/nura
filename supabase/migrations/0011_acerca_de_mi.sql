-- =====================================================================
-- Nura · 0011 · "Acerca de mí" del barbero
--
-- Cómo usarlo: Supabase > SQL Editor > New query > pega TODO este archivo
-- > Run. Se corre una sola vez, después de 0010.
--
-- Qué cambia: en lugar de "años de oficio", cada barbero escribe un texto
-- corto sobre su carrera, sus especialidades y los cursos que ha tomado.
-- Sale en su perfil público. Los años que ya estaban guardados se quedan en
-- la base, pero la app ya no los muestra.
-- =====================================================================

alter table public.estilistas
  add column if not exists acerca text check (char_length(acerca) <= 600);

-- El barbero cambia su propio perfil: nombre, especialidades y su "Acerca de mí".
drop function if exists public.actualizar_mi_perfil(uuid, text, text[], int);
create or replace function public.actualizar_mi_perfil(p_salon uuid, p_nombre text, p_especialidades text[], p_acerca text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_acerca text := nullif(btrim(coalesce(p_acerca, '')), '');
begin
  if char_length(v_nombre) < 2 or char_length(v_nombre) > 80 then raise exception 'nombre_invalido'; end if;
  if char_length(v_acerca) > 600 then raise exception 'acerca_largo'; end if;
  update public.estilistas
    set nombre = v_nombre,
        especialidades = coalesce(p_especialidades[1:6], '{}'),
        acerca = v_acerca
  where salon_id = p_salon and usuario_id = auth.uid();
  if not found then raise exception 'sin_perfil'; end if;
end;
$$;

revoke execute on function public.actualizar_mi_perfil(uuid, text, text[], text) from public;
grant execute on function public.actualizar_mi_perfil(uuid, text, text[], text) to authenticated;
