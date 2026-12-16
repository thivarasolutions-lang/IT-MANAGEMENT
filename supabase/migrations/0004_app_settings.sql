-- 0004_app_settings.sql (re-runnable): editable sidebar menu + future app settings
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now(),
  updated_by uuid
);
alter table public.app_settings enable row level security;

drop policy if exists read_app_settings on public.app_settings;
create policy read_app_settings on public.app_settings for select to authenticated using (true);

drop policy if exists admin_app_settings on public.app_settings;
create policy admin_app_settings on public.app_settings for all to authenticated
  using (has_role('system_admin')) with check (has_role('system_admin'));
