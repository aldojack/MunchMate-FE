-- Local development only. `db push` does not run this file on the hosted project.
-- Sign up locally with this made-up address to be able to create a household.
insert into public.approved_creators (email)
values ('owner@example.com')
on conflict do nothing;
