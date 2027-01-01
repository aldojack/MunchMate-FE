-- Accounts, households, and who may create one.
-- Covers A2, A3, A4 and H1 in docs/specs/mvp-household-trial.md.

-- Helpers used by policies. This schema is not served by the API.
create schema private;
grant usage on schema private to authenticated;

---------------------------------------------------------------- Tables

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- Empty until the person gives a name; Google accounts start with one
  display_name text check (
    display_name = btrim(display_name) and char_length(display_name) between 1 and 50
  ),
  email text,
  created_at timestamptz not null default now()
);

create table public.approved_creators (
  -- Compared with the address on the account, which is always lower case
  email text primary key
    constraint approved_creators_email_is_lower_case_without_spaces
    check (email = lower(email) and email ~ '^[^\s@]+@[^\s@]+$'),
  created_at timestamptz not null default now()
);

create table public.households (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table public.household_members (
  -- The primary key is what limits an account to one household
  user_id uuid primary key references public.profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  joined_at timestamptz not null default now()
);

create index household_members_household_id_idx
  on public.household_members (household_id);

---------------------------------------------------------------- Profiles

-- Runs inside sign-up, so it must never fail because of an odd name.
create function private.save_profile() returns trigger
  language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, email)
  values (
    new.id,
    nullif(btrim(left(btrim(new.raw_user_meta_data ->> 'full_name'), 50)), ''),
    new.email
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

create trigger save_profile
  after insert or update of email on auth.users
  for each row execute function private.save_profile();

-- Accounts that signed up before this migration
insert into public.profiles (id, display_name, email)
select
  id,
  nullif(btrim(left(btrim(raw_user_meta_data ->> 'full_name'), 50)), ''),
  email
from auth.users;

---------------------------------------------------------------- Reading

-- Security definer, so that the policy on household_members can use it
-- without checking itself forever.
create function private.my_household_id() returns uuid
  language sql stable security definer set search_path = ''
as $$
  select household_id from public.household_members where user_id = auth.uid()
$$;

grant execute on function private.my_household_id() to authenticated;

alter table public.profiles enable row level security;
alter table public.approved_creators enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;

-- Nothing is granted on approved_creators, and nothing here can be written
-- directly: every change goes through a function.
grant select on public.profiles, public.households, public.household_members
  to authenticated;

create policy "Members see their household"
  on public.households for select to authenticated
  using (id = (select private.my_household_id()));

create policy "Members see who is in their household"
  on public.household_members for select to authenticated
  using (household_id = (select private.my_household_id()));

create policy "People see themselves and their household's members"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or id in (
      select user_id from public.household_members
      where household_id = (select private.my_household_id())
    )
  );

---------------------------------------------------------------- Creating

-- Only ever answers for the caller's own, confirmed address.
create function public.can_create_household() returns boolean
  language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    join public.approved_creators a on a.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  )
$$;

-- The app recognises these error codes:
--   MM001 the address is not approved
--   MM002 the account already belongs to a household
create function public.create_household(display_name text) returns uuid
  language plpgsql security definer set search_path = ''
as $$
declare
  new_household_id uuid;
begin
  if not public.can_create_household() then
    raise exception 'This address is not approved to create a household'
      using errcode = 'MM001';
  end if;

  if coalesce(btrim(create_household.display_name), '') = '' then
    raise exception 'A display name is required' using errcode = '22023';
  end if;

  update public.profiles p
  set display_name = btrim(create_household.display_name)
  where p.id = auth.uid();

  insert into public.households default values returning id into new_household_id;

  -- Two requests at once: the second waits here, then fails and is undone
  begin
    insert into public.household_members (user_id, household_id)
    values (auth.uid(), new_household_id);
  exception when unique_violation then
    raise exception 'This account already belongs to a household'
      using errcode = 'MM002';
  end;

  return new_household_id;
end;
$$;

grant execute on function public.can_create_household() to authenticated;
grant execute on function public.create_household(text) to authenticated;
