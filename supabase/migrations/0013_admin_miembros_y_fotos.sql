-- Admins del grupo: cambiar rol y sacar integrantes
create or replace function public.is_group_admin(p_group uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = p_group and user_id = (select auth.uid()) and role = 'admin');
$$;

create or replace function public.set_member_role(p_group uuid, p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_group_admin(p_group) then raise exception 'solo_admins'; end if;
  if p_role not in ('admin', 'miembro') then raise exception 'rol_invalido'; end if;
  if p_role = 'miembro' and not exists (
    select 1 from public.group_members where group_id = p_group and role = 'admin' and user_id <> p_user
  ) then raise exception 'ultimo_admin'; end if;
  update public.group_members set role = p_role where group_id = p_group and user_id = p_user;
end; $$;

create or replace function public.remove_member(p_group uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_group_admin(p_group) then raise exception 'solo_admins'; end if;
  if p_user = (select auth.uid()) then raise exception 'usa_salir_del_grupo'; end if;
  if exists (select 1 from public.group_members where group_id = p_group and user_id = p_user and role = 'admin') then
    raise exception 'quitar_admin_primero';
  end if;
  delete from public.group_members where group_id = p_group and user_id = p_user;
  update public.profiles
     set current_group_id = (select group_id from public.group_members where user_id = p_user order by joined_at limit 1)
   where id = p_user and current_group_id = p_group;
end; $$;

revoke all on function public.is_group_admin(uuid), public.set_member_role(uuid, uuid, text), public.remove_member(uuid, uuid) from public, anon;
grant execute on function public.is_group_admin(uuid), public.set_member_role(uuid, uuid, text), public.remove_member(uuid, uuid) to authenticated;

-- Fotos de perfil
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "avatars_subir_propia" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars_cambiar_propia" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars_borrar_propia" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
