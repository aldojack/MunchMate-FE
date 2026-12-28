# Supabase replaces the Spring Boot backend

Status: accepted (2026-12-28)

The MVP needs accounts, households, invitations, and planner and shopping-list data synced between household members, at the lowest possible running cost. The existing Spring Boot/MySQL backend only lists, views, adds, and deletes recipes and ingredients, so most of the backend is unbuilt either way. We are retiring it and using Supabase, starting on the Free plan, because sign-in, Postgres, and live sync come included.

## Considered Options

- **Railway Hobby, keeping Java and MySQL**: roughly $10/month estimated, and we would build sign-in and live sync ourselves.
- **Render, keeping Java**: about $13/month, with the same work plus a move from MySQL to Postgres.

## Consequences

- Household privacy depends on database access rules (row-level security) rather than an API layer.
- Free projects pause after one week of inactivity and include no backups, so we need our own scheduled export. The Pro plan ($25/month when checked) removes both limits.
- Email/password sign-in needs a separate email service (custom SMTP): Supabase's built-in sender only reaches project team members and is capped at 2 emails an hour. Email confirmation must stay on, because household creation is limited to approved addresses. The trial sends through a Gmail account created only for MunchMate; a custom domain replaces it before the app opens to other households.
- Existing MySQL recipe data must be migrated to Postgres.
