-- Closes Supabase's automatic web API (the anon and authenticated roles) to every table. Nothing
-- of ours uses it: the site logs in as postgres, which owns the tables, so row level security
-- does not apply to it and no policies are needed. The backup's login has bypassrls.
-- Run it in Supabase's SQL editor, after the other migrations. Safe to run more than once.
do $$
declare
  t record;
begin
  -- Give up rather than hold up the live site while waiting for a busy table; then run it again.
  perform set_config('lock_timeout', '5s', true);
  for t in select tablename from pg_tables where schemaname = 'public' order by tablename loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
  -- A plain Postgres (Docker, CI) does not have Supabase's roles.
  if exists (select from pg_roles where rolname = 'anon')
    and exists (select from pg_roles where rolname = 'authenticated') then
    revoke all on all tables in schema public from anon, authenticated;
    revoke all on all sequences in schema public from anon, authenticated;
    -- Tables added later start closed too.
    alter default privileges in schema public revoke all on tables from anon, authenticated;
    alter default privileges in schema public revoke all on sequences from anon, authenticated;
  end if;
end
$$;
