-- ReUseHub Phase 5 — Migration 0005: Automatic Owner Notification on New Request
-- Creates a notification atomically inside the same transaction as request INSERT.
-- Clients still have ZERO direct INSERT permission on public.notifications.

create or replace function public.notify_owner_on_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid;
  v_item_title text;
  v_requester_name text;
begin
  select i.owner_id, i.title
    into v_owner_id, v_item_title
  from public.items i
  where i.id = new.item_id;

  if v_owner_id is null or v_owner_id = new.requester_id then
    return new;
  end if;

  select p.full_name
    into v_requester_name
  from public.profiles p
  where p.id = new.requester_id;

  insert into public.notifications (user_id, type, payload)
  values (
    v_owner_id,
    'request_received',
    jsonb_build_object(
      'item_id', new.item_id,
      'item_title', coalesce(v_item_title, 'your item'),
      'request_id', new.id,
      'requester_name', coalesce(v_requester_name, 'A campus member')
    )
  );

  return new;
end;
$$;

drop trigger if exists trg_notify_owner_on_request on public.requests;

create trigger trg_notify_owner_on_request
  after insert on public.requests
  for each row
  execute function public.notify_owner_on_request();

revoke execute on function public.notify_owner_on_request() from public, anon, authenticated;
