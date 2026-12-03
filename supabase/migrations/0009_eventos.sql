-- Calendario del grupo: eventos (planes) y quién va.
-- Todo queda dentro del grupo activo, igual que lugares y colecciones.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  starts_at timestamptz not null,
  ends_at timestamptz check (ends_at is null or ends_at >= starts_at),
  place_id uuid references public.places (id) on delete set null,
  notes text check (notes is null or char_length(notes) <= 1000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_group_starts_idx on public.events (group_id, starts_at);
create index events_place_idx on public.events (place_id);
create index events_created_by_idx on public.events (created_by);

create trigger events_group_default before insert on public.events
  for each row execute function public.set_group_default();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger events_updated_at before update on public.events
  for each row execute function public.touch_updated_at();

alter table public.events enable row level security;
-- Cualquier integrante del grupo activo ve, crea, edita y borra los eventos del grupo.
-- Si el evento tiene lugar, tiene que ser un lugar del mismo grupo.
create policy events_all on public.events for all to authenticated
  using (group_id = (select public.current_group()))
  with check (
    group_id = (select public.current_group())
    and (place_id is null or exists (select 1 from public.places p where p.id = place_id and p.group_id = events.group_id))
  );

create table public.event_attendees (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  response text not null check (response in ('voy', 'quizas', 'no')),
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index event_attendees_user_idx on public.event_attendees (user_id);

alter table public.event_attendees enable row level security;
-- Todos ven las respuestas de los eventos del grupo; cada uno solo carga o cambia la suya.
create policy event_attendees_select on public.event_attendees for select to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.group_id = (select public.current_group())));
create policy event_attendees_insert on public.event_attendees for insert to authenticated
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.events e where e.id = event_id and e.group_id = (select public.current_group())));
create policy event_attendees_update on public.event_attendees for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.events e where e.id = event_id and e.group_id = (select public.current_group())));
create policy event_attendees_delete on public.event_attendees for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.events, public.event_attendees to authenticated;
