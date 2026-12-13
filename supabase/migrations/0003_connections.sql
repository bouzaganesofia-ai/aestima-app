-- Accounts a business connects from the app (Instagram, TikTok, Google, Planity emails)
create type provider as enum ('instagram', 'tiktok', 'google', 'planity');

create table connections (
  business_id uuid not null references businesses on delete cascade,
  provider provider not null,
  account_name text,               -- e.g. @salon_lumiere
  status text not null default 'connected',  -- connected | expired | error
  connected_at timestamptz not null default now(),
  last_sync_at timestamptz,
  primary key (business_id, provider)
);
alter table connections enable row level security;
create policy "admin all connections" on connections for all using (is_admin()) with check (is_admin());
create policy "member reads connections" on connections for select using (is_member(business_id));

-- Secret tokens: no policies at all, so only the server (service role) can read or write them.
create table connection_tokens (
  business_id uuid not null,
  provider provider not null,
  access_token text not null,
  refresh_token text,
  expires_at timestamptz,
  external_id text,                -- account id on the platform
  scopes text,
  updated_at timestamptz not null default now(),
  primary key (business_id, provider),
  foreign key (business_id, provider) references connections on delete cascade
);
alter table connection_tokens enable row level security;

-- Owners can disconnect their own accounts
create function disconnect(bid uuid, p provider) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (is_member(bid) or is_admin()) then raise exception 'not allowed'; end if;
  delete from connections where business_id = bid and provider = p;
end $$;

-- Daily stats pulled from the platforms, used by the report
create table metrics_daily (
  business_id uuid not null references businesses on delete cascade,
  provider provider not null,
  day date not null,
  followers int,
  reach int,
  views int,
  profile_visits int,
  interactions int,
  bookings int,
  cancellations int,
  reviews int,
  rating numeric(3,2),
  primary key (business_id, provider, day)
);
alter table metrics_daily enable row level security;
create policy "admin all metrics" on metrics_daily for all using (is_admin()) with check (is_admin());
create policy "member reads metrics" on metrics_daily for select using (is_member(business_id));
