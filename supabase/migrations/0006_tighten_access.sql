-- Hosted Supabase grants broad default access. Row level security already blocks the rows;
-- this also removes the access nobody needs.
revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
revoke all on connection_tokens from authenticated;
revoke insert, update, delete on profiles from authenticated;

-- Trigger functions are never called directly
revoke execute on function handle_new_user(), create_client_link(), notify_client(), tasks_before_write()
  from public, anon, authenticated;

-- Only for signed-in people. Signed-out clients use the space_* functions.
revoke execute on function is_admin(), is_member(uuid), decide_content(uuid, content_status, text), disconnect(uuid, provider)
  from public, anon;
grant execute on function is_admin(), is_member(uuid), decide_content(uuid, content_status, text), disconnect(uuid, provider)
  to authenticated, service_role;

alter function paris_today() set search_path = public;
