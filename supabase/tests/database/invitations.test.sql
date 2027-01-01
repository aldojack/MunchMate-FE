begin;

create extension if not exists pgtap with schema extensions;

select no_plan();

create function pg_temp.sign_in(id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(uuid) to anon, authenticated;

-- Ana and Abe share a household, Ben has his own, and the rest have none.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'test-ana@example.com', now(), '{"full_name": "Ana"}'),
  ('00000000-0000-4000-8000-0000000000aa', 'test-abe@example.com', now(), '{"full_name": "Abe"}'),
  ('00000000-0000-4000-8000-00000000000b', 'test-ben@example.com', now(), '{"full_name": "Ben"}'),
  ('00000000-0000-4000-8000-00000000000c', 'test-cat@example.com', now(), '{"full_name": "Cat"}'),
  ('00000000-0000-4000-8000-00000000000d', 'test-dan@example.com', now(), '{}');

insert into public.households (id) values
  ('00000000-0000-4000-9000-00000000000a'), ('00000000-0000-4000-9000-00000000000b');
insert into public.household_members (user_id, household_id) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-9000-00000000000a'),
  ('00000000-0000-4000-8000-0000000000aa', '00000000-0000-4000-9000-00000000000a'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-9000-00000000000b');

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
create function pg_temp.status(name text) returns text language sql stable as $$
  select status from public.list_invitations() join links l using (id) where l.name = $1;
$$;
grant execute on function pg_temp.invite(text), pg_temp.token(text), pg_temp.status(text)
  to anon, authenticated;

------------------------------------------------ Who can invite

set local role anon;
select throws_ok('select public.create_invitation()', '42501', null, 'signed out: cannot invite');
select throws_ok('select * from public.list_invitations()', '42501', null, 'signed out: cannot list invites');
select throws_ok($$ select public.open_invitation('x') $$, '42501', null, 'signed out: cannot open an invite');
select throws_ok($$ select public.accept_invitation('x', 'X') $$, '42501', null, 'signed out: cannot accept an invite');
select throws_ok('select * from public.invitations', '42501', null, 'signed out: cannot read the table');

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000c');
select throws_ok('select public.create_invitation()', 'MM003', null, 'someone without a household cannot invite');

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000a');
select pg_temp.invite(name) from unnest(array[
  'main', 'declined', 'cancelled', 'cancelled after opening', 'expired', 'expired after opening', 'for ben', 'for dan'
]) name;

select is(length(pg_temp.token('main')), 64, 'a link contains a long token');
select is((select count(distinct token) from links), 8::bigint, 'every link is different');
select results_eq(
  $$ select distinct expires_at - created_at from public.list_invitations() $$,
  $$ values (interval '7 days') $$,
  'an invite lasts seven days'
);
select is(pg_temp.status('main'), 'awaiting', 'a new invite is awaiting');
select throws_ok('select * from public.invitations', '42501', null, 'a member cannot read the table, which has the hashes');
select throws_ok(
  $$ update public.invitations set expires_at = 'infinity' $$,
  '42501', null, 'a member cannot change an invite directly'
);

reset role;
select is_empty(
  $$ select 1 from public.invitations i join links l using (id)
     where encode(i.token_hash, 'hex') = l.token or encode(i.token_hash, 'escape') = l.token $$,
  'the link itself is not stored'
);

------------------------------------------------ The household's own members

select pg_temp.sign_in('00000000-0000-4000-8000-0000000000aa');
select is(public.open_invitation(pg_temp.token('main')) ->> 'status', 'member', 'a member opening their own link is recognised');
select is(public.accept_invitation(pg_temp.token('main'), 'Z'), 'member', 'a member cannot accept it');
select is(public.decline_invitation(pg_temp.token('main')), 'member', 'a member cannot decline it');
select is(pg_temp.status('main'), 'awaiting', 'a member opening their own link does not use it up');

------------------------------------------------ Opening, leaving, and accepting

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000c');
select is(public.open_invitation('nonsense') ->> 'status', 'not-found', 'an unknown link is refused');
select is(public.open_invitation(null) ->> 'status', 'not-found', 'a missing link is refused');
select is(
  public.open_invitation(pg_temp.token('main')) - 'expires_at',
  '{"status": "open", "invited_by": "Ana", "display_name": "Cat", "in_other_household": false}'::jsonb,
  'opening a link shows who sent it and suggests a name'
);
select is_empty('select * from public.households', 'opening a link does not give access');
select is_empty('select * from public.list_invitations()', 'opening a link does not show the household''s invites');

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000a');
select results_eq(
  $$ select status, invited_name from public.list_invitations() join links using (id) where name = 'main' $$,
  $$ values ('opened', 'Cat') $$,
  'members see who opened an invite'
);
select is_empty(
  $$ select * from public.profiles where email = 'test-cat@example.com' $$,
  'members do not see the rest of that person''s profile'
);

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000d');
select is(public.open_invitation(pg_temp.token('main')) ->> 'status', 'taken', 'another account cannot open a tied invite');
select is(public.accept_invitation(pg_temp.token('main'), 'Dan'), 'taken', 'another account cannot accept it');
select is(public.decline_invitation(pg_temp.token('main')), 'taken', 'another account cannot decline it');

-- Six days later
reset role;
update public.invitations set expires_at = expires_at - interval '6 days' where id = (select id from links where name = 'main');

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000c');
select is(public.open_invitation(pg_temp.token('main')) ->> 'status', 'open', 'someone can come back to an invite later');
select throws_ok(
  $$ select public.accept_invitation(pg_temp.token('main'), '  ') $$,
  '22023', null, 'a name is required to accept'
);
select throws_ok(
  $$ select public.accept_invitation(pg_temp.token('main'), repeat('x', 51)) $$,
  '23514', null, 'the name has a maximum length'
);
select is_empty('select * from public.households', 'a refused name does not join the household');
select is(public.accept_invitation(pg_temp.token('main'), ' Catherine '), 'accepted', 'the invited person can accept');
select set_eq(
  'select display_name from public.profiles',
  array['Ana', 'Abe', 'Catherine'],
  'accepting joins the household and saves the name'
);
select is(pg_temp.status('main'), 'accepted', 'an accepted invite says so');
select results_eq(
  $$ select invited_is_me, sender_name, sender_is_me from public.list_invitations() join links using (id) where name = 'main' $$,
  $$ values (true, 'Ana', false) $$,
  'the person who was invited sees who invited them'
);
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000a');
select results_eq(
  $$ select invited_name, invited_is_me, sender_is_me from public.list_invitations() join links using (id) where name = 'main' $$,
  $$ values ('Catherine', false, true) $$,
  'the person who sent it sees who accepted'
);
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000c');
select is(public.accept_invitation(pg_temp.token('main'), 'Cat'), 'member', 'accepting twice changes nothing');
select lives_ok('select public.create_invitation()', 'a new member can invite too');

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000d');
select is(public.open_invitation(pg_temp.token('main')) ->> 'status', 'used', 'a link works once');
select is(public.accept_invitation(pg_temp.token('main'), 'Dan'), 'used', 'a used link cannot be accepted again');

------------------------------------------------ Declining

select is(public.open_invitation(pg_temp.token('declined')) ->> 'status', 'open', 'Dan opens an invite');
select is(public.decline_invitation(pg_temp.token('declined')), 'declined', 'the invited person can decline');
select is(public.open_invitation(pg_temp.token('declined')) ->> 'status', 'declined', 'a declined link stops working');
select is(public.accept_invitation(pg_temp.token('declined'), 'Dan'), 'declined', 'a declined invite cannot be accepted');

------------------------------------------------ Cancelling and expiry

select public.open_invitation(pg_temp.token('cancelled after opening'));
select public.open_invitation(pg_temp.token('expired after opening'));
select ok(
  not public.cancel_invitation((select id from links where name = 'for dan')),
  'someone without a household cannot cancel an invite'
);

reset role;
update public.invitations set expires_at = now()
where id in (select id from links where name like 'expired%');

select pg_temp.sign_in('00000000-0000-4000-8000-0000000000aa');
select is(pg_temp.status('declined'), 'declined', 'members see that an invite was declined');
select is(pg_temp.status('expired'), 'expired', 'members see that an invite expired');
select is(pg_temp.status('expired after opening'), 'expired', 'an opened invite expires too');
select ok(public.cancel_invitation((select id from links where name = 'cancelled')), 'any member can cancel an invite');
select ok(public.cancel_invitation((select id from links where name = 'cancelled after opening')), 'an opened invite can be cancelled');
select is(pg_temp.status('cancelled'), 'cancelled', 'members see that an invite was cancelled');
select ok(
  not public.cancel_invitation((select id from links where links.name = l)),
  'an invite that is ' || l || ' cannot be cancelled'
) from unnest(array['main', 'declined', 'cancelled', 'expired']) l;
select is(pg_temp.status('main'), 'accepted', 'a refused cancellation changes nothing');

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000d');
select is(public.open_invitation(pg_temp.token(l)) ->> 'status', split_part(l, ' ', 1), 'cannot open: ' || l)
from unnest(array['cancelled', 'cancelled after opening', 'expired', 'expired after opening']) l;
select is(public.accept_invitation(pg_temp.token(l), 'Dan'), split_part(l, ' ', 1), 'cannot accept: ' || l)
from unnest(array['cancelled', 'cancelled after opening', 'expired', 'expired after opening']) l;
select is_empty('select * from public.households', 'none of these joined the household');

------------------------------------------------ Someone in another household

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000b');
select is_empty('select * from public.list_invitations()', 'another household''s invites are hidden');
select ok(
  not public.cancel_invitation((select id from links where name = 'for ben')),
  'another household''s invite cannot be cancelled'
);
select is(
  public.open_invitation(pg_temp.token('for ben')) -> 'in_other_household',
  'true'::jsonb,
  'someone in another household is told so'
);
select is(
  public.accept_invitation(pg_temp.token('for ben'), 'Benjamin'),
  'in-other-household',
  'someone in another household cannot accept'
);
select results_eq(
  'select h.household_id, p.display_name from public.household_members h join public.profiles p on p.id = h.user_id',
  $$ values ('00000000-0000-4000-9000-00000000000b'::uuid, 'Ben') $$,
  'their household and name stay the same'
);

reset role;
delete from public.household_members where user_id = '00000000-0000-4000-8000-00000000000b';
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000b');
select is(public.accept_invitation(pg_temp.token('for ben'), 'Ben'), 'accepted', 'after leaving, they can accept the same invite');

------------------------------------------------ Without opening first, and deleted accounts

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000d');
select public.open_invitation(pg_temp.token('for dan'));
reset role;
delete from auth.users where id = '00000000-0000-4000-8000-00000000000d';
insert into auth.users (id, email, email_confirmed_at)
values ('00000000-0000-4000-8000-00000000000e', 'test-eve@example.com', now());
select pg_temp.sign_in('00000000-0000-4000-8000-00000000000e');
select is(public.open_invitation(pg_temp.token('for dan')) ->> 'status', 'taken', 'deleting the tied account does not free the invite');

------------------------------------------------ Changing a name

select pg_temp.sign_in('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.set_display_name(' Anna ') $$, 'a member can change their name');
select throws_ok($$ select public.set_display_name(' ') $$, '22023', null, 'the new name cannot be empty');
select throws_ok($$ select public.set_display_name(repeat('x', 51)) $$, '23514', null, 'the new name has a maximum length');
select set_eq(
  'select display_name from public.profiles',
  array['Anna', 'Abe', 'Catherine', 'Ben'],
  'only their own name changes'
);

reset role;
set local role anon;
select throws_ok($$ select public.set_display_name('X') $$, '42501', null, 'signed out: cannot change a name');

reset role;
select * from finish();

rollback;
