-- One account per salon: its own email, its own password, its own private space.
-- Aestima creates an invitation, the salon chooses its password (Edge Function accept-invite).
-- The private links without a password stop working.

create table invites (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  email text not null,
  token_hash text not null unique,    -- the token itself is only shown once, to Aestima
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz
);
create index on invites (business_id);
alter table invites enable row level security;
create policy "admin reads invites" on invites for select using (is_admin());
create policy "admin deletes invites" on invites for delete using (is_admin());
revoke all on invites from anon, authenticated;
grant select, delete on invites to authenticated;
grant all on invites to service_role;

create function invite_hash(p_token text) returns text language sql immutable set search_path = public as $$
  select encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
$$;

-- Also used when a salon forgets its password: the link lets it choose a new one.
create function create_invite(p_business uuid, p_email text) returns text
language plpgsql security definer set search_path = public as $$
declare
  mail text := lower(btrim(p_email));
  tk text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  uid uuid;
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  if mail is null or length(mail) > 200 or mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid email'; end if;
  select id into uid from auth.users where email = mail;
  if exists (select 1 from profiles where id = uid and is_admin) then raise exception 'team email'; end if;
  if exists (select 1 from members where user_id = uid and business_id <> p_business)
     or exists (select 1 from invites where email = mail and business_id <> p_business and used_at is null and expires_at > now()) then
    raise exception 'other salon';
  end if;
  delete from invites where business_id = p_business and email = mail;
  insert into invites (business_id, email, token_hash) values (p_business, mail, invite_hash(tk));
  return tk;
end $$;

-- What the "choose your password" page shows. Nothing for an unknown, used or expired link.
create function invite_info(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('email', i.email, 'salon', b.name)
  from invites i join businesses b on b.id = i.business_id
  where i.token_hash = invite_hash(p_token) and i.used_at is null and i.expires_at > now()
$$;

-- The next three are only for the Edge Function (service role).
-- Taking the invitation is atomic, so a link can never be used twice.
create function claim_invite(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare inv invites; uid uuid;
begin
  update invites set used_at = now()
   where token_hash = invite_hash(p_token) and used_at is null and expires_at > now()
   returning * into inv;
  if inv.id is null then return null; end if;
  select id into uid from auth.users where email = inv.email;
  if exists (select 1 from profiles where id = uid and is_admin)
     or exists (select 1 from members where user_id = uid and business_id <> inv.business_id) then
    raise exception 'not allowed';
  end if;
  return jsonb_build_object('email', inv.email, 'user_id', uid);
end $$;

create function release_invite(p_token text) returns void
language sql security definer set search_path = public as $$
  update invites set used_at = null where token_hash = invite_hash(p_token)
$$;

create function finish_invite(p_token text, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare inv invites;
begin
  select * into inv from invites where token_hash = invite_hash(p_token) and used_at is not null;
  if inv.id is null or not exists (select 1 from auth.users where id = p_user and email = inv.email) then
    raise exception 'not allowed';
  end if;
  insert into members (business_id, user_id) values (inv.business_id, p_user) on conflict do nothing;
  delete from auth.sessions where user_id = p_user; -- a new password signs out every other device
end $$;

-- Who can open a salon's space (Tycoon)
create function client_access(p_business uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when is_admin() then coalesce((
    select jsonb_agg(jsonb_build_object('user_id', u.id, 'email', u.email, 'last_sign_in_at', u.last_sign_in_at) order by u.email)
    from members m join auth.users u on u.id = m.user_id where m.business_id = p_business), '[]') end
$$;

-- When someone loses access, the name of the salon's live channel changes too
create function member_removed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update client_links set token = default where business_id = old.business_id;
  return null;
end $$;
create trigger on_member_removed after delete on members for each row execute function member_removed();

-- ---------------------------------------------------------------------------
-- The salon's space. Owners read and answer only through these functions, which check
-- who is signed in. client_links.token is now only the name of the live channel.
-- ---------------------------------------------------------------------------
drop function space_get(text), space_task(text, uuid, text), space_request(text, text),
  space_content(text, uuid, content_status, text), link_business(text), decide_content(uuid, content_status, text);
drop policy "member reads tasks" on tasks;
drop policy "member reads own link" on client_links;
drop policy "member reads content" on content_items;
update client_links set token = default, last_opened_at = null; -- the links already sent name nothing any more

create function my_business() returns uuid
language sql stable security definer set search_path = public as $$
  select business_id from members where user_id = auth.uid() order by business_id limit 1
$$;

-- No argument: the signed-in salon's own space. With one: Aestima's preview of a client's space.
create function space_get(p_business uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare bid uuid := my_business();
begin
  if p_business is not null then
    if not is_admin() then return null; end if;
    bid := p_business;
  elsif bid is not null then
    update client_links set last_opened_at = now()
     where business_id = bid and (last_opened_at is null or last_opened_at < now() - interval '10 minutes');
  end if;
  if not exists (select 1 from businesses where id = bid) then return null; end if;
  return jsonb_build_object(
    'channel', (select token from client_links where business_id = bid),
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
create function space_task(p_task uuid, p_action text) returns void
language plpgsql security definer set search_path = public as $$
declare bid uuid := my_business();
begin
  if bid is null then raise exception 'not allowed'; end if;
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

create function space_request(p_text text) returns void
language plpgsql security definer set search_path = public as $$
declare bid uuid := my_business(); txt text := btrim(p_text);
begin
  if bid is null then raise exception 'not allowed'; end if;
  if txt is null or length(txt) not between 2 and 300 then raise exception 'invalid text'; end if;
  perform 1 from client_links where business_id = bid for update; -- one request at a time, so the limit holds
  if (select count(*) from tasks where business_id = bid and requested_by_client and status <> 'done') >= 10 then
    raise exception 'too many requests';
  end if;
  insert into tasks (business_id, title, requested_by_client) values (bid, txt, true);
end $$;

create function space_content(p_item uuid, p_decision content_status, p_feedback text default null) returns void
language plpgsql security definer set search_path = public as $$
declare bid uuid := my_business();
begin
  if bid is null then raise exception 'not allowed'; end if;
  if p_decision not in ('approved', 'changes') then raise exception 'invalid decision'; end if;
  update content_items
     set status = p_decision, decided_at = now(),
         owner_feedback = case when p_decision = 'changes' then left(btrim(p_feedback), 500) end
   where id = p_item and business_id = bid and status in ('pending', 'changes', 'approved');
  if not found then raise exception 'not allowed'; end if;
end $$;

revoke execute on function invite_hash(text), create_invite(uuid, text), invite_info(text), claim_invite(text),
  release_invite(text), finish_invite(text, uuid), client_access(uuid), member_removed(), my_business(),
  space_get(uuid), space_task(uuid, text), space_request(text), space_content(uuid, content_status, text)
  from public, anon, authenticated;
grant execute on function invite_info(text) to anon, authenticated;
grant execute on function create_invite(uuid, text), client_access(uuid),
  space_get(uuid), space_task(uuid, text), space_request(text), space_content(uuid, content_status, text) to authenticated;
grant execute on function claim_invite(text), release_invite(text), finish_invite(text, uuid) to service_role;
