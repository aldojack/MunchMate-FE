# MunchMate FE

MunchMate FE is the frontend for a meal planning application built with React, TypeScript, and Vite. It supports recipe browsing, recipe creation, weekly meal planning, and a shopping list drawer.

## Features

- Client-side routing with React Router
- Meal planner page with contextual state
- Recipe listing, recipe details, and add recipe form
- Shopping list drawer with floating action button
- Household page for members, invite links, changing your name, and leaving
- Theme provider and reusable shared components
- Tailwind CSS plus MUI for visual components

## Getting started

You need:

- [Node.js](https://nodejs.org) 24
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), which must be running because the local database runs in it

1. Install dependencies:

```bash
npm install
```

2. Start the local Supabase (database, sign-in, and a test inbox). The first run downloads several images, so it takes a few minutes:

```bash
npm run db:start
```

3. Start the development server:

```bash
npm run dev
```

4. Open the app in your browser at the address shown by Vite.

   Every page except an invite link needs an account in a household. Sign up as `owner@example.com`, the only address approved to [create one](#approve-someone-to-create-a-household) locally, then open the confirmation email in the test inbox at <http://127.0.0.1:54324>.

5. Check that everything works:

```bash
npm test
npm run test:db
```

Run `npm run db:stop` when you finish. Your local data is kept.

Recipes still come from the old backend until they move to Supabase, so they do not load without it.

### Environment files

No setup is needed for local development. `.env.development` is committed and points at the local Supabase, using the same public key every local Supabase has.

| File | Used by | In Git |
|---|---|---|
| `.env.development` | `npm run dev` | Yes, local values only |
| `.env.development.local` | `npm run dev`, to override the file above | No |
| `.env.local` | `npm run build`, for the hosted project | No |
| `supabase/.env` | The local Supabase, only for [Google sign-in](./docs/SIGN-IN.md#on-your-computer) | No |

To build against the hosted project, copy `.env.example` to `.env.local` and fill in the values from the Supabase dashboard.

Everything in a `VITE_` variable ends up in the browser. Only ever use the publishable key (`sb_publishable_…`), never the secret key.

## Local database

`npm run db:start` prints the local addresses. The most useful are Studio at <http://127.0.0.1:54323>, for browsing data, and the test inbox at <http://127.0.0.1:54324>, which catches every email the app sends locally.

Database changes are always migration files in `supabase/migrations`:

1. Create one with `npx supabase migration new <name>` and write the SQL.
2. Run `npm run db:reset` to rebuild the local database from every migration. This deletes your local data.
3. Add tests in `supabase/tests/database` and run `npm run test:db`.

After pulling someone else's migration, run `npx supabase migration up` to apply it and keep your data.

Merging a migration does not change the hosted project. Once it is merged into `develop`, pull `develop` and apply it with:

```bash
npx supabase db push --remote
```

This needs a one-off `npx supabase login` and `npx supabase link` in the folder you run it from. Add `--dry-run` to see what would be applied first.

## Approve someone to create a household

Anyone can sign in, but only approved addresses can create a household. Everyone else sees the private trial message. The list cannot be read or changed from the app.

To approve someone, open **SQL Editor** in the Supabase dashboard (or local Studio) and run this with their address in lower case:

```sql
insert into public.approved_creators (email) values ('name@example.com');
```

It must be the address they sign in with, including for Google. They then refresh the app. Removing an address later does not affect a household that already exists.

A new local database, or one rebuilt with `npm run db:reset`, already approves `owner@example.com` from `supabase/seed.sql`.

## Invite someone to a household

Any member can create a link on the **Household** page. The invited person does not need to be approved. Each link works for one person, is tied to the account that opens it, and lasts seven days. Only a hash of the link is stored, so a lost link cannot be looked up: cancel it and create another.

To try it locally, open the link in a private window and sign up with any made-up address.

## Leave a household or remove someone

Both are on the **Household** page, after a warning. Only the owner, marked with a crown, can remove someone else. If the owner leaves, the member who joined earliest becomes the owner.

Whoever goes loses access immediately. What they added stays, but open invites they sent or opened are cancelled, so they need a new one to come back.

When the last member leaves, the household and all its data are deleted. The same happens if you delete the last member's account in the Supabase dashboard, where there is no warning.

## Sign-in

See [Sign-in setup](./docs/SIGN-IN.md) for the Supabase, Google, Render, and email settings.

## Backups

The hosted database is backed up every night. See [Backups](./docs/BACKUPS.md) for setup, restoring a backup, and restarting a paused project.

## Available scripts

- `npm run dev` - start the Vite development server
- `npm run dev:all` - start the local Supabase, then the development server (Docker Desktop must be running)
- `npm run build` - compile TypeScript and build the production bundle
- `npm run preview` - locally preview the production build
- `npm run lint` - run ESLint on the repository
- `npm test` - run the Vitest tests once
- `npm run test:db` - run the database tests against the local database
- `npm run db:start` / `npm run db:stop` - start or stop the local Supabase
- `npm run db:reset` - rebuild the local database from the migrations, deleting local data

## Project structure

- `src/App.tsx` - application entry point and route definitions
- `src/main.tsx` - React root setup and theme provider
- `src/features` - feature modules for home, recipes, planner, and shopping list
- `src/context` - shared React context providers and hooks
- `src/components` - reusable shared UI components
- `src/utils` - helper utilities and local storage helpers
- `src/config` - API addresses and the Supabase client
- `supabase` - local Supabase settings, migrations, and database tests

## Key technologies

- React 19
- TypeScript
- Vite
- Tailwind CSS
- MUI
- React Router
- Supabase
- ESLint with TypeScript rules

## Conventions

- Use `@` alias imports for local modules
- Keep feature pages under `src/features/*/pages`
- Keep shared UI in `src/components`
- Prefer context providers for application state
- Use strict TypeScript typings and run `npm run lint`

## Notes

If you add new routes, keep them registered in `src/App.tsx`.
If you add shared app state, add a context provider in `src/context` and wrap it at the top level.

## Standards

See [`STANDARDS.md`](./docs/STANDARDS.md) for repository conventions, folder guidance, and coding norms.
