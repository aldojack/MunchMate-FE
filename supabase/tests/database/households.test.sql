begin;

create extension if not exists pgtap with schema extensions;

select plan(37);

-- Accounts are added the way Supabase Auth does it, so the trigger runs.
create function pg_temp.add_account(
  id uuid, email text, confirmed boolean default true, metadata jsonb default '{}'
) returns void language sql as $$
  insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
  values (id, email, case when confirmed then now() end, metadata);
$$;

create function pg_temp.sign_in(id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(uuid) to anon, authenticated;

select pg_temp.add_account('00000000-0000-4000-8000-00000000000a', 'test-ana@example.com', metadata => '{"full_name": " Ana "}');
select pg_temp.add_account('00000000-0000-4000-8000-00000000000b', 'test-ben@example.com');
select pg_temp.add_account('00000000-0000-4000-8000-00000000000c', 'test-cat@example.com');
select pg_temp.add_account('00000000-0000-4000-8000-00000000000d', 'test-dan@example.com', confirmed => false);
select pg_temp.add_account('00000000-0000-4000-8000-00000000000e', 'test-eve@example.com', metadata => jsonb_build_object('full_name', repeat('x', 80)));

-- Cat is the only confirmed account left off the list
insert into public.approved_creators (email) values
  ('test-ana@example.com'), ('test-ben@example.com'), ('test-dan@example.com');

------------------------------------------------ Profiles and approved addresses

select results_eq(
  $$ select display_name, email from public.profiles where id = '00000000-0000-4000-8000-00000000000a' $$,
  $$ values ('Ana', 'test-ana@example.com') $$,
  'signing up saves a profile with the name from Google'
);
select results_eq(
  $$ select display_name from public.profiles where id = '00000000-0000-4000-8000-00000000000b' $$,
  $$ values (null::text) $$,
  'an account without a name still gets a profile'
);
select results_eq(
  $$ select char_length(display_name) from public.profiles where id = '00000000-0000-4000-8000-00000000000e' $$,
  $$ values (50) $$,
  'a very long name does not stop someone signing up'
);
select is_empty(
  $$ select id from auth.users except select id from public.profiles $$,
  'every account has a profile'
);
select is_empty(
  $$ select 1 from public.household_members where user_id::text like '00000000-0000-4000-8000-%' $$,
  'signing up does not create a household'
);

update auth.users set email = 'test-eve2@example.com' where id = '00000000-0000-4000-8000-00000000000e';
select results_eq(
  $$ select email from public.profiles where id = '00000000-0000-4000-8000-00000000000e' $$,
  $$ values ('test-eve2@example.com') $$,
  'changing address updates the profile'
);
select throws_ok(
  $$ insert into public.approved_creators (email) values ('Mixed@Example.com') $$,
  '23514', null, 'an approved address must be lower case, or it would never match'
);
select throws_ok(
  $$ insert into public.approved_creators (email) values ('space@example.com ') $$,
  '23514', null, 'an approved address cannot contain a space'
);

------------------------------------------------ Signed out

set local role anon;
select throws_ok('select * from public.profiles', '42501', null, 'signed out: cannot read profiles');
select throws_ok('select * from public.households', '42501', null, 'signed out: cannot read households');
select throws_ok('select * from public.approved_creators', '42501', null, 'signed out: cannot read approved addresses');
select throws_ok($$ select public.create_household('X') $$, '42501', null, 'signed out: cannot create a household');

------------------------------------------------ Creating

-- Ben
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000b');
select ok(public.can_create_household(), 'an approved address may create a household');
select throws_ok($$ select public.create_household('  ') $$, '22023', null, 'a name is required');
select throws_ok($$ select public.create_household(repeat('x', 51)) $$, '23514', null, 'a name has a maximum length');
select lives_ok($$ select public.create_household(' Ben ') $$, 'an approved address can create a household');
select throws_ok($$ select public.create_household('Ben again') $$, 'MM002', null, 'nobody can create a second household');
select results_eq(
  'select display_name from public.profiles',
  $$ values ('Ben') $$,
  'the name is saved without spaces, and not changed by a refused request'
);
select is((select count(*) from public.households), 1::bigint, 'a refused request leaves no extra household');

-- Ana, in another household
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.create_household('Ana') $$, 'a second approved address can create its own household');

-- Cat, not approved
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000c');
select ok(not public.can_create_household(), 'any other address may not create a household');
select throws_ok($$ select public.create_household('Cat') $$, 'MM001', null, 'the database refuses an address that is not approved');
select throws_ok('select * from public.approved_creators', '42501', null, 'the approved addresses cannot be read');
select throws_ok(
  $$ insert into public.approved_creators (email) values ('test-cat@example.com') $$,
  '42501', null, 'nobody can approve themselves'
);
select is_empty('select * from public.households', 'an account without a household sees no households');
select is_empty('select * from public.household_members', 'an account without a household sees no members');

-- Dan, approved but not confirmed
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000d');
select throws_ok($$ select public.create_household('Dan') $$, 'MM001', null, 'an approved address must be confirmed first');

------------------------------------------------ Another household

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000a');
select results_eq(
  'select user_id from public.household_members',
  $$ values ('00000000-0000-4000-8000-00000000000a'::uuid) $$,
  'members of another household are hidden'
);
select is((select count(*) from public.households), 1::bigint, 'another household is hidden');
select results_eq(
  'select email from public.profiles',
  $$ values ('test-ana@example.com') $$,
  'names and addresses in another household are hidden'
);
select throws_ok(
  $$ update public.household_members set joined_at = now() $$,
  '42501', null, 'memberships cannot be changed directly'
);
select throws_ok(
  $$ insert into public.household_members (user_id, household_id)
     values ('00000000-0000-4000-8000-00000000000a', gen_random_uuid()) $$,
  '42501', null, 'nobody can add themselves to a household directly'
);
select throws_ok($$ delete from public.households $$, '42501', null, 'households cannot be deleted directly');
select throws_ok($$ update public.profiles set display_name = 'X' $$, '42501', null, 'profiles cannot be changed directly');

------------------------------------------------ Sharing a household

reset role;
select is_empty(
  $$ select 1 from public.household_members m join public.households h on h.id = m.household_id
     where m.user_id::text like '00000000-0000-4000-8000-%' and m.joined_at <> h.created_at $$,
  'the creator joins at the moment the household is created, which is how the app recognises the owner'
);
select throws_ok(
  $$ insert into public.household_members (user_id, household_id)
     select '00000000-0000-4000-8000-00000000000a', household_id from public.household_members
     where user_id = '00000000-0000-4000-8000-00000000000b' $$,
  '23505', null, 'an account cannot join a second household'
);
insert into public.household_members (user_id, household_id)
select '00000000-0000-4000-8000-00000000000c', household_id from public.household_members
where user_id = '00000000-0000-4000-8000-00000000000b';

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000c');
select set_eq(
  'select email from public.profiles',
  array['test-ben@example.com', 'test-cat@example.com'],
  'members of the same household see each other'
);

reset role;
select * from finish();

rollback;
