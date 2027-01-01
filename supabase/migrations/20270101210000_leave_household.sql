-- Leaving a household, removing a member, and storing who the owner is.
-- Covers H7 and H8 in docs/specs/mvp-household-trial.md.

alter table public.household_members
  add column is_owner boolean not null default false;

-- Nobody can be in a household without members. Any that exist are left over
-- from memberships deleted by hand, and would have nobody to become the owner.
delete from public.households h
where not exists (
  select 1 from public.household_members m where m.household_id = h.id
);

-- Until now the owner was whoever created the household, and so joined first
update public.household_members m
set is_owner = true
where m.user_id = (
  select first.user_id
  from public.household_members first
  where first.household_id = m.household_id
  order by first.joined_at, first.user_id
  limit 1
);

create unique index household_members_one_owner_idx
  on public.household_members (household_id) where is_owner;

---------------------------------------------------------------- Creating

-- As before, except that it records the creator as the owner.
-- The app recognises these error codes:
--   MM001 the address is not approved
--   MM002 the account already belongs to a household
create or replace function public.create_household(display_name text) returns uuid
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
    insert into public.household_members (user_id, household_id, is_owner)
    values (auth.uid(), new_household_id, true);
  exception when unique_violation then
    raise exception 'This account already belongs to a household'
      using errcode = 'MM002';
  end;

  return new_household_id;
end;
$$;

---------------------------------------------------------------- After someone goes

-- A trigger, so that it also runs when an account is deleted.
create function private.after_member_goes() returns trigger
  language plpgsql security definer set search_path = ''
as $$
begin
  -- Not found when the household itself is being deleted
  perform 1 from public.households h where h.id = old.household_id for update;
  if not found then return null; end if;

  -- Everything the household owns is deleted with it
  if not exists (
    select 1 from public.household_members m where m.household_id = old.household_id
  ) then
    delete from public.households h where h.id = old.household_id;
    return null;
  end if;

  -- Otherwise they could come straight back with a link they still have
  update public.invitations i
  set status = 'cancelled'
  where i.household_id = old.household_id
    and i.status in ('awaiting', 'opened')
    and old.user_id in (i.created_by, i.invited_user_id);

  if old.is_owner then
    update public.household_members m
    set is_owner = true
    where m.user_id = (
      select next.user_id
      from public.household_members next
      where next.household_id = old.household_id
      order by next.joined_at, next.user_id
      limit 1
    );
  end if;
  return null;
end;
$$;

create trigger after_member_goes
  after delete on public.household_members
  for each row execute function private.after_member_goes();

---------------------------------------------------------------- Leaving and removing

-- Makes people leaving, being removed, or joining wait for each other, so that
-- each sees who is really left. Null when the caller has no household.
create function private.lock_my_household() returns uuid
  language sql volatile security definer set search_path = ''
as $$
  select h.id from public.households h
  where h.id = private.my_household_id()
  for update
$$;

-- Returns 'left', or 'last-member' when nobody else is in the household and the
-- caller has not agreed to delete it. Nothing changes in that case.
create function public.leave_household(delete_if_last boolean default false) returns text
  language plpgsql security definer set search_path = ''
as $$
declare
  my_household_id uuid := private.lock_my_household();
begin
  if delete_if_last is not true
    and my_household_id is not null
    and not exists (
      select 1 from public.household_members m
      where m.household_id = my_household_id and m.user_id <> auth.uid()
    )
  then
    return 'last-member';
  end if;

  delete from public.household_members m
  where m.user_id = auth.uid() and m.household_id = my_household_id;
  return 'left';
end;
$$;

-- False when that person is not another member, such as when they already left.
-- Uses MM004 when the caller is not the owner.
create function public.remove_member(member_id uuid) returns boolean
  language plpgsql security definer set search_path = ''
as $$
declare
  my_household_id uuid := private.lock_my_household();
begin
  if not exists (
    select 1 from public.household_members m
    where m.user_id = auth.uid() and m.household_id = my_household_id and m.is_owner
  ) then
    raise exception 'Only the owner of a household can remove someone'
      using errcode = 'MM004';
  end if;

  delete from public.household_members m
  where m.user_id = remove_member.member_id
    and m.household_id = my_household_id
    and m.user_id <> auth.uid();
  return found;
end;
$$;

grant execute on function
  public.leave_household(boolean),
  public.remove_member(uuid)
  to authenticated;
