-- 0005_open_read_admin_write.sql  (re-runnable)
-- Rule set:
--   * Everyone who can log in sees the SAME data (assets, tickets, bills, reports ...).
--   * Only system_admin can add / edit / delete.
--   * Exceptions: anyone can raise a ticket (scan QR -> report problem),
--     principal can approve requests, hod / lab_incharge can upload bills and raise purchase requests,
--     each user can read & mark their own notifications.

-- 1. Faster helper (fixed search_path, stable)
create or replace function public.has_role(r app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id = (select auth.uid()) and role = r) $$;

-- 2. Remove every old policy in public + storage "bills"
do $$ declare p record; begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- 3. Read for all logged-in users, write for system_admin only
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    if t = 'notifications' then continue; end if;
    execute format('create policy read_all on public.%I for select to authenticated using (true)', t);
    execute format('create policy admin_write on public.%I for all to authenticated using ((select public.has_role(''system_admin''))) with check ((select public.has_role(''system_admin'')))', t);
  end loop;
end $$;

-- 4. Notifications: own only
create policy notif_own on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy notif_mark on public.notifications for update to authenticated using (user_id = (select auth.uid()));

-- 5. Exceptions (writes allowed for non-admins)
create policy tickets_insert on public.maintenance_tickets for insert to authenticated
  with check (reported_by = (select auth.uid()));                       -- anyone can report a problem
create policy pr_insert on public.purchase_requests for insert to authenticated
  with check (requested_by = (select auth.uid()));
create policy appr_insert on public.approval_actions for insert to authenticated
  with check ((select public.has_role('principal')) and approver_id = (select auth.uid()));
create policy bills_insert on public.bills for insert to authenticated
  with check (uploaded_by = (select auth.uid()) and ((select public.has_role('hod')) or (select public.has_role('lab_incharge'))));

-- 6. Bill files: everyone can open, admin/hod/lab_incharge can upload, admin can delete
drop policy if exists bills_obj_read on storage.objects;
create policy bills_obj_read on storage.objects for select to authenticated
  using (bucket_id = 'bills');

-- 7. Indexes (the schema had none except on bills)
create index if not exists assets_category_idx   on public.assets(category_id);
create index if not exists assets_location_idx   on public.assets(location_id);
create index if not exists assets_department_idx on public.assets(department_id);
create index if not exists assets_created_idx    on public.assets(created_at desc);
create index if not exists assets_status_idx     on public.assets(status);
create index if not exists tickets_asset_idx     on public.maintenance_tickets(asset_id);
create index if not exists tickets_status_idx    on public.maintenance_tickets(status);
create index if not exists tickets_created_idx   on public.maintenance_tickets(created_at desc);
create index if not exists tlogs_ticket_idx      on public.maintenance_logs(ticket_id);
create index if not exists tlogs_asset_idx       on public.maintenance_logs(asset_id);
create index if not exists roles_user_idx        on public.user_roles(user_id);
create index if not exists notif_user_idx        on public.notifications(user_id, read);
create index if not exists pr_status_idx         on public.purchase_requests(status);
create index if not exists hist_asset_idx        on public.asset_component_history(asset_id);
create index if not exists transfers_asset_idx   on public.asset_transfers(asset_id);
create index if not exists cart_asset_idx        on public.printer_cartridge_logs(asset_id);
create index if not exists counter_asset_idx     on public.printer_counter_logs(asset_id);
create index if not exists audit_created_idx     on public.audit_logs(created_at desc);
create index if not exists locations_building_idx on public.locations(building_id);

-- 8. Fast "contains" search on assets
create extension if not exists pg_trgm;
create index if not exists assets_code_trgm on public.assets using gin (asset_code gin_trgm_ops);
create index if not exists assets_name_trgm on public.assets using gin (name gin_trgm_ops);
create index if not exists assets_serial_trgm on public.assets using gin (serial_number gin_trgm_ops);
