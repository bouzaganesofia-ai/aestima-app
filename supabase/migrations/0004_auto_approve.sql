-- Content not answered within 48 h after it was sent for approval is approved automatically.
alter table content_items add column if not exists sent_at timestamptz not null default now();

create or replace function auto_approve_overdue() returns int
language sql security definer set search_path = public as $$
  with done as (
    update content_items
       set status = 'approved', decided_at = now()
     where status = 'pending' and sent_at < now() - interval '48 hours'
    returning 1
  )
  select count(*)::int from done
$$;
revoke execute on function auto_approve_overdue() from public, anon, authenticated;

-- Run every hour (Supabase: Database > Extensions > enable pg_cron first)
-- select cron.schedule('auto-approve', '0 * * * *', 'select auto_approve_overdue()');
