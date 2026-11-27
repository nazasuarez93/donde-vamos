-- Bot de Telegram: vinculación del chat con el perfil (por número de teléfono)
alter table public.profiles add column if not exists telegram_chat_id bigint unique;

-- Mensajes del bot: canal de origen
alter table public.bot_messages add column if not exists channel text not null default 'whatsapp'
  check (channel in ('whatsapp', 'telegram'));

-- Vincula un chat de Telegram con el miembro cuyo número coincide. Devuelve el id del perfil.
create or replace function public.link_telegram(p_phone text, p_chat_id bigint)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_id uuid;
begin
  if v_phone = '' then
    return null;
  end if;
  v_id := public.profile_by_whatsapp(v_phone);
  if v_id is null then
    return null;
  end if;
  update public.profiles set telegram_chat_id = null where telegram_chat_id = p_chat_id and id <> v_id;
  update public.profiles set telegram_chat_id = p_chat_id where id = v_id;
  return v_id;
end;
$$;

create or replace function public.profile_by_telegram(p_chat_id bigint)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.profiles where is_member and telegram_chat_id = p_chat_id limit 1;
$$;

revoke all on function public.link_telegram(text, bigint) from public, anon, authenticated;
revoke all on function public.profile_by_telegram(bigint) from public, anon, authenticated;
