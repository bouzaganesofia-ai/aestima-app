-- Aestima: first schema (businesses, members, content plan)
-- Run in Supabase SQL editor or with `supabase db push`.

create type business_type as enum ('beauty', 'barber', 'studio');
create type plan_tier as enum ('starter', 'essentiel', 'full', 'founding');
create type content_kind as enum ('reel', 'post', 'story');
create type content_status as enum ('draft', 'pending', 'approved', 'changes', 'scheduled', 'published');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  is_admin boolean not null default false,  -- Aestima team (cockpit)
  created_at timestamptz not null default now()
);

create table businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type business_type not null default 'beauty',
  plan plan_tier not null default 'essentiel',
  city text,
  instagram text,
  booking_url text,             -- Planity, Booksy, bsport... link
  avg_ticket_eur numeric(8,2) default 55,
  created_at timestamptz not null default now()
);

create table members (
  business_id uuid references businesses on delete cascade,
  user_id uuid references auth.users on delete cascade,
  role text not null default 'owner',
  primary key (business_id, user_id)
);

create table content_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  publish_on date not null,
  publish_at time not null default '18:00',
  kind content_kind not null default 'post',
  title text not null,
  caption text,
  media_url text,
  status content_status not null default 'pending',
  owner_feedback text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index on content_items (business_id, publish_on);

-- New auth users get a profile row
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Helpers for row level security
create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;
create function is_member(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where business_id = bid and user_id = auth.uid())
$$;

alter table profiles enable row level security;
alter table businesses enable row level security;
alter table members enable row level security;
alter table content_items enable row level security;

create policy "own profile" on profiles for select using (id = auth.uid() or is_admin());
create policy "admin all businesses" on businesses for all using (is_admin()) with check (is_admin());
create policy "member reads business" on businesses for select using (is_member(id));
create policy "admin all members" on members for all using (is_admin()) with check (is_admin());
create policy "member reads own membership" on members for select using (user_id = auth.uid());
create policy "admin all content" on content_items for all using (is_admin()) with check (is_admin());
create policy "member reads content" on content_items for select using (is_member(business_id));

-- Owners may only approve or ask for changes, through this function
create function decide_content(item uuid, decision content_status, feedback text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if decision not in ('approved', 'changes') then
    raise exception 'invalid decision';
  end if;
  update content_items
     set status = decision, owner_feedback = feedback, decided_at = now()
   where id = item and status in ('pending', 'changes', 'approved')
     and (is_member(business_id) or is_admin());
  if not found then raise exception 'not allowed'; end if;
end $$;
