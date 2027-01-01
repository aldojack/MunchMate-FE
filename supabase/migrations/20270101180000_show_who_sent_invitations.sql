-- Lets each member see an invite from their own side: who sent it, and whether
-- they are the person who sent or received it. Covers H5.

-- The columns change, so the function has to be replaced
drop function public.list_invitations();

-- A function rather than a policy, because members may see the name of someone
-- who has opened an invite but not the rest of that person's profile.
create function public.list_invitations()
  returns table (
    id uuid,
    status text,
    invited_name text,
    invited_is_me boolean,
    sender_name text,
    sender_is_me boolean,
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
    invited.display_name,
    coalesce(i.invited_user_id = auth.uid(), false),
    sender.display_name,
    coalesce(i.created_by = auth.uid(), false),
    i.created_at,
    i.expires_at
  from public.invitations i
  left join public.profiles invited on invited.id = i.invited_user_id
  left join public.profiles sender on sender.id = i.created_by
  where i.household_id = private.my_household_id()
  order by i.created_at desc, i.id
$$;

grant execute on function public.list_invitations() to authenticated;
