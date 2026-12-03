-- Avisos de planes por Telegram: al armar un plan y un recordatorio el día anterior.

alter table public.events add column notified_at timestamptz;
alter table public.events add column reminded_at timestamptz;

-- Si cambia el día u hora del plan, se vuelve a mandar el recordatorio.
create or replace function public.events_reset_recordatorio()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.starts_at is distinct from old.starts_at then
    new.reminded_at := null;
  end if;
  return new;
end $$;
create trigger events_reset_recordatorio before update on public.events
  for each row execute function public.events_reset_recordatorio();

-- Clave de la tarea programada: se genera acá y no sale de la base.
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;
create table privado.config (clave text primary key, valor text not null);
insert into privado.config (clave, valor) values ('tarea_avisos', encode(extensions.gen_random_bytes(32), 'hex'));

create or replace function public.clave_tarea_valida(p_clave text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.config where clave = 'tarea_avisos' and valor = p_clave and p_clave <> '');
$$;
revoke all on function public.clave_tarea_valida(text) from public, anon, authenticated;
grant execute on function public.clave_tarea_valida(text) to service_role;

-- Tarea diaria a las 10:00 de Argentina (13:00 UTC): recordatorios de los planes de mañana.
create extension if not exists pg_net;
create extension if not exists pg_cron;
select cron.schedule(
  'recordatorios-planes',
  '0 13 * * *',
  $cron$
  select net.http_post(
    url := 'https://hphcxrionfiqfdwvxfsh.supabase.co/functions/v1/avisos-planes',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-clave-tarea', (select valor from privado.config where clave = 'tarea_avisos')),
    body := '{"tipo":"recordatorios"}'::jsonb,
    timeout_milliseconds := 30000
  );
  $cron$
);
