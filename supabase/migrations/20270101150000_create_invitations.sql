-- Inviting people to a household, and members changing their own name.
-- Covers H2 to H6 in docs/specs/mvp-household-trial.md.

create extension if not exists pgcrypto with schema extensions;

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  -- The link itself is never stored, so it cannot be read back or leaked
  token_hash bytea not null unique,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  -- The account that opened the link; nobody else can use it afterwards
  invited_user_id uuid references public.profiles (id) on delete set null,
  -- Expiry is worked out from expires_at, so nothing has to run to record it
  status text not null default 'awaiting'
    check (status in ('awaiting', 'opened', 'accepted', 'declined', 'cancelled'))
);

create index invitations_household_id_idx on public.invitations (household_id);

-- No grants or policies: the app only reaches this table through the functions
-- below, which never return the hash.
alter table public.invitations enable row level security;

---------------------------------------------------------------- Names

create function public.set_display_name(display_name text) returns void
  language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(btrim(set_display_name.display_name), '') = '' then
    raise exception 'A display name is required' using errcode = '22023';
  end if;

  update public.profiles p
  set display_name = btrim(set_display_name.display_name)
  where p.id = auth.uid();
end;
$$;

---------------------------------------------------------------- For members

-- The only time the token is available. Uses MM003 when the caller has no household.
create function public.create_invitation() returns jsonb
  language plpgsql security definer set search_path = ''
as $$
declare
  my_household_id uuid := private.my_household_id();
  token text := encode(extensions.gen_random_bytes(32), 'hex');
  new_id uuid;
begin
  if my_household_id is null then
    raise exception 'Only a member of a household can invite someone'
      using errcode = 'MM003';
  end if;

  insert into public.invitations (household_id, token_hash, created_by)
  values (my_household_id, sha256(convert_to(token, 'UTF8')), auth.uid())
  returning id into new_id;

  return jsonb_build_object('id', new_id, 'token', token);
end;
$$;

-- A function rather than a policy, because members may see the name of someone
-- who has opened an invite but not the rest of that person's profile.
create function public.list_invitations()
  returns table (
    id uuid,
    status text,
    invited_name text,
    created_at timestamptz,
    expires_at timestamptz
  )
  language sql stable security definer set search_path = ''
as $$
  select
    i.id,
    case
      when i.status in ('awaiting', 'opened') and i.expires_at <= now() then 'expired'
      else i.status
    end,
    p.display_name,
    i.created_at,
    i.expires_at
  from public.invitations i
  left join public.profiles p on p.id = i.invited_user_id
  where i.household_id = private.my_household_id()
  order by i.created_at desc, i.id
$$;

-- False when there is nothing left to cancel, such as an accepted invite.
create function public.cancel_invitation(invitation_id uuid) returns boolean
  language plpgsql security definer set search_path = ''
as $$
begin
  update public.invitations i
  set status = 'cancelled'
  where i.id = cancel_invitation.invitation_id
    and i.household_id = private.my_household_id()
    and i.status in ('awaiting', 'opened')
    and i.expires_at > now();
  return found;
end;
$$;

---------------------------------------------------------------- For the invited person

-- Ties an unopened invite to the caller, and says where the invite stands:
--   open       the caller may accept or decline it
--   member     the caller is already in this household; the invite is untouched
--   taken      tied to another account
--   used, declined, cancelled, expired, not-found
-- The row stays locked, so two people cannot claim or answer it at once.
create function private.claim_invitation(token text) returns text
  language plpgsql security definer set search_path = ''
as $$
declare
  invitation public.invitations;
begin
  select * into invitation
  from public.invitations i
  where i.token_hash = sha256(convert_to(claim_invitation.token, 'UTF8'))
  for update;

  if not found then return 'not-found'; end if;
  if invitation.household_id = private.my_household_id() then return 'member'; end if;
  if invitation.status = 'accepted' then return 'used'; end if;
  if invitation.status in ('declined', 'cancelled') then return invitation.status; end if;
  if invitation.expires_at <= now() then return 'expired'; end if;

  if invitation.status = 'awaiting' then
    update public.invitations i
    set status = 'opened', invited_user_id = auth.uid()
    where i.id = invitation.id;
  elsif invitation.invited_user_id is distinct from auth.uid() then
    return 'taken';
  end if;
  return 'open';
end;
$$;

create function public.open_invitation(token text) returns jsonb
  language plpgsql security definer set search_path = ''
as $$
declare
  state text := private.claim_invitation(open_invitation.token);
begin
  if state <> 'open' then
    return jsonb_build_object('status', state);
  end if;

  return (
    select jsonb_build_object(
      'status', state,
      'invited_by', inviter.display_name,
      'expires_at', i.expires_at,
      'display_name', me.display_name,
      'in_other_household', private.my_household_id() is not null
    )
    from public.invitations i
    left join public.profiles inviter on inviter.id = i.created_by
    left join public.profiles me on me.id = auth.uid()
    where i.token_hash = sha256(convert_to(open_invitation.token, 'UTF8'))
  );
end;
$$;

-- Returns 'accepted', 'in-other-household', or what claim_invitation said.
create function public.accept_invitation(token text, display_name text) returns text
  language plpgsql security definer set search_path = ''
as $$
declare
  state text := private.claim_invitation(accept_invitation.token);
begin
  if state <> 'open' then return state; end if;

  begin
    insert into public.household_members (user_id, household_id)
    select auth.uid(), i.household_id
    from public.invitations i
    where i.token_hash = sha256(convert_to(accept_invitation.token, 'UTF8'));
  exception when unique_violation then
    return 'in-other-household';
  end;

  -- An unusable name raises an error, which undoes the membership too
  perform public.set_display_name(accept_invitation.display_name);

  update public.invitations i
  set status = 'accepted'
  where i.token_hash = sha256(convert_to(accept_invitation.token, 'UTF8'));
  return 'accepted';
end;
$$;

-- Returns 'declined', or what claim_invitation said.
create function public.decline_invitation(token text) returns text
  language plpgsql security definer set search_path = ''
as $$
declare
  state text := private.claim_invitation(decline_invitation.token);
begin
  if state <> 'open' then return state; end if;

  update public.invitations i
  set status = 'declined'
  where i.token_hash = sha256(convert_to(decline_invitation.token, 'UTF8'));
  return 'declined';
end;
$$;

grant execute on function
  public.set_display_name(text),
  public.create_invitation(),
  public.list_invitations(),
  public.cancel_invitation(uuid),
  public.open_invitation(text),
  public.accept_invitation(text, text),
  public.decline_invitation(text)
  to authenticated;
