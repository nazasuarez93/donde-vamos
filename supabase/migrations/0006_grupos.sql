-- ¿Dónde vamos? abierto a cualquiera, con datos separados por grupo.
-- Cada persona puede estar en varios grupos y trabaja siempre en su "grupo activo"
-- (profiles.current_group_id). Las reglas de seguridad solo dejan ver y tocar datos del grupo activo.

-- ---------- Tablas nuevas ----------
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'miembro' check (role in ('admin', 'miembro')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_user_idx on public.group_members (user_id);

create table public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days',
  is_active boolean not null default true
);
create index group_invites_group_idx on public.group_invites (group_id);

alter table public.profiles add column current_group_id uuid references public.groups (id) on delete set null;

-- ---------- group_id en los datos ----------
alter table public.places add column group_id uuid references public.groups (id) on delete cascade;
alter table public.collections add column group_id uuid references public.groups (id) on delete cascade;
alter table public.tags add column group_id uuid references public.groups (id) on delete cascade;
alter table public.share_links add column group_id uuid references public.groups (id) on delete cascade;
alter table public.bot_messages add column group_id uuid references public.groups (id) on delete set null;

-- ---------- Migrar lo existente al grupo "Naza y Ale" ----------
do $$
declare
  v_group uuid;
  v_owner uuid;
begin
  select p.id into v_owner from public.profiles p join auth.users u on u.id = p.id
   where lower(u.email) = 'nazasuarez_93@hotmail.com';
  insert into public.groups (name, created_by) values ('Naza y Ale', v_owner) returning id into v_group;
  insert into public.group_members (group_id, user_id, role)
    select v_group, p.id, 'admin' from public.profiles p where p.is_member;
  update public.profiles set current_group_id = v_group where is_member;
  update public.places set group_id = v_group;
  update public.collections set group_id = v_group;
  update public.tags set group_id = v_group;
  update public.share_links set group_id = v_group;
  update public.bot_messages set group_id = v_group;
end $$;

alter table public.places alter column group_id set not null;
alter table public.collections alter column group_id set not null;
alter table public.tags alter column group_id set not null;
alter table public.share_links alter column group_id set not null;
create index places_group_idx on public.places (group_id);
create index collections_group_idx on public.collections (group_id);
create index tags_group_idx on public.tags (group_id);
create index share_links_group_idx on public.share_links (group_id);

-- Lo único pasa a ser "dentro del mismo grupo"
alter table public.places drop constraint places_google_place_id_key;
create unique index places_group_google_place_unique on public.places (group_id, google_place_id);
drop index public.tags_name_unique;
create unique index tags_group_name_unique on public.tags (group_id, lower(name));

-- ---------- Funciones de apoyo ----------
-- Grupo activo de quien hace la consulta (solo si sigue siendo miembro)
create or replace function public.current_group()
returns uuid language sql stable security definer set search_path = '' as $$
  select p.current_group_id from public.profiles p
  where p.id = (select auth.uid())
    and exists (select 1 from public.group_members gm
                where gm.group_id = p.current_group_id and gm.user_id = p.id);
$$;

create or replace function public.is_group_member(p_group uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members gm
                 where gm.group_id = p_group and gm.user_id = (select auth.uid()));
$$;

-- Ahora cualquiera con cuenta es miembro de la app
create or replace function public.is_member()
returns boolean language sql stable set search_path = '' as $$
  select (select auth.uid()) is not null;
$$;

-- Si la app no manda group_id, se usa el grupo activo
create or replace function public.set_group_default()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.group_id is null then
    new.group_id := public.current_group();
  end if;
  return new;
end;
$$;
create trigger places_group_default before insert on public.places for each row execute function public.set_group_default();
create trigger collections_group_default before insert on public.collections for each row execute function public.set_group_default();
create trigger tags_group_default before insert on public.tags for each row execute function public.set_group_default();
create trigger share_links_group_default before insert on public.share_links for each row execute function public.set_group_default();

-- Registro abierto: todos los perfiles nuevos son miembros (sin grupo hasta que creen o se sumen a uno)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, is_member)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)), true);
  return new;
end;
$$;
update public.profiles set is_member = true;
drop table public.member_allowlist;

-- ---------- Acciones de grupo (RPC) ----------
create or replace function public.create_group(p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_group uuid; v_user uuid := (select auth.uid());
begin
  if v_user is null then raise exception 'no_autenticado'; end if;
  if (select count(*) from public.group_members where user_id = v_user) >= 10 then
    raise exception 'demasiados_grupos';
  end if;
  insert into public.groups (name, created_by) values (btrim(p_name), v_user) returning id into v_group;
  insert into public.group_members (group_id, user_id, role) values (v_group, v_user, 'admin');
  update public.profiles set current_group_id = v_group where id = v_user;
  return v_group;
end;
$$;

create or replace function public.set_current_group(p_group uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_group_member(p_group) then raise exception 'no_es_miembro'; end if;
  update public.profiles set current_group_id = p_group where id = (select auth.uid());
end;
$$;

-- Datos públicos de una invitación (para mostrar "X te invitó a Y" antes de entrar)
create or replace function public.invite_info(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('group_name', g.name, 'invited_by', p.display_name)
  from public.group_invites i
  join public.groups g on g.id = i.group_id
  left join public.profiles p on p.id = i.created_by
  where i.token = p_token and i.is_active and i.expires_at > now();
$$;

create or replace function public.accept_invite(p_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_group uuid; v_user uuid := (select auth.uid());
begin
  if v_user is null then raise exception 'no_autenticado'; end if;
  select group_id into v_group from public.group_invites
   where token = p_token and is_active and expires_at > now();
  if v_group is null then raise exception 'invitacion_invalida'; end if;
  if (select count(*) from public.group_members where group_id = v_group) >= 50 then
    raise exception 'grupo_lleno';
  end if;
  insert into public.group_members (group_id, user_id) values (v_group, v_user) on conflict do nothing;
  update public.profiles set current_group_id = v_group where id = v_user;
  return v_group;
end;
$$;

create or replace function public.leave_group(p_group uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select auth.uid());
begin
  delete from public.group_members where group_id = p_group and user_id = v_user;
  -- Si no queda nadie, se borra el grupo con todos sus datos
  if not exists (select 1 from public.group_members where group_id = p_group) then
    delete from public.groups where id = p_group;
  elsif not exists (select 1 from public.group_members where group_id = p_group and role = 'admin') then
    update public.group_members set role = 'admin'
     where group_id = p_group and user_id = (select user_id from public.group_members where group_id = p_group order by joined_at limit 1);
  end if;
  update public.profiles
     set current_group_id = (select group_id from public.group_members where user_id = v_user order by joined_at limit 1)
   where id = v_user and (current_group_id = p_group or current_group_id is null);
end;
$$;

revoke all on function public.create_group(text), public.set_current_group(uuid), public.accept_invite(text), public.leave_group(uuid) from public, anon;
grant execute on function public.create_group(text), public.set_current_group(uuid), public.accept_invite(text), public.leave_group(uuid) to authenticated;
revoke all on function public.invite_info(text) from public;
grant execute on function public.invite_info(text) to anon, authenticated;
revoke all on function public.current_group(), public.is_group_member(uuid), public.set_group_default() from public, anon;
grant execute on function public.current_group(), public.is_group_member(uuid) to authenticated;

-- ---------- Reglas de seguridad ----------
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_invites enable row level security;

create policy groups_select on public.groups for select to authenticated
  using ((select public.is_group_member(id)));
create policy groups_update on public.groups for update to authenticated
  using (exists (select 1 from public.group_members gm where gm.group_id = groups.id and gm.user_id = (select auth.uid()) and gm.role = 'admin'))
  with check (exists (select 1 from public.group_members gm where gm.group_id = groups.id and gm.user_id = (select auth.uid()) and gm.role = 'admin'));

create policy group_members_select on public.group_members for select to authenticated
  using ((select public.is_group_member(group_id)));

create policy group_invites_select on public.group_invites for select to authenticated
  using (group_id = (select public.current_group()));
create policy group_invites_insert on public.group_invites for insert to authenticated
  with check (group_id = (select public.current_group()) and created_by = (select auth.uid()));
create policy group_invites_update on public.group_invites for update to authenticated
  using (group_id = (select public.current_group())) with check (group_id = (select public.current_group()));

-- Perfiles: el propio y los de quienes comparten el grupo activo
drop policy profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid())
         or exists (select 1 from public.group_members gm
                    where gm.user_id = profiles.id and gm.group_id = (select public.current_group())));

drop policy categories_select on public.categories;
create policy categories_select on public.categories for select to authenticated using (true);

drop policy places_all on public.places;
create policy places_all on public.places for all to authenticated
  using (group_id = (select public.current_group()))
  with check (group_id = (select public.current_group()));

drop policy collections_all on public.collections;
create policy collections_all on public.collections for all to authenticated
  using (group_id = (select public.current_group()))
  with check (group_id = (select public.current_group()));

drop policy tags_all on public.tags;
create policy tags_all on public.tags for all to authenticated
  using (group_id = (select public.current_group()))
  with check (group_id = (select public.current_group()));

drop policy place_tags_all on public.place_tags;
create policy place_tags_all on public.place_tags for all to authenticated
  using (exists (select 1 from public.places p where p.id = place_id and p.group_id = (select public.current_group())))
  with check (exists (select 1 from public.places p join public.tags t on t.id = tag_id
                      where p.id = place_id and t.group_id = p.group_id and p.group_id = (select public.current_group())));

drop policy collection_places_all on public.collection_places;
create policy collection_places_all on public.collection_places for all to authenticated
  using (exists (select 1 from public.collections c where c.id = collection_id and c.group_id = (select public.current_group())))
  with check (exists (select 1 from public.collections c join public.places p on p.id = place_id
                      where c.id = collection_id and p.group_id = c.group_id and c.group_id = (select public.current_group())));

drop policy share_links_all on public.share_links;
create policy share_links_all on public.share_links for all to authenticated
  using (group_id = (select public.current_group()))
  with check (group_id = (select public.current_group())
              and (collection_id is null or exists (select 1 from public.collections c
                                                    where c.id = collection_id and c.group_id = share_links.group_id)));

drop policy reviews_select on public.reviews;
drop policy reviews_insert on public.reviews;
drop policy reviews_update on public.reviews;
drop policy reviews_delete on public.reviews;
create policy reviews_select on public.reviews for select to authenticated
  using (exists (select 1 from public.places p where p.id = place_id and p.group_id = (select public.current_group())));
create policy reviews_insert on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.places p where p.id = place_id and p.group_id = (select public.current_group())));
create policy reviews_update on public.reviews for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy reviews_delete on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy bot_messages_select on public.bot_messages;
create policy bot_messages_select on public.bot_messages for select to authenticated
  using (profile_id = (select auth.uid()));

grant select, update on public.groups to authenticated;
grant select on public.group_members to authenticated;
grant select, insert, update on public.group_invites to authenticated;

-- ---------- Links compartidos: solo lugares del grupo dueño del link ----------
create or replace function public.get_shared_places(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  l public.share_links;
  result jsonb;
begin
  select * into l from public.share_links where token = p_token and is_active;
  if not found then
    return null;
  end if;

  select jsonb_build_object(
    'title', case when l.kind = 'collection'
                  then (select c.name from public.collections c where c.id = l.collection_id)
                  else l.city end,
    'places', coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'category', p.category_id,
        'address', p.address, 'city', p.city, 'lat', p.lat, 'lng', p.lng,
        'photo_url', p.photo_url, 'maps_url', p.maps_url, 'status', p.status,
        'avg_rating', case when l.include_reviews then (select round(avg(r.rating)::numeric, 1) from public.reviews r where r.place_id = p.id) end
      ) order by p.name), '[]'::jsonb)
  ) into result
  from public.places p
  where p.group_id = l.group_id
    and ((l.kind = 'collection' and p.id in (select cp.place_id from public.collection_places cp where cp.collection_id = l.collection_id))
      or (l.kind = 'city' and lower(p.city) = lower(l.city)));

  return result;
end;
$$;

-- ---------- Bot: grupo con el que trabaja cada persona ----------
create or replace function public.bot_profile(p_profile uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'group_id', p.current_group_id,
    'group_name', g.name,
    'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g2.id, 'name', g2.name) order by gm.joined_at)
                        from public.group_members gm join public.groups g2 on g2.id = gm.group_id
                        where gm.user_id = p.id), '[]'::jsonb),
    'today', (select count(*) from public.bot_messages b
              where b.profile_id = p.id and b.source is not null and b.created_at > now() - interval '24 hours')
  )
  from public.profiles p
  left join public.groups g on g.id = p.current_group_id
    and exists (select 1 from public.group_members gm where gm.group_id = g.id and gm.user_id = p.id)
  where p.id = p_profile;
$$;

create or replace function public.bot_set_group(p_profile uuid, p_group uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.group_members where group_id = p_group and user_id = p_profile) then
    return false;
  end if;
  update public.profiles set current_group_id = p_group where id = p_profile;
  return true;
end;
$$;
revoke all on function public.bot_profile(uuid), public.bot_set_group(uuid, uuid) from public, anon, authenticated;

-- ---------- Privacidad de los perfiles ----------
-- Los compañeros de grupo ven nombre y avatar; el teléfono solo lo ve cada uno (por RPC).
revoke select, insert, update, references on public.profiles from anon;
revoke select, insert, references on public.profiles from authenticated;
grant select (id, display_name, avatar_url, is_member, created_at, current_group_id) on public.profiles to authenticated;

create or replace function public.my_phone()
returns text language sql stable security definer set search_path = '' as $$
  select whatsapp_phone from public.profiles where id = (select auth.uid());
$$;
revoke all on function public.my_phone() from public, anon;
grant execute on function public.my_phone() to authenticated;
revoke execute on function public.set_group_default() from authenticated;
