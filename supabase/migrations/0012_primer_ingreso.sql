-- Primer ingreso: presentación, guía en pantalla y "primeros pasos" (se guarda por persona).
alter table public.profiles
  add column intro_vista_at timestamptz,
  add column guia_vista_at timestamptz,
  add column pasos_ocultos_at timestamptz,
  add column app_instalada_at timestamptz;
grant update (intro_vista_at, guia_vista_at, pasos_ocultos_at, app_instalada_at) on public.profiles to authenticated;
-- profiles usa permisos por columna: las columnas nuevas también necesitan permiso de lectura
grant select (intro_vista_at, guia_vista_at, pasos_ocultos_at, app_instalada_at) on public.profiles to authenticated;
