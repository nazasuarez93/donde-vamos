-- Reportes de errores desde la app (ayudante Pin Pin). Solo la admin los ve.
create table public.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;
create policy app_admins_select_own on public.app_admins for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.is_app_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_app_admin() from public, anon;
grant execute on function public.is_app_admin() to authenticated;

-- La primera cuenta creada (la dueña de la app) es la que ve los reportes
insert into public.app_admins (user_id) select id from auth.users order by created_at limit 1;

create table public.error_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  group_id uuid references public.groups (id) on delete set null,
  page text not null check (char_length(page) <= 300),
  description text not null check (char_length(btrim(description)) between 3 and 2000),
  context jsonb,
  status text not null default 'nuevo' check (status in ('nuevo', 'revisando', 'resuelto')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index error_reports_status_idx on public.error_reports (status, created_at desc);
create index error_reports_user_idx on public.error_reports (user_id);
create index error_reports_group_idx on public.error_reports (group_id);

alter table public.error_reports enable row level security;
create policy error_reports_insert on public.error_reports for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'nuevo');
create policy error_reports_select on public.error_reports for select to authenticated
  using ((select public.is_app_admin()));
create policy error_reports_update on public.error_reports for update to authenticated
  using ((select public.is_app_admin())) with check ((select public.is_app_admin()));
create policy error_reports_delete on public.error_reports for delete to authenticated
  using ((select public.is_app_admin()));
grant select, insert, update, delete on public.error_reports to authenticated;
grant select on public.app_admins to authenticated;
