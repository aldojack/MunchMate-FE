-- Nothing created in the public schema is reachable from the app until a
-- migration grants access to it. Row-level security then decides which rows.
--
-- For example, a table that signed-in people may read needs:
--   alter table public.example enable row level security;
--   grant select on public.example to authenticated;
--   create policy ... on public.example for select to authenticated using (...);

alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated;

-- Postgres lets everyone run a new function unless this is revoked globally;
-- revoking it for one schema has no effect.
alter default privileges for role postgres
  revoke execute on functions from public;
