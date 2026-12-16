-- Campus IT Manager: foundation schema (all 28 tables), RLS, triggers
create extension if not exists pgcrypto;
create type app_role as enum ('system_admin','principal','hod','lab_incharge');
create type asset_status as enum ('working','faulty','under_maintenance','scrapped');
create type ticket_status as enum ('open','pending','in_progress','waiting_for_approval','completed','closed');
create type priority_level as enum ('low','medium','high','critical');
create type approval_decision as enum ('pending','approved','rejected','need_clarification');
create type txn_type as enum ('purchase','issue','return');

create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create table colleges (id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz default now(), updated_at timestamptz default now());
create table buildings (id uuid primary key default gen_random_uuid(), college_id uuid references colleges not null, name text not null, created_at timestamptz default now(), updated_at timestamptz default now());
create table profiles (id uuid primary key references auth.users on delete cascade, full_name text, email text, department_id uuid, created_at timestamptz default now(), updated_at timestamptz default now());
create table departments (id uuid primary key default gen_random_uuid(), college_id uuid references colleges not null, name text not null, code text, hod_id uuid references profiles, created_at timestamptz default now(), updated_at timestamptz default now());
alter table profiles add foreign key (department_id) references departments;
create table locations (id uuid primary key default gen_random_uuid(), building_id uuid references buildings not null, department_id uuid references departments, floor text, room_number text, lab_name text, incharge_id uuid references profiles, description text, created_at timestamptz default now(), updated_at timestamptz default now());
create table user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references profiles on delete cascade not null, role app_role not null, unique(user_id, role));

create table asset_categories (id uuid primary key default gen_random_uuid(), name text unique not null, code_prefix text);
create table suppliers (id uuid primary key default gen_random_uuid(), name text not null, contact text, email text, created_at timestamptz default now());
create table assets (id uuid primary key default gen_random_uuid(), asset_code text unique not null, category_id uuid references asset_categories not null, name text, brand text, model text, serial_number text, location_id uuid references locations, department_id uuid references departments, status asset_status default 'working', purchase_date date, purchase_cost numeric(12,2), warranty_expiry date, supplier_id uuid references suppliers, disposed_at date, disposal_notes text, created_by uuid references profiles, created_at timestamptz default now(), updated_at timestamptz default now());
create table asset_specs (asset_id uuid primary key references assets on delete cascade, specs jsonb not null default '{}');
create table asset_assignments (id uuid primary key default gen_random_uuid(), asset_id uuid references assets not null, location_id uuid references locations, assigned_at timestamptz default now(), released_at timestamptz);
create table asset_transfers (id uuid primary key default gen_random_uuid(), asset_id uuid references assets not null, from_location_id uuid references locations, to_location_id uuid references locations not null, reason text, requested_by uuid references profiles, approved_by uuid references profiles, status text default 'completed', transfer_date date default current_date, created_at timestamptz default now());
create table asset_documents (id uuid primary key default gen_random_uuid(), asset_id uuid references assets not null, file_path text not null, doc_type text, uploaded_by uuid references profiles, created_at timestamptz default now());
create table printer_details (asset_id uuid primary key references assets on delete cascade, printer_type text, connection text, ip_address inet, cartridge_model text, drum_details text);
create table printer_cartridge_logs (id uuid primary key default gen_random_uuid(), asset_id uuid references assets not null, old_cartridge_no text, new_cartridge_no text, replaced_on date default current_date, cost numeric(10,2), replaced_by uuid references profiles, remarks text);
create table printer_counter_logs (id uuid primary key default gen_random_uuid(), asset_id uuid references assets not null, page_count int not null, recorded_on date default current_date, recorded_by uuid references profiles);
create table network_device_details (asset_id uuid primary key references assets on delete cascade, device_type text, ip_address inet, mac_address macaddr, port_details text, installed_on date, connected_to uuid references assets);
create table warranty_records (id uuid primary key default gen_random_uuid(), asset_id uuid references assets not null, provider text, starts_on date, expires_on date, notes text);

create table maintenance_tickets (id uuid primary key default gen_random_uuid(), ticket_no bigint generated always as identity, asset_id uuid references assets not null, reported_by uuid references profiles, department_id uuid references departments, description text not null, category text, priority priority_level default 'medium', assigned_to uuid references profiles, status ticket_status default 'open', resolution text, complaint_date date default current_date, completed_on date, next_service_date date, cost numeric(10,2), created_at timestamptz default now(), updated_at timestamptz default now());
create table maintenance_logs (id uuid primary key default gen_random_uuid(), ticket_id uuid references maintenance_tickets, asset_id uuid references assets not null, action_taken text, status ticket_status, logged_by uuid references profiles, logged_at timestamptz default now());
create table components (id uuid primary key default gen_random_uuid(), name text not null, brand text, model text, part_number text, min_stock int default 0);
create table component_stock (component_id uuid primary key references components, quantity int not null default 0 check (quantity >= 0), storage_location text, updated_at timestamptz default now());
create table component_transactions (id uuid primary key default gen_random_uuid(), component_id uuid references components not null, type txn_type not null, quantity int not null check (quantity > 0), asset_id uuid references assets, department_id uuid references departments, supplier_id uuid references suppliers, unit_cost numeric(10,2), performed_by uuid references profiles, created_at timestamptz default now());
create table asset_component_history (id uuid primary key default gen_random_uuid(), asset_id uuid references assets not null, component_type text not null, old_value text, new_value text, reason text, cost numeric(10,2), purchase_request_id uuid, approval_ref uuid, replaced_by uuid references profiles, removed_condition text, replaced_on date default current_date, removed boolean default true);

create table purchase_requests (id uuid primary key default gen_random_uuid(), request_no bigint generated always as identity, requested_by uuid references profiles not null, department_id uuid references departments, asset_id uuid references assets, component_id uuid references components, item_name text, quantity int default 1, reason text, estimated_cost numeric(12,2), supplier_id uuid references suppliers, hod_recommendation text, status approval_decision default 'pending', actual_cost numeric(12,2), invoice_path text, created_at timestamptz default now(), updated_at timestamptz default now());
alter table asset_component_history add foreign key (purchase_request_id) references purchase_requests;
create table approval_actions (id uuid primary key default gen_random_uuid(), request_id uuid references purchase_requests not null, approver_id uuid references profiles not null, decision approval_decision not null, comments text, approved_amount numeric(12,2), decided_at timestamptz default now());
create table notifications (id uuid primary key default gen_random_uuid(), user_id uuid references profiles not null, type text, message text, link text, read boolean default false, created_at timestamptz default now());
create table audit_logs (id uuid primary key default gen_random_uuid(), actor_id uuid, table_name text, record_id uuid, action text, old_data jsonb, new_data jsonb, created_at timestamptz default now());

create or replace function block_mutation() returns trigger language plpgsql as $$
begin raise exception '% is append-only', tg_table_name; end $$;
create trigger approval_immutable before update or delete on approval_actions for each row execute function block_mutation();
create trigger audit_immutable before update or delete on audit_logs for each row execute function block_mutation();

create or replace function audit_row() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_logs(actor_id, table_name, record_id, action, old_data, new_data)
  values (auth.uid(), tg_table_name, coalesce((to_jsonb(new)->>'id')::uuid, (to_jsonb(old)->>'id')::uuid), tg_op,
          case when tg_op <> 'INSERT' then to_jsonb(old) end, case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
do $$ declare t text; begin
  foreach t in array array['assets','asset_transfers','maintenance_tickets','purchase_requests','approval_actions','asset_component_history','component_transactions'] loop
    execute format('create trigger audit_%1$s after insert or update or delete on %1$s for each row execute function audit_row()', t);
  end loop;
  foreach t in array array['colleges','buildings','departments','locations','profiles','assets','maintenance_tickets','purchase_requests'] loop
    execute format('create trigger upd_%1$s before update on %1$s for each row execute function set_updated_at()', t);
  end loop;
end $$;

create or replace function apply_stock_txn() returns trigger language plpgsql as $$
begin
  insert into component_stock(component_id, quantity) values (new.component_id, 0) on conflict do nothing;
  update component_stock set quantity = quantity + (case new.type when 'issue' then -new.quantity else new.quantity end), updated_at = now() where component_id = new.component_id;
  return new;
end $$;
create trigger trg_stock after insert on component_transactions for each row execute function apply_stock_txn();

create or replace function apply_transfer() returns trigger language plpgsql as $$
begin
  update assets set location_id = new.to_location_id where id = new.asset_id;
  update asset_assignments set released_at = now() where asset_id = new.asset_id and released_at is null;
  insert into asset_assignments(asset_id, location_id) values (new.asset_id, new.to_location_id);
  return new;
end $$;
create trigger trg_transfer after insert on asset_transfers for each row execute function apply_transfer();

create or replace function apply_approval() returns trigger language plpgsql as $$
begin update purchase_requests set status = new.decision where id = new.request_id; return new; end $$;
create trigger trg_approval after insert on approval_actions for each row execute function apply_approval();

create or replace function has_role(r app_role) returns boolean language sql stable security definer as $$
  select exists(select 1 from user_roles where user_id = auth.uid() and role = r) $$;
create or replace function my_department() returns uuid language sql stable security definer as $$
  select department_id from profiles where id = auth.uid() $$;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('alter table %I enable row level security', t);
  end loop; end $$;

do $$ declare t text; begin
  foreach t in array array['colleges','buildings','departments','locations','asset_categories','suppliers','components','component_stock'] loop
    execute format('create policy read_%1$s on %1$s for select to authenticated using (true)', t);
    execute format('create policy admin_%1$s on %1$s for all to authenticated using (has_role(''system_admin'')) with check (has_role(''system_admin''))', t);
  end loop;
  foreach t in array array['assets','asset_specs','asset_assignments','asset_transfers','asset_documents','printer_details','printer_cartridge_logs','printer_counter_logs','network_device_details','warranty_records','maintenance_logs','component_transactions','asset_component_history','user_roles'] loop
    execute format('create policy admin_%1$s on %1$s for all to authenticated using (has_role(''system_admin'')) with check (has_role(''system_admin''))', t);
    execute format('create policy principal_read_%1$s on %1$s for select to authenticated using (has_role(''principal''))', t);
  end loop;
end $$;

create policy dept_assets on assets for select to authenticated using (department_id = my_department());
create policy own_profile on profiles for select to authenticated using (id = auth.uid() or has_role('system_admin') or has_role('principal'));
create policy admin_profiles on profiles for all to authenticated using (has_role('system_admin')) with check (has_role('system_admin'));
create policy own_roles on user_roles for select to authenticated using (user_id = auth.uid());

create policy tickets_read on maintenance_tickets for select to authenticated using (has_role('system_admin') or has_role('principal') or department_id = my_department() or reported_by = auth.uid());
create policy tickets_insert on maintenance_tickets for insert to authenticated with check (reported_by = auth.uid());
create policy tickets_admin on maintenance_tickets for update to authenticated using (has_role('system_admin'));

create policy pr_read on purchase_requests for select to authenticated using (has_role('system_admin') or has_role('principal') or requested_by = auth.uid() or department_id = my_department());
create policy pr_insert on purchase_requests for insert to authenticated with check (requested_by = auth.uid());
create policy pr_admin on purchase_requests for update to authenticated using (has_role('system_admin'));
create policy appr_read on approval_actions for select to authenticated using (true);
create policy appr_insert on approval_actions for insert to authenticated with check (has_role('principal') and approver_id = auth.uid());

create policy notif_own on notifications for select to authenticated using (user_id = auth.uid());
create policy notif_mark on notifications for update to authenticated using (user_id = auth.uid());
create policy audit_read on audit_logs for select to authenticated using (has_role('system_admin') or has_role('principal'));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.profiles(id, email, full_name) values (new.id, new.email, new.raw_user_meta_data->>'full_name') on conflict (id) do nothing; return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

insert into asset_categories(name, code_prefix) values ('Computer','PC'),('Printer','PR'),('UPS','UPS'),('Network Device','NET'),('Scanner','SC');
