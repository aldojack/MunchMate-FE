# MVP household trial

Status: agreed (2026-12-28). Work is split into [tickets](mvp-household-trial-tickets.md).

MunchMate replaces one household's weekly routine of picking meals from cookbooks, websites, and Google Drive, then shopping from a list in Samsung Notes. This spec covers what must exist before a two-week trial starts and what is added while it runs.

**The trial succeeds if**, by the end of week two, both people have used MunchMate for two real shops and neither went back to Samsung Notes.

Terms in this spec are defined in [CONTEXT.md](../../CONTEXT.md). The backend choice is explained in [ADR 0001](../adr/0001-supabase-replaces-spring-boot-backend.md).

## Details agreed at review

| # | Question | Answer |
|---|---|---|
| Q1 | How long does the notice about a changed ticked item stay on the other member's home page? | Until dismissed, or 24 hours |
| Q2 | Does the notice also appear when a ticked item disappears because its meal was removed? | Yes |
| Q3 | Is the shopping list a page or the current slide-out drawer? | A full page designed for a phone; the existing button opens it |
| Q4 | What happens to plans currently saved in the browser? | They are not migrated; the new planner starts empty |
| Q5 | Can someone type a manual item that is not in the ingredient catalogue, such as birthday candles? | Yes; it does not become a recipe ingredient |

## Scope

| Before the trial | During the trial |
|---|---|
| Sign-in, households, and invitations | Home-page review reminder and "Mark all as cooked" |
| Household privacy enforced in the database | Automatic move to Unconfirmed |
| Import of the 17 existing recipes | "Did you mean…?" ingredient prompts |
| Adding, editing, and deleting recipes | Browsing past weeks |
| Current and next week's plans | |
| Shared live shopping list with ticks and change notices | Moving a household's ingredient into the global catalogue |
| Nightly backup | |

Marking a meal Cooked or Skipped must be ready by the end of week one. Past plans and lists are saved from day one, even though the page for browsing them comes later.

**Out of scope:** pantry tracking, offline use, portion scaling, leftovers, sharing recipes between households, public sign-up, PDF or website import, image uploads, recommendations, email or push reminders, custom meal types, custom week starts, household time zones, and an admin screen.

## Requirements

### Accounts and access

- **A1** People sign in with Google or with email and password. Email accounts must confirm their address, and can reset a forgotten password.
- **A2** Anyone can sign in, but only approved email addresses can create a household. Everyone else without a household sees: "MunchMate is in a private trial. If you've been invited, open your invite link."
- **A3** An account without a household cannot read any recipes, ingredients, plans, or lists.
- **A4** Signing up never creates a household automatically.

### Households and invitations

- **H1** An account belongs to at most one household. The person who creates it is its owner. All members have equal rights, except that only the owner can remove someone else.
- **H2** Any member can create an invite link to share, for example through WhatsApp. It works once and expires seven days after creation.
- **H3** Opening a link while signed in ties it to that account but does not grant access. Someone who is signed out is asked to sign in first, then returned to the invite.
- **H4** Membership starts only when the invited person accepts. They can decline, or come back and accept later within the seven days.
- **H5** Members see each invite as awaiting, opened (with the person's name), accepted, declined, cancelled, or expired. They can cancel one that has not been accepted.
- **H6** An invite tied to one account cannot be used by another. Someone in a different household must leave it before accepting. A member opening their own household's link does not use it up.
- **H7** Anyone can leave, and the owner can remove another member after a clear warning. Either way, that person loses access immediately and everything they added stays, except that open invites they sent or opened are cancelled. Someone who was removed can be invited again. If the owner leaves, the member who joined earliest becomes the owner.
- **H8** When the last member leaves, the household and its data are deleted after a clear warning.

### Recipes and ingredients

- **R1** Recipes belong to one household. Any member can add, edit, or delete them.
- **R2** A recipe has a title, ingredients, method steps, source, prep time, cook time, servings, and an optional image link. A placeholder is shown without an image.
- **R3** An ingredient's amount is optional. If there is an amount, it needs a unit. Without one, only the name appears on the shopping list.
- **R4** Ingredients are found by typing. If there is no match, the member can add a new ingredient and choose its department or leave it Uncategorized.
- **R5** The global catalogue is available to every household and changed only by the app owner. New ingredients are visible only to the household that added them.
- **R6** A household never sees the same ingredient twice. Capitals and extra spaces are ignored when comparing names.
- **R7** When a household's ingredient is added to the global catalogue, its recipes switch to the global one and otherwise stay the same.
- **R8** Editing a recipe updates the current and next week's lists, never past ones.
- **R9** Deleting a recipe that is planned for this week or next shows a warning, then removes it from those plans. Past plans keep its name.
- **R10** Saving shows a clear success or error message. A failed save never clears the form.

### Planner

- **P1** Members can plan breakfast, lunch, and dinner for the current week and the next week. Weeks run Monday to Sunday.
- **P2** A meal slot can hold more than one recipe. Meals can be added, moved, and removed, including between the two weeks.
- **P3** Every planned meal counts as cooking the full recipe. Planning a recipe twice doubles its ingredients.
- **P4** From its planned day onwards, any member can mark a meal Cooked or Skipped, and can change that later. This never affects the shopping list.
- **P5** Once a week ends, only the Cooked or Skipped status can change.
- **P6** Removing a meal leaves no history.

### Shopping list

- **S1** Each week has its own list, made from planned recipes, staples, and manual items. It updates as any of them change.
- **S2** Each ingredient or product has one line, whatever its source. Only exact conversions are made: g and kg, ml and l, tsp and tbsp. Other units are shown side by side, such as "2 cloves + 5 g".
- **S3** Tapping a line shows which recipes, staples, or manual additions need it.
- **S4** The list is grouped by department and can be switched to a flat checklist. Departments appear in this order: Uncategorized, Fruit & Veg, Meat & Fish, Dairy & Chilled, Bakery & Eggs, Food Cupboard, Frozen, Drinks, Household & Toiletries.
- **S5** Any member can move an item to another department. The choice is remembered for that household only. Only the app owner can add, rename, or reorder departments.
- **S6** Manual items and staples have a name and an optional amount and unit.
- **S7** Staples appear on both open lists. Removing one from a list affects that week only. Changing the staple updates both open lists, except where it was removed.
- **S8** A tick covers the whole line and is shared with the household. It is cleared if any amount on the line changes, and does not return if the amount later changes back.
- **S9** When a change affects a ticked line, the person who made it must acknowledge a message with "OK" or "View shopping list". Other members get a temporary notice on the home page. Changes to unticked lines are silent.
- **S10** Ticks, manual items, and other list changes appear on other members' open screens within about two seconds.
- **S11** A tick that cannot be saved reverts and shows an error.
- **S12** If two edits conflict, the last one wins.

### Week changeover

- **W1** Weeks change over at midnight at the end of Sunday, UK time, including when the clocks change.
- **W2** The ended week's plan and list are saved as they stood. Later edits to recipes, staples, or departments do not alter them.
- **W3** Unticked manual items move to the new current week. Unticked recipe ingredients do not. Staples are already on the new list.
- **W4** Changeover is safe to run twice and catches up if it was missed, for example because the Supabase project was paused.

### Added during the trial

- **T1** Last week's unmarked meals appear in a home-page card with Cooked, Skipped, and "Mark all as cooked". It can be dismissed for the day.
- **T2** Meals still unmarked two weeks after their week ended become Unconfirmed and leave the card. They stay in history and can still be marked.
- **T3** Members can browse past plans and lists.
- **T4** Adding an ingredient with a name close to an existing one asks "Did you mean Cornflour?"

## Technical design

### Where the logic lives

The React app talks directly to Supabase. Row-level security enforces privacy, and database functions handle anything that needs several changes to succeed or fail together:

- creating a household, accepting an invite, and leaving
- plan, recipe, staple, and manual item changes that may clear ticks and create notices
- closing a week
- moving a household ingredient into the global catalogue

The shopping list is also calculated in the database. Clearing ticks and sending notices depend on comparing the list before and after a change, so one calculation must serve both the screen and those rules. This replaces `combineIngredients` and the list building in `ShoppingListContext`.

### Data

| Table | Holds |
|---|---|
| `profiles` | Display name and email for each account |
| `approved_creators` | Email addresses allowed to create a household |
| `households`, `household_members` | Households and their members; an account can appear only once |
| `invitations` | Hashed link token, creator, expiry, tied account, and status |
| `shopping_categories` | Departments and their order |
| `ingredients` | Name, comparison name, and default department; no household means global |
| `household_item_categories` | A household's department choices, stored by item name so they also cover manual items |
| `recipes`, `recipe_ingredients` | Recipe details, source, and method; ingredients with optional amount and unit |
| `planned_meals` | Household, week, day, meal type, recipe, and status |
| `staples`, `staple_exclusions` | Staples, and the weeks each one was removed from |
| `manual_items` | Items added by hand to one week's list |
| `list_ticks` | Ticked lines for a week |
| `list_notices` | Notices about changed ticked lines, who has dismissed them, and when they expire |
| `closed_weeks` | The saved plan names and list for each ended week |

Deleted recipes are hidden rather than erased, so past meals can still refer to them. They are erased with the household.

### Security

- Row-level security is on for every table. Household data is readable only by members of that household.
- `approved_creators` is never readable from the app.
- Invite links contain a long random token. Only its hash is stored.
- The approved-email check uses the confirmed address on the account and runs in the database, not only in the screen.
- Only Supabase's public key is used in the frontend. The secret key is never added to the frontend, its environment variables, or Git.

### Live updates

Open shopping lists subscribe to changes in their household's list data and reload the list when one arrives. They also reload when the app regains focus or reconnects. The planner and recipes reload when opened or returned to.

### Frontend changes

- Replace the `axios` calls and `API_URL` with the Supabase client.
- Move the planner from `localStorage` to the database. The recipe, planner, and shopping-list features keep their current ownership.
- Add pages for sign-in, password reset, no household, household and invites, accepting an invite, editing a recipe, staples, and the shopping list.
- Require sign-in for everything except the sign-in, password reset, and invite pages.

### Recipe import

A one-off script reads the MySQL export, whose path is passed in, and adds the recipes to the app owner's household. The export and its recipe text must not be committed.

- Import 17 recipes. Skip the test recipe with id 24 and sources 19–24. Old ids are not kept.
- Build the global catalogue from the 90 exported ingredients: merge the duplicate Paprika, merge Cornflower into Cornflour, and correct Tumeric to Turmeric and Chipolte to Chipotle. That leaves 88. Add Cucumber, making 89.
- Give each ingredient one of the new departments. The old categories do not map directly: garlic and fresh herbs go to Fruit & Veg, and eggs to Bakery & Eggs.
- Replace `&#39;` with an apostrophe in Prawn and Tomato Risotto.
- Add the ingredients that are mentioned in the method but not listed, without an amount unless the app owner supplies one:

| Recipe | Add |
|---|---|
| Prawn & Chorizo Linguini | Red Chilli |
| Honey Gochujang Prawn Skewers | Salted Peanuts |
| Spicy Cajun Prawn Risotto | Breadcrumbs |
| Cheesy One Pan Mexican Beef | Tomatoes |
| Piri Piri Butterfly Chicken Burger | Cucumber |

### Hosting and backups

- The frontend stays on Render as a static site. The database uses Supabase Free. The expected cost is $0 a month.
- Confirmation and password reset emails are sent through a Gmail account created only for MunchMate.
- A nightly job exports the database to a private GitHub repository and keeps 30 days. The export contains personal data, so the repository must stay private.
- Supabase Free pauses after a week without activity. Restarting it is a manual step in its dashboard.
- `MunchMate-BE` stays unchanged until the import is checked, then is archived rather than deleted.

## Testing

- **Database tests** run against a local Supabase and cover the highest-risk rules: two households cannot see each other's data, every invite outcome, creating a household without approval, list amounts and conversions, clearing ticks, and closing a week, including a clock change and a missed run.
- **Vitest** covers frontend logic and forms, including a failed save keeping its contents.
- **By hand, on two phones**, before the trial: sign in both ways, invite and accept, plan a week, shop from both phones at once, and change the plan after ticking an item.
- **Backup:** restore one export into an empty project before the trial starts.

## Build order

Each step can be used or checked before the next one starts.

1. Supabase project, local setup, and nightly backup
2. Sign-in, households, invitations, and privacy rules
3. Ingredient catalogue, departments, and recipe import
4. Recipe list, adding, editing, and deleting
5. Current and next week's planner
6. Shopping list: calculation, departments, manual items, and staples
7. Ticks, live updates, and change notices
8. Week changeover and saved history
9. Two-phone check and backup restore, **then start the trial**
10. Cooked and Skipped marking, by the end of week one
11. Review card, Unconfirmed, past weeks, and "Did you mean…?" prompts
