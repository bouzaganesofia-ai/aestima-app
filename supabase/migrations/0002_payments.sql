-- Payments received from clients (cash or transfer), visible only to the Aestima team
create type payment_method as enum ('cash', 'transfer', 'card');

create table payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  amount_eur numeric(8,2) not null check (amount_eur > 0),
  method payment_method not null default 'cash',
  paid_on date not null default current_date,
  covers_until date,           -- e.g. 3 months paid up front
  invoice_ref text,
  note text,
  created_at timestamptz not null default now()
);
create index on payments (business_id, paid_on desc);

alter table payments enable row level security;
create policy "admin all payments" on payments for all using (is_admin()) with check (is_admin());
