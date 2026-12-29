-- Everything here is rolled back, so the sample objects are never kept.
begin;

create extension if not exists pgtap with schema extensions;

select plan(5);

create table public.sample_table (id bigint generated always as identity primary key);

create function public.sample_function() returns integer
  language sql as 'select 1';

set local role anon;

select throws_ok(
  'select * from public.sample_table',
  '42501',
  null,
  'a signed-out visitor cannot read a new table'
);

select throws_ok(
  'select public.sample_function()',
  '42501',
  null,
  'a signed-out visitor cannot run a new function'
);

set local role authenticated;

select throws_ok(
  'select * from public.sample_table',
  '42501',
  null,
  'a signed-in account cannot read a new table'
);

select throws_ok(
  'insert into public.sample_table default values',
  '42501',
  null,
  'a signed-in account cannot add to a new table'
);

select throws_ok(
  'select public.sample_function()',
  '42501',
  null,
  'a signed-in account cannot run a new function'
);

reset role;

select * from finish();

rollback;
