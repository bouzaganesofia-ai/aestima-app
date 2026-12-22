-- Tycoon tasks, delays, and the private follow-up link of each client.

create type task_status as enum ('todo', 'doing', 'waiting', 'review', 'done');
create type task_owner as enum ('aestima', 'client');        -- who has to do it
create type delay_reason as enum ('photos', 'access', 'time');

create function paris_today() returns date language sql stable as $$
  select (now() at time zone 'Europe/Paris')::date
$$;

create table tasks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references businesses on delete cascade,  -- null = Aestima's own task, never shown to a client
  code text,                          -- task from the catalogue (src/lib/catalog.ts)
  title text,                         -- free title, wins over the catalogue name
  client_note text,                   -- short note the client can read
  owner task_owner not null default 'aestima',
  status task_status not null default 'todo',
  due_on date,                        -- null = client request without a date yet
  original_due_on date,               -- first date, kept when the task is moved later
  delay_reason delay_reason,
  hours numeric(5,2) not null default 1,
  needs_approval boolean not null default false,
  visible boolean not null default true,
  requested_by_client boolean not null default false,
  plan_key text,                      -- stops the monthly plan from adding the same task twice
  sent_at timestamptz,
  done_at timestamptz,
  approved_by_client boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (code is not null or title is not null),
  unique (business_id, plan_key)
);
create index on tasks (status, due_on);

-- Dates follow the status, and a task moved later remembers its first date
create function tasks_before_write() returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and new.due_on is distinct from old.due_on then
    if new.original_due_on is null and old.due_on is not null and new.due_on > old.due_on then
      new.original_due_on := old.due_on;
    end if;
    if new.due_on is null or new.due_on <= new.original_due_on then
      new.original_due_on := null;
    end if;
  end if;
  if new.original_due_on is null then
    new.delay_reason := null;
  else
    new.delay_reason := coalesce(new.delay_reason, 'time');
  end if;
  if new.status = 'review' and new.sent_at is null then new.sent_at := now(); end if;
  if new.status = 'done' then
    new.done_at := coalesce(new.done_at, now());
  else
    new.done_at := null;
    new.approved_by_client := false;
    if new.status <> 'review' then new.sent_at := null; end if;
  end if;
  return new;
end $$;
create trigger tasks_before_write before insert or update on tasks
  for each row execute function tasks_before_write();

alter table tasks enable row level security;
create policy "admin all tasks" on tasks for all using (is_admin()) with check (is_admin());
create policy "member reads tasks" on tasks for select using (visible and is_member(business_id));

-- One private link per client: /s/<token>. A new token closes the old link.
create table client_links (
  business_id uuid primary key references businesses on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  active boolean not null default true,
  last_opened_at timestamptz,
  created_at timestamptz not null default now()
);
alter table client_links enable row level security;
create policy "admin all links" on client_links for all using (is_admin()) with check (is_admin());
create policy "member reads own link" on client_links for select using (is_member(business_id));

create function create_client_link() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into client_links (business_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_business_created after insert on businesses
  for each row execute function create_client_link();
insert into client_links (business_id) select id from businesses on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Live updates
-- Tycoon listens to the tables (row level security applies).
-- A client page listens to a channel named after its secret token. The message is
-- empty: it only says "something changed", and the page then reloads its data.
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table tasks, content_items;

create function ping_client(bid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare tk text;
begin
  select token into tk from client_links where business_id = bid and active;
  if tk is not null then
    perform realtime.send('{}'::jsonb, 'changed', 'space:' || tk, false);
  end if;
exception when others then
  null; -- a live-update problem must never block saving the task itself
end $$;
revoke execute on function ping_client(uuid) from public, anon, authenticated;

create function notify_client() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op <> 'INSERT' and old.business_id is not null then
    perform ping_client(old.business_id);
  end if;
  if tg_op <> 'DELETE' and new.business_id is not null
     and (tg_op = 'INSERT' or new.business_id is distinct from old.business_id) then
    perform ping_client(new.business_id);
  end if;
  return null;
end $$;
create trigger tasks_notify after insert or update or delete on tasks
  for each row execute function notify_client();
create trigger content_notify after insert or update or delete on content_items
  for each row execute function notify_client();

-- ---------------------------------------------------------------------------
-- What a private link can do. These functions are the only door for signed-out
-- visitors: they check the token and never return internal data (hours, payments).
-- ---------------------------------------------------------------------------
create function link_business(p_token text) returns uuid
language sql stable security definer set search_path = public as $$
  select business_id from client_links where token = p_token and active
$$;
revoke execute on function link_business(text) from public, anon, authenticated;

create function space_get(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare bid uuid := link_business(p_token);
begin
  if bid is null then return null; end if;
  update client_links set last_opened_at = now()
   where business_id = bid and (last_opened_at is null or last_opened_at < now() - interval '10 minutes');
  return jsonb_build_object(
    'business', (select jsonb_build_object('name', name, 'type', type) from businesses where id = bid),
    'tasks', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'code', code, 'title', title, 'client_note', client_note, 'owner', owner, 'status', status,
        'due_on', due_on, 'original_due_on', original_due_on, 'delay_reason', delay_reason,
        'requested_by_client', requested_by_client, 'approved_by_client', approved_by_client,
        'done_on', (done_at at time zone 'Europe/Paris')::date) order by due_on nulls last, created_at)
      from tasks where business_id = bid and visible), '[]'),
    'content', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'publish_on', publish_on, 'publish_at', publish_at, 'kind', kind, 'title', title,
        'caption', caption, 'media_url', media_url, 'status', status, 'owner_feedback', owner_feedback)
        order by publish_on, publish_at)
      from content_items where business_id = bid and status <> 'draft'
        and publish_on between paris_today() - 7 and paris_today() + 45), '[]'));
end $$;

-- approve: work sent for approval. check / uncheck: the client's own small actions.
create function space_task(p_token text, p_task uuid, p_action text) returns void
language plpgsql security definer set search_path = public as $$
declare bid uuid := link_business(p_token);
begin
  if bid is null then raise exception 'link closed'; end if;
  if p_action = 'approve' then
    update tasks set status = 'done', approved_by_client = true
     where id = p_task and business_id = bid and visible and owner = 'aestima' and status = 'review';
  elsif p_action = 'check' then
    update tasks set status = 'done'
     where id = p_task and business_id = bid and visible and owner = 'client' and status <> 'done';
  elsif p_action = 'uncheck' then
    update tasks set status = 'todo'
     where id = p_task and business_id = bid and visible and owner = 'client' and status = 'done';
  else
    raise exception 'invalid action';
  end if;
  if not found then raise exception 'not allowed'; end if;
end $$;

create function space_request(p_token text, p_text text) returns void
language plpgsql security definer set search_path = public as $$
declare bid uuid := link_business(p_token); txt text := btrim(p_text);
begin
  if bid is null then raise exception 'link closed'; end if;
  if txt is null or length(txt) not between 2 and 300 then raise exception 'invalid text'; end if;
  perform 1 from client_links where business_id = bid for update; -- one request at a time, so the limit holds
  if (select count(*) from tasks where business_id = bid and requested_by_client and status <> 'done') >= 10 then
    raise exception 'too many requests';
  end if;
  insert into tasks (business_id, title, requested_by_client) values (bid, txt, true);
end $$;

create function space_content(p_token text, p_item uuid, p_decision content_status, p_feedback text default null) returns void
language plpgsql security definer set search_path = public as $$
declare bid uuid := link_business(p_token);
begin
  if bid is null then raise exception 'link closed'; end if;
  if p_decision not in ('approved', 'changes') then raise exception 'invalid decision'; end if;
  update content_items
     set status = p_decision, decided_at = now(),
         owner_feedback = case when p_decision = 'changes' then left(btrim(p_feedback), 500) end
   where id = p_item and business_id = bid and status in ('pending', 'changes', 'approved');
  if not found then raise exception 'not allowed'; end if;
end $$;

revoke execute on function space_get(text), space_task(text, uuid, text), space_request(text, text),
  space_content(text, uuid, content_status, text) from public;
grant execute on function space_get(text), space_task(text, uuid, text), space_request(text, text),
  space_content(text, uuid, content_status, text) to anon, authenticated;

-- Explicit table access, so the app does not depend on the project's default settings.
-- Row level security above still decides which rows each person sees.
grant select on profiles to authenticated;
grant select, insert, update, delete on businesses, members, content_items, payments, connections,
  metrics_daily, tasks, client_links to authenticated;
grant all on profiles, businesses, members, content_items, payments, connections, connection_tokens,
  metrics_daily, tasks, client_links to service_role;
