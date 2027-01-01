# Project Standards for MunchMate FE

## Purpose

This document captures the main conventions for frontend development in the MunchMate FE repository. It is intended for contributors and maintainers so the codebase remains consistent and easy to extend.

## Project conventions

- Use React with TypeScript exclusively.
- Keep component logic and presentation separated when it improves readability.
- Prefer small, reusable components in `src/components` and feature-scoped components in `src/features`.
- Use `@` alias imports for local project modules (configured in Vite).
- Keep `any` usage out of the codebase unless there is a practical, short-term migration reason.

## Folder structure

- `src/components`: shared UI components used across features.
- `src/context`: global React context providers and hooks.
- `src/features`: feature-based modules with isolated pages, components, and state.
- `src/utils`: small utility helpers and local storage helpers.
- `src/assets`: static assets or images specific to the app.
- Use kebab-case for feature directories, such as `shopping-list`.
- Keep React component names and component folders in their existing PascalCase style.
- Refactor folder ownership incrementally and run build and lint validation after each ownership group.
- Keep HTTP request modules inside their owning feature under `api`; do not create a generic service layer until domain orchestration requires one.
- Keep types inside their owning feature; remove `src/types` when no genuinely cross-feature type remains.
- Keep utilities inside a feature when their behavior expresses that feature's domain; keep only domain-neutral infrastructure and formatting in `src/utils`.
- Keep API configuration global under `src/config`; keep HTTP request modules inside their owning feature under `api`.

## React patterns

- Use function components and React hooks.
- Maintain a top-level provider hierarchy in `src/App.tsx`.
- Keep routeable pages under feature directories, e.g. `src/features/home/pages/Home.tsx`.
- Use context providers for app-wide state: recipes, meal planner, shopping list, and theme.
- Prefer composition over prop drilling for shared UI behavior.

## Styling

- Use Tailwind utility classes for layout and spacing.
- Use MUI components only when a reusable, accessible control is required.
- Keep visual styling inside component markup unless a shared style utility is needed.

## TypeScript and linting

- Run `npm run lint` before committing.
- Use strict typing wherever possible.
- Prefer `type` over using `interface` unless needing to `extend` from another object.
- Use explicit type-only imports for types, such as `import type { DayPlanner } from "../types"`.
- Keep lint fixes local to the relevant file and avoid disabling rules globally.

## Database

- Make every database change in a migration file under `supabase/migrations`, never only in the Supabase dashboard.
- Never edit a migration that has been merged; add a new one.
- Turn on row-level security for every table. A database test fails if one is missed.
- New tables and functions cannot be reached from the app until a migration grants access, for example `grant select on public.example to authenticated`.
- Add database tests in `supabase/tests/database`, named `*.test.sql`. Wrap each file in `begin` and `rollback` so it leaves nothing behind.
- For any table holding household data, test that another household cannot read or change it.
- Link household data to `public.households` with `on delete cascade`, so it is deleted when the last member leaves. A database test fails if a link does not. Never delete it along with the member who added it.
- Put helper functions used by policies and triggers in the `private` schema, which the app cannot call directly. Give every `security definer` function `set search_path = ''`.
- Never add real email addresses to a migration or `supabase/seed.sql`, because this repository is public.
- Import the client from `@/config/supabase`; do not create another one.

## Git workflow

- Keep commits small and focused.
- Use meaningful commit messages.
- Update documentation when adding or changing features.

## README and docs

- Keep [`README.md`](../README.md) current as the canonical onboarding reference.
- Add new standards or architecture notes to `STANDARDS.md` rather than expanding README with too much detail.
