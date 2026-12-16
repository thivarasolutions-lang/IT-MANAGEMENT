-- 0003_operations.sql (re-runnable): tickets, approvals, notifications automation
create or replace function public.notify_roles(r app_role, t text, msg text, lnk text) returns void
language sql security definer set search_path = public as $$
  insert into notifications(user_id, type, message, link)
  select user_id, t, msg, lnk from user_roles where role = r $$;

-- Fix: approval must update request status no matter who approves
create or replace function public.apply_approval() returns trigger
language plpgsql security definer set search_path = public as $$
begin update purchase_requests set status = new.decision where id = new.request_id; return new; end $$;

-- Tickets: completed date
create or replace function public.ticket_before_update() returns trigger language plpgsql as $$
begin
  if new.status in ('completed','closed') and new.completed_on is null then new.completed_on := current_date; end if;
  return new;
end $$;
drop trigger if exists trg_ticket_bu on public.maintenance_tickets;
create trigger trg_ticket_bu before update on public.maintenance_tickets for each row execute function public.ticket_before_update();

-- Tickets: asset status + activity log + notifications
create or replace function public.ticket_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update assets set status = 'faulty' where id = new.asset_id and status = 'working';
    insert into maintenance_logs(ticket_id, asset_id, action_taken, status, logged_by)
      values (new.id, new.asset_id, 'Ticket created: ' || left(new.description, 200), new.status, auth.uid());
    perform notify_roles('system_admin','new_ticket','New ticket #' || new.ticket_no || ': ' || left(new.description, 80), '/tickets/' || new.id);
  elsif new.status is distinct from old.status then
    if new.status in ('in_progress','waiting_for_approval') then
      update assets set status = 'under_maintenance' where id = new.asset_id and status <> 'scrapped';
    elsif new.status in ('completed','closed') then
      update assets set status = 'working' where id = new.asset_id and status <> 'scrapped';
    end if;
    insert into maintenance_logs(ticket_id, asset_id, action_taken, status, logged_by)
      values (new.id, new.asset_id, 'Status: ' || old.status::text || ' -> ' || new.status::text || coalesce(' | ' || new.resolution, ''), new.status, auth.uid());
    if new.status = 'completed' and new.reported_by is not null then
      insert into notifications(user_id, type, message, link)
        values (new.reported_by, 'ticket_done', 'Ticket #' || new.ticket_no || ' completed', '/tickets/' || new.id);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_ticket_after on public.maintenance_tickets;
create trigger trg_ticket_after after insert or update on public.maintenance_tickets for each row execute function public.ticket_after();

-- Purchase: notify principals
create or replace function public.pr_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or (new.status = 'pending' and old.status is distinct from 'pending') then
    perform notify_roles('principal','approval_required',
      'Approval needed: ' || coalesce(new.item_name,'purchase request') || ' (Rs ' || coalesce(new.estimated_cost::text,'0') || ')', '/approvals');
  end if;
  return new;
end $$;
drop trigger if exists trg_pr_notify on public.purchase_requests;
create trigger trg_pr_notify after insert or update of status on public.purchase_requests for each row execute function public.pr_notify();

-- Approval decision: notify requester + admins
create or replace function public.approval_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record; msg text;
begin
  select requested_by, request_no into r from purchase_requests where id = new.request_id;
  msg := 'Request #' || r.request_no || ' ' || replace(new.decision::text, '_', ' ');
  insert into notifications(user_id, type, message, link) values (r.requested_by, 'purchase_' || new.decision::text, msg, '/purchase');
  perform notify_roles('system_admin', 'purchase_' || new.decision::text, msg, '/purchase');
  return new;
end $$;
drop trigger if exists trg_approval_notify on public.approval_actions;
create trigger trg_approval_notify after insert on public.approval_actions for each row execute function public.approval_notify();

-- Activity log readable by anyone who can see the ticket
drop policy if exists mlogs_read on public.maintenance_logs;
create policy mlogs_read on public.maintenance_logs for select to authenticated
  using (ticket_id in (select id from public.maintenance_tickets));
