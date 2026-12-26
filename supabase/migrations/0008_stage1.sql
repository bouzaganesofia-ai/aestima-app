-- Stage 1 of the 34-salon system: real time per task, the salon's form, and its photos.
-- Only adds things. The app works before and after it is applied.

-- ---------------------------------------------------------------------------
-- Real time spent, next to the estimate in `hours`
-- ---------------------------------------------------------------------------
alter table tasks add column spent_min int not null default 0 check (spent_min between 0 and 60000);
alter table tasks add column timer_started_at timestamptz;

-- A finished task never keeps a running timer
create function tasks_stop_timer() returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'done' and new.timer_started_at is not null then
    new.spent_min := least(60000, new.spent_min + greatest(1, round(extract(epoch from now() - new.timer_started_at) / 60)::int));
    new.timer_started_at := null;
  end if;
  return new;
end $$;
create trigger tasks_stop_timer before update on tasks for each row execute function tasks_stop_timer();

-- One timer at a time: starting a task stops the one that was running.
create function task_timer(p_task uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  update tasks
     set spent_min = least(60000, spent_min + greatest(1, round(extract(epoch from now() - timer_started_at) / 60)::int)),
         timer_started_at = null
   where timer_started_at is not null and (id = p_task) = (not p_on);
  if p_on then
    update tasks
       set timer_started_at = coalesce(timer_started_at, now()),
           status = case when status = 'todo' then 'doing' else status end
     where id = p_task and status <> 'done' and owner = 'aestima';
    if not found then raise exception 'not allowed'; end if;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- The form each salon fills in once: services, hours, tone, frequent questions...
-- ---------------------------------------------------------------------------
create table salon_forms (
  business_id uuid primary key references businesses on delete cascade,
  answers jsonb not null default '{}',
  sent_at timestamptz,               -- null = saved but not sent yet
  updated_at timestamptz not null default now()
);
alter table salon_forms enable row level security;
create policy "admin reads forms" on salon_forms for select using (is_admin());
revoke all on salon_forms from anon, authenticated;
grant select on salon_forms to authenticated;
grant all on salon_forms to service_role;

create function space_form(p_answers jsonb, p_send boolean) returns void
language plpgsql security definer set search_path = public as $$
declare bid uuid := my_business(); kept jsonb;
begin
  if bid is null then raise exception 'not allowed'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then raise exception 'invalid form'; end if;
  -- Only the known questions, as text, with a maximum length
  select coalesce(jsonb_object_agg(key, left(btrim(value), 3000)), '{}') into kept
    from jsonb_each_text(p_answers)
   where key in ('services', 'hours', 'booking', 'clients', 'tone', 'faq', 'goal', 'avoid', 'contact') and btrim(value) <> '';
  if p_send and not kept ?& array['services', 'hours', 'faq'] then raise exception 'incomplete form'; end if;
  insert into salon_forms as f (business_id, answers, sent_at) values (bid, kept, case when p_send then now() end)
  on conflict (business_id) do update
     set answers = excluded.answers, sent_at = coalesce(excluded.sent_at, f.sent_at), updated_at = now();
  if p_send then
    update tasks set status = 'done' where business_id = bid and code = 'c_form' and status <> 'done';
  end if;
end $$;

-- Kept apart from space_get, so the app also runs before this file is applied
create function space_form_get(p_business uuid default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('business_id', b.id, 'answers', coalesce(f.answers, '{}'), 'sent', f.sent_at is not null)
    from businesses b left join salon_forms f on f.business_id = b.id
   where b.id = case when p_business is null then my_business() when is_admin() then p_business end
$$;

-- ---------------------------------------------------------------------------
-- Photos the salon sends: private storage, one folder per salon
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('salon-photos', 'salon-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']);

-- At most 300 photos per salon, so one account cannot fill the storage
create function can_add_photo(p_folder text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_folder = my_business()::text
     and (select count(*) from storage.objects where bucket_id = 'salon-photos' and split_part(name, '/', 1) = p_folder) < 300
$$;

create function own_folder(p_folder text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_folder = my_business()::text
$$;

create policy "salon photos: read" on storage.objects for select to authenticated
  using (bucket_id = 'salon-photos' and (public.is_admin() or public.own_folder(split_part(name, '/', 1))));
create policy "salon photos: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'salon-photos' and public.can_add_photo(split_part(name, '/', 1)));
create policy "salon photos: delete" on storage.objects for delete to authenticated
  using (bucket_id = 'salon-photos' and (public.is_admin() or public.own_folder(split_part(name, '/', 1))));

revoke execute on function tasks_stop_timer(), task_timer(uuid, boolean), space_form(jsonb, boolean),
  space_form_get(uuid), can_add_photo(text), own_folder(text) from public, anon, authenticated;
grant execute on function task_timer(uuid, boolean), space_form(jsonb, boolean), space_form_get(uuid),
  can_add_photo(text), own_folder(text) to authenticated;
