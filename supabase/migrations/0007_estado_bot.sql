-- Estado del bot para la persona logueada (sin exponer el teléfono ni el chat de Telegram)
create or replace function public.my_bot_status()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('has_phone', p.whatsapp_phone is not null, 'linked', p.telegram_chat_id is not null)
  from public.profiles p where p.id = (select auth.uid());
$$;
revoke all on function public.my_bot_status() from public, anon;
grant execute on function public.my_bot_status() to authenticated;
