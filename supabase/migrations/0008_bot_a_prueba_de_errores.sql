-- Bot a prueba de errores: nuevos estados de conversación y reconocimiento de celulares mal cargados.
alter table public.bot_messages drop constraint bot_messages_status_check;
alter table public.bot_messages add constraint bot_messages_status_check
  check (status = any (array['recibido', 'esperando_categoria', 'esperando_nombre', 'esperando_eleccion',
                             'procesado', 'no_identificado', 'duplicado', 'cancelado']));

-- Busca al miembro por celular. Primero coincidencia exacta (con o sin el 9 de Argentina);
-- si no hay, compara los últimos 10 dígitos, solo si hay una única coincidencia.
create or replace function public.profile_by_whatsapp(p_phone text)
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_id uuid;
  v_count int;
begin
  if length(v_phone) < 8 then return null; end if;
  select id into v_id from public.profiles
   where is_member
     and (whatsapp_phone = v_phone
          or whatsapp_phone = regexp_replace(v_phone, '^549', '54')
          or regexp_replace(whatsapp_phone, '^54(?!9)', '549') = v_phone)
   limit 1;
  if v_id is not null then return v_id; end if;

  select count(*), min(id::text)::uuid into v_count, v_id from public.profiles
   where is_member and whatsapp_phone is not null and length(whatsapp_phone) >= 10
     and right(whatsapp_phone, 10) = right(v_phone, 10);
  if v_count = 1 then return v_id; end if;
  return null;
end;
$$;
revoke all on function public.profile_by_whatsapp(text) from public, anon, authenticated;
