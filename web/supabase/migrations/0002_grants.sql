-- Newer Supabase projects can be set not to expose new tables to the Data API automatically.
-- The server talks to the database as service_role, so grant it access explicitly.
-- anon and authenticated get nothing (and RLS with no policies blocks them anyway).
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.users, public.attempts to service_role;
