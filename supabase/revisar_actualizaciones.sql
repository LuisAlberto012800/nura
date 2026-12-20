-- Nura · ¿qué actualizaciones ya están corridas? (solo consulta, no cambia nada)
select a.actualizacion,
       case when a.ok then 'Corrida' else 'Falta' end as estado
from (values
  ('0001_inicio',                       to_regclass('public.salones') is not null),
  ('0002_clientes_trabajos_reservas',   to_regclass('public.confirmaciones') is not null),
  ('0003_equipo_con_cuentas',           to_regclass('public.solicitudes') is not null),
  ('0004_fotos_e_insights',             exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'salones' and column_name = 'portada_url')),
  ('0005_bot_whatsapp',                 exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'salones' and column_name = 'bot_hasta')),
  ('0006_vacantes_y_chat',              to_regclass('public.vacantes') is not null),
  ('0007_cupones',                      to_regclass('public.cupones') is not null),
  ('0008_ubicacion_y_mis_reservas',     exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'salones' and column_name = 'lat')),
  ('0009_seguir_y_guardar',             to_regclass('public.guardados') is not null),
  ('0010_tarjeta_lealtad',              to_regclass('public.tarjetas_lealtad') is not null),
  ('0011_acerca_de_mi',                 exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'estilistas' and column_name = 'acerca')),
  ('0012_productos_del_trabajo',        exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'trabajos' and column_name = 'productos')),
  ('0013_segunda_foto',                 exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'trabajos' and column_name = 'foto_extra')),
  ('0014_correo_registrado',            to_regprocedure('public.correo_registrado(text)') is not null),
  ('0015_invitar_por_celular_y_fotos',  to_regprocedure('public.invitar_por_celular(uuid, text, uuid)') is not null
                                        and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'estilistas' and column_name = 'foto_propuesta')),
  ('0016_cancelar_mi_cita',             to_regprocedure('public.cancelar_mi_cita(uuid)') is not null
                                        and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'citas' and column_name = 'cancelada_por')),
  ('0017_citas_en_vivo',                exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'citas'))
) as a(actualizacion, ok)
order by a.actualizacion;
