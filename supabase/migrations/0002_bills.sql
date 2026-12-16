-- 0002_bills.sql (re-runnable)
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  doc_type text not null default 'invoice' check (doc_type in ('invoice','quotation','bill')),
  bill_no text, vendor_name text, bill_date date,
  total_amount numeric(12,2), tax_amount numeric(12,2),
  asset_id uuid references public.assets on delete set null,
  location_id uuid references public.locations on delete set null,
  purchase_request_id uuid references public.purchase_requests on delete set null,
  notes text,
  file_path text not null unique, file_name text, file_size bigint,
  file_hash text not null unique,
  ai_extracted jsonb,
  uploaded_by uuid references public.profiles default auth.uid(),
  created_at timestamptz default now()
);
create index if not exists bills_asset_idx on public.bills(asset_id);
create index if not exists bills_location_idx on public.bills(location_id);
alter table public.bills enable row level security;

drop policy if exists bills_admin on public.bills;
drop policy if exists bills_principal on public.bills;
drop policy if exists bills_dept on public.bills;
drop policy if exists bills_insert on public.bills;

create policy bills_admin on public.bills for all to authenticated
  using (public.has_role('system_admin')) with check (public.has_role('system_admin'));
create policy bills_principal on public.bills for select to authenticated
  using (public.has_role('principal'));
create policy bills_dept on public.bills for select to authenticated using (
  uploaded_by = auth.uid()
  or location_id in (select id from public.locations where department_id = public.my_department())
  or asset_id in (select id from public.assets where department_id = public.my_department()));
create policy bills_insert on public.bills for insert to authenticated with check (
  uploaded_by = auth.uid() and (public.has_role('hod') or public.has_role('lab_incharge')));

drop trigger if exists audit_bills on public.bills;
create trigger audit_bills after insert or update or delete on public.bills
  for each row execute function public.audit_row();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bills','bills',false,10485760,array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = array['application/pdf'];

drop policy if exists bills_obj_read on storage.objects;
drop policy if exists bills_obj_insert on storage.objects;
drop policy if exists bills_obj_delete on storage.objects;

create policy bills_obj_read on storage.objects for select to authenticated
  using (bucket_id = 'bills' and exists (select 1 from public.bills b where b.file_path = storage.objects.name));
create policy bills_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'bills' and (public.has_role('system_admin') or public.has_role('hod') or public.has_role('lab_incharge')));
create policy bills_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'bills' and public.has_role('system_admin'));
