-- 0006_fast_context.sql (re-runnable, safe even if 0004 was never run)

-- 1. The menu-settings table (same as 0004) — created here if missing, with the new open-read / admin-write rule
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now(),
  updated_by uuid
);
alter table public.app_settings enable row level security;
drop policy if exists read_app_settings  on public.app_settings;
drop policy if exists admin_app_settings on public.app_settings;
drop policy if exists read_all           on public.app_settings;
drop policy if exists admin_write        on public.app_settings;
create policy read_all on public.app_settings for select to authenticated using (true);
create policy admin_write on public.app_settings for all to authenticated
  using ((select public.has_role('system_admin'))) with check ((select public.has_role('system_admin')));

-- 2. One call returns roles + profile + unread count + menu (was 4 separate calls on every click)
create or replace function public.app_context() returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'roles',   coalesce((select jsonb_agg(role) from user_roles where user_id = (select auth.uid())), '[]'::jsonb),
    'profile', (select to_jsonb(p) from (select full_name, email, department_id from profiles where id = (select auth.uid())) p),
    'unread',  (select count(*) from notifications where user_id = (select auth.uid()) and read = false),
    'nav',     (select value from app_settings where key = 'nav')
  ) $$;
grant execute on function public.app_context() to authenticated;
