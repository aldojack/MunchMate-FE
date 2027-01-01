begin;

create extension if not exists pgtap with schema extensions;

select no_plan();

create function pg_temp.sign_in(id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(uuid) to anon, authenticated;

-- Ana's household also has Abe, who joined second, then Amy and Art.
-- Ben has his own household.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'test-ana@example.com', now(), '{"full_name": "Ana"}'),
  ('00000000-0000-4000-8000-0000000000a2', 'test-abe@example.com', now(), '{"full_name": "Abe"}'),
  ('00000000-0000-4000-8000-0000000000a3', 'test-amy@example.com', now(), '{"full_name": "Amy"}'),
  ('00000000-0000-4000-8000-0000000000a1', 'test-art@example.com', now(), '{"full_name": "Art"}'),
  ('00000000-0000-4000-8000-00000000000b', 'test-ben@example.com', now(), '{"full_name": "Ben"}'),
  ('00000000-0000-4000-8000-00000000000c', 'test-cat@example.com', now(), '{"full_name": "Cat"}');

insert into public.households (id) values
  ('00000000-0000-4000-9000-00000000000a'), ('00000000-0000-4000-9000-00000000000b');
-- Added out of order, so that joining order is what decides
insert into public.household_members (user_id, household_id, joined_at, is_owner) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-9000-00000000000a', now() - interval '1 day', false),
  ('00000000-0000-4000-8000-0000000000a3', '00000000-0000-4000-9000-00000000000a', now() - interval '2 days', false),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-9000-00000000000a', now() - interval '3 days', false),
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-9000-00000000000a', now() - interval '4 days', true),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-9000-00000000000b', now(), true);

-- Keeps each link, as the person who shared it would
create temp table links (name text primary key, id uuid, token text);
grant select, insert on links to authenticated;

create function pg_temp.invite(name text) returns void language sql as $$
  insert into links
  select name, (i ->> 'id')::uuid, i ->> 'token' from public.create_invitation() i;
$$;
create function pg_temp.token(name text) returns text language sql stable as $$
  select token from links l where l.name = $1;
$$;
grant execute on function pg_temp.invite(text), pg_temp.token(text) to anon, authenticated;

------------------------------------------------ Who can do what

set local role anon;
select throws_ok('select public.leave_household()', '42501', null, 'signed out: cannot leave');
select throws_ok(
  $$ select public.remove_member('00000000-0000-4000-8000-00000000000b') $$,
  '42501', null, 'signed out: cannot remove anyone'
);

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000c');
select is(public.leave_household(true), 'left', 'leaving without a household does nothing');
select throws_ok(
  $$ select public.remove_member('00000000-0000-4000-8000-0000000000a2') $$,
  'MM004', null, 'someone without a household cannot remove anyone'
);

select pg_temp.sign_in('00000000-0000-4000-8000-0000000000a2');
select throws_ok(
  $$ select public.remove_member('00000000-0000-4000-8000-0000000000a3') $$,
  'MM004', null, 'a member who is not the owner cannot remove another member'
);
select throws_ok(
  $$ select public.remove_member('00000000-0000-4000-8000-00000000000a') $$,
  'MM004', null, 'a member cannot remove the owner'
);
select throws_ok(
  'delete from public.household_members',
  '42501', null, 'nobody can delete memberships directly'
);
select throws_ok(
  'update public.household_members set is_owner = true',
  '42501', null, 'nobody can make themselves the owner'
);

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000b');
select ok(
  not public.remove_member('00000000-0000-4000-8000-0000000000a2'),
  'an owner cannot remove someone from another household'
);
select ok(
  not public.remove_member('00000000-0000-4000-8000-00000000000b'),
  'an owner cannot remove themselves'
);
select is((select count(*) from public.household_members), 1::bigint, 'the owner is still a member');

------------------------------------------------ Removing a member

select pg_temp.sign_in('00000000-0000-4000-8000-0000000000a1');
select pg_temp.invite(name) from unnest(array['by art', 'by art, accepted']) name;
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000a');
select pg_temp.invite(name) from unnest(array['by ana', 'by ana, for art']) name;

-- Art kept a second link, opened before joining. Cat joins with the other one.
reset role;
update public.invitations set status = 'opened', invited_user_id = '00000000-0000-4000-8000-0000000000a1'
where id = (select id from links where name = 'by ana, for art');
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000c');
select is(public.accept_invitation(pg_temp.token('by art, accepted'), 'Cat'), 'accepted', 'Cat joins');

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000a');
select ok(public.remove_member('00000000-0000-4000-8000-0000000000a1'), 'the owner can remove a member');
select ok(not public.remove_member('00000000-0000-4000-8000-0000000000a1'), 'removing them again changes nothing');
select set_eq(
  'select display_name from public.profiles',
  array['Ana', 'Abe', 'Amy', 'Cat'],
  'only that person is gone'
);
select results_eq(
  $$ select name, status, sender_name from public.list_invitations() join links using (id) order by name $$,
  $$ values ('by ana', 'awaiting', 'Ana'),
            ('by ana, for art', 'cancelled', 'Ana'),
            ('by art', 'cancelled', 'Art'),
            ('by art, accepted', 'accepted', 'Art') $$,
  'what they added stays, but links they could come back with are cancelled'
);

select pg_temp.sign_in('00000000-0000-4000-8000-0000000000a1');
select is_empty('select * from public.households', 'someone removed cannot see the household');
select is_empty('select * from public.household_members', 'someone removed cannot see its members');
select is_empty('select * from public.list_invitations()', 'someone removed cannot see its invites');
select results_eq('select display_name from public.profiles', $$ values ('Art') $$, 'someone removed only sees themselves');
select throws_ok('select public.create_invitation()', 'MM003', null, 'someone removed cannot invite');
select is(
  public.accept_invitation(pg_temp.token(name), 'Art'), 'cancelled', 'someone removed cannot come back with the link ' || name
) from unnest(array['by art', 'by ana, for art']) name;
select is(public.accept_invitation(pg_temp.token('by ana'), 'Art'), 'accepted', 'someone removed can be invited again');

-- An accepted invite is used up, even for the person who accepted it
select is(public.leave_household(), 'left', 'Art leaves after accepting');
select is(public.open_invitation(pg_temp.token('by ana')) ->> 'status', 'used', 'someone who left cannot open the invite they accepted');
select is(public.accept_invitation(pg_temp.token('by ana'), 'Art'), 'used', 'someone who left cannot accept the same invite again');
select is_empty('select * from public.households', 'trying again does not give access');
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000a');
select pg_temp.invite('for art again');
select pg_temp.sign_in('00000000-0000-4000-8000-0000000000a1');
select is(public.accept_invitation(pg_temp.token('for art again'), 'Art'), 'accepted', 'someone who left can come back with a new invite');

------------------------------------------------ Leaving

select pg_temp.sign_in('00000000-0000-4000-8000-0000000000a3');
select is(public.leave_household(), 'left', 'any member can leave');
select is_empty('select * from public.households', 'someone who left cannot see the household');

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000a');
select results_eq(
  'select user_id from public.household_members where is_owner',
  $$ values ('00000000-0000-4000-8000-00000000000a'::uuid) $$,
  'the owner stays the same when someone else goes'
);
select is(public.leave_household(true), 'left', 'the owner can leave, and agreeing to delete does nothing while others remain');

select pg_temp.sign_in('00000000-0000-4000-8000-0000000000a2');
select results_eq(
  'select user_id from public.household_members where is_owner',
  $$ values ('00000000-0000-4000-8000-0000000000a2'::uuid) $$,
  'the member who joined earliest becomes the owner'
);
select ok(public.remove_member('00000000-0000-4000-8000-00000000000c'), 'the new owner can remove a member');
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000c');
select is(public.accept_invitation(pg_temp.token('by art, accepted'), 'Cat'), 'used', 'someone removed cannot accept the same invite again');

-- Art is the only other member now, and their account is deleted
reset role;
update public.household_members set is_owner = false where user_id = '00000000-0000-4000-8000-0000000000a2';
update public.household_members set is_owner = true where user_id = '00000000-0000-4000-8000-0000000000a1';
delete from auth.users where id = '00000000-0000-4000-8000-0000000000a1';
select pg_temp.sign_in('00000000-0000-4000-8000-0000000000a2');
select results_eq(
  'select user_id, is_owner from public.household_members',
  $$ values ('00000000-0000-4000-8000-0000000000a2'::uuid, true) $$,
  'deleting the owner''s account passes ownership on too'
);

------------------------------------------------ The last member

select pg_temp.invite('by abe');
select is(public.leave_household(), 'last-member', 'the last member is stopped first');
select is(public.leave_household(null), 'last-member', 'the last member has to agree clearly');
select is((select count(*) from public.households), 1::bigint, 'the household is still there');
select is(public.leave_household(true), 'left', 'the last member can leave once they agree');

reset role;
select is_empty(
  $$ select 1 from public.households where id = '00000000-0000-4000-9000-00000000000a' $$,
  'the household is deleted'
);
select is_empty(
  $$ select 1 from public.invitations where household_id = '00000000-0000-4000-9000-00000000000a' $$,
  'its data is deleted'
);
select is(
  (select count(*) from public.household_members where household_id = '00000000-0000-4000-9000-00000000000b'),
  1::bigint, 'another household is not affected'
);

-- Guards every table, including ones added by later migrations
select is_empty(
  $$ select conrelid::regclass from pg_constraint
     where contype = 'f' and confrelid = 'public.households'::regclass and confdeltype <> 'c' $$,
  'everything that belongs to a household is deleted with it'
);

select pg_temp.sign_in('00000000-0000-4000-8000-0000000000a2');
select is(
  public.open_invitation((select token from links where name = 'by abe')) ->> 'status',
  'not-found', 'its invites stop working'
);

reset role;
select * from finish();

rollback;
