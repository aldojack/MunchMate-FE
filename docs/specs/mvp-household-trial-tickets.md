# MVP household trial: tickets

These tickets build the [MVP household trial spec](mvp-household-trial.md). Codes such as H4 refer to its requirements. Work through them in order unless "Needs" allows otherwise, and tick each one off when it is merged into `develop`.

Every ticket is done only when:

- its checks below pass, along with lint, build, and all existing tests
- it includes new automated tests for the behaviour it adds: Vitest for frontend logic and forms, database tests for rules enforced in the database
- any new table has row-level security, with a test that another household cannot read or change its data
- database changes are saved as migration files, not made only in the Supabase dashboard

## Setup only the app owner can do

| Task | Needed by |
|---|---|
| Merge `add-vitest` and `docs/mvp-household-trial` into `develop` | Ticket 1 |
| Create a Supabase account and a Free project | Ticket 1 |
| Create a private GitHub repository for backups | Ticket 2 |
| Create a Gmail account only for MunchMate, with an app password | Ticket 3 |
| Create Google sign-in credentials in Google Cloud | Ticket 3 |

Passwords and secret keys go straight into Supabase, GitHub, or Render settings. Never put them in Git, a ticket, or a chat.

## Before the trial

### Foundation

#### [x] 1. Connect the app to Supabase

**Needs:** setup tasks above

Add the Supabase client, migrations, and a local Supabase for development. Local Supabase needs Docker Desktop running.

- [x] A new developer can start the app and a local database by following the README.
- [x] A sample database test runs with one command.
- [x] GitHub runs the Vitest and database tests on every pull request into `develop`, alongside the existing lint and build checks.
- [x] Only the public key is in the frontend, and environment files with real values are ignored by Git.

#### [x] 2. Back up the database every night

**Needs:** 1

- [x] A nightly job saves a full export, including accounts, to the private repository and keeps 30 days.
- [x] A failed backup sends the app owner a notification.
- [x] The steps to restore a backup, and to restart a paused project, are written down.

### Accounts and households

#### [ ] 3. Sign in

**Needs:** 1 · **Covers:** A1

- [x] Google and email/password sign-in both work locally and on the live site.
- [x] An email account cannot be used until its address is confirmed.
- [ ] Confirmation and password reset emails reach an address outside the Supabase team.
- [x] Every other page sends signed-out visitors to sign in, then back to where they were going.

#### [x] 4. Create a household

**Needs:** 3 · **Covers:** A2, A3, A4, H1

- [x] An approved address can create one household and cannot create or join a second.
- [x] Any other address sees the private trial message, and the database refuses the request even if the screen is bypassed.
- [x] The list of approved addresses cannot be read from the app.

#### [x] 5. Invite and join

**Needs:** 4 · **Covers:** H2, H3, H4, H5, H6

- [x] Someone without an account can open a link, sign up, return to the invite, and accept or decline it.
- [x] Someone can leave after opening the link and accept it later within the seven days.
- [x] Tests cover links that are expired, cancelled, declined, already used, or tied to another account, and people already in a household.
- [x] A member opening their own household's link does not use it up.
- [x] Members see each invite's status and can cancel one that has not been accepted.
- [x] Members can open a household page that lists who is in it, and edit their own name there.
- [x] The accept-invite page asks for a name, filled in from Google when there is one.

#### [ ] 6. Leave a household or remove a member

**Needs:** 5 · **Covers:** H7, H8

- [ ] Someone who leaves loses access immediately, and what they added stays.
- [ ] The last member sees a clear warning, after which the household and all its data are deleted.
- [ ] The owner can remove another member from the household page, after a warning. That person loses access immediately, and what they added stays.
- [ ] Nobody else can remove a member, even if the screen is bypassed.
- [ ] If the owner leaves, the member who joined earliest becomes the owner, and the crown moves to them. This needs the owner to be stored: until now the app works it out from who created the household.

### Recipes

#### [ ] 7. Import the catalogue and recipes

**Needs:** 4 · **Covers:** R1 (viewing), R2, R5, R6

Create the department, ingredient, and recipe tables, then run the one-off import described in the spec. The export stays out of Git.

- [ ] The catalogue has 89 ingredients, each with a department and none repeated.
- [ ] All 17 recipes appear in the app with their ingredients, method, and source, and the test recipe does not.
- [ ] The five recipes with missing ingredients are corrected.
- [ ] The database refuses a duplicate that differs only by capitals or spaces, including one that matches a global ingredient.
- [ ] The app owner has checked the imported recipes against the originals.

#### [ ] 8. Add, edit, and delete recipes

**Needs:** 7 · **Covers:** R1, R2, R3, R4, R10

- [ ] A recipe can be added with an ingredient that was not in the catalogue, and with one that has no amount.
- [ ] A new ingredient is visible to the other member but not to another household.
- [ ] Either member can edit or delete any recipe in their household.
- [ ] A failed save shows an error and keeps everything typed.

### Planner

#### [ ] 9. Plan this week and next week

**Needs:** 8 · **Covers:** P1, P2, P3, P6, R9

- [ ] Both members see the same dated plans for this week and next week.
- [ ] Meals can be added, moved, and removed, including between the two weeks.
- [ ] The same recipe can be planned on more than one day.
- [ ] Deleting a planned recipe warns first, then removes it from both open weeks.
- [ ] The planner no longer uses browser storage and starts empty.

### Shopping list

#### [ ] 10. Build the list from the plan

**Needs:** 9 · **Covers:** S1 (recipes), S2, S3, S4, R8

- [ ] Each week has its own list on a page designed for a phone, opened by the existing button.
- [ ] Garlic from Spicy Cajun Prawn Risotto and Sloppy Joes appears as one line: "2 cloves + 5 g".
- [ ] Tests cover g/kg, ml/l, tsp/tbsp, ingredients without an amount, and a recipe planned twice.
- [ ] Changing the plan or a recipe updates the list.
- [ ] The list groups by department in the agreed order and can switch to a flat checklist.
- [ ] `combineIngredients` and the old list code are removed.

#### [ ] 11. Add manual items and staples

**Needs:** 10 · **Covers:** S1, S6, S7

- [ ] A manual item can be anything, such as birthday candles, and does not appear in the recipe ingredient search.
- [ ] Butter from a recipe, a staple, and a manual item shares one line.
- [ ] Staples appear on both open lists. Removing one affects that week only.
- [ ] Changing a staple updates both open lists, except where it was removed.

#### [ ] 12. Move items between departments

**Needs:** 11 · **Covers:** S5

- [ ] Any member can move a line, including a manual item, and the choice is remembered in later weeks.
- [ ] The move does not affect another household.

#### [ ] 13. Tick items off together

**Needs:** 11 · **Covers:** S8, S10, S11, S12

- [ ] A tick on one phone appears on another within about two seconds.
- [ ] Changing any amount on a line clears its tick, and changing it back does not restore the tick.
- [ ] With no signal, a tick reverts and shows an error.
- [ ] The list catches up after the phone has been locked or offline.

#### [ ] 14. Warn when a ticked item changes

**Needs:** 13 · **Covers:** S9

- [ ] The person who made the change must choose "OK" or "View shopping list".
- [ ] The other member gets a home-page notice, which goes when dismissed or after 24 hours.
- [ ] This works for changes to plans, recipes, staples, and manual items, and when a ticked line disappears.
- [ ] Changes to unticked lines show nothing.

### Weeks

#### [ ] 15. Change over to a new week

**Needs:** 11, 13 · **Covers:** W1, W2, W3, W4, P5

- [ ] At midnight on Sunday, UK time, next week becomes this week. Tests cover both clock changes.
- [ ] The ended week's plan and list are saved and do not change when a recipe, staple, or department is edited later.
- [ ] Unticked manual items move over. Unticked recipe ingredients do not, and staples are not repeated.
- [ ] Running the changeover twice changes nothing, and a missed one catches up.
- [ ] Meals in an ended week cannot be added, moved, or removed.

### Ready to start

#### [ ] 16. Check everything and start the trial

**Needs:** 1–15

- [ ] A backup has been restored into an empty project and checked.
- [ ] Using two phones and the live site, both people have signed in, joined, planned a week, ticked items together, and changed the plan after ticking something.
- [ ] No code still uses `axios`, `API_URL`, or the old backend.
- [ ] `MunchMate-BE` is archived on GitHub, not deleted.
- [ ] The trial start date is agreed. Starting on a Monday gives two full weeks.

## During the trial

#### [ ] 17. Mark meals Cooked or Skipped

**Needs:** 15 · **Covers:** P4 · **Due:** end of week one

- [ ] Any member can mark a meal from its planned day, and change it later, including after the week ends.
- [ ] Future meals cannot be marked.
- [ ] Marking a meal does not change the shopping list.

#### [ ] 18. Review last week's meals

**Needs:** 17 · **Covers:** T1

- [ ] The home page lists unmarked meals from ended weeks with Cooked, Skipped, and "Mark all as cooked".
- [ ] The card can be dismissed for the day and goes when nothing is left to review.

#### [ ] 19. Move old meals to Unconfirmed

**Needs:** 17 · **Covers:** T2 · **Due:** two weeks after week one ends

- [ ] Meals still unmarked two weeks after their week ended become Unconfirmed and leave the review card.
- [ ] They stay in history and can still be marked.

#### [ ] 20. Browse past weeks

**Needs:** 15, 17 · **Covers:** T3

- [ ] Members can open any past week's plan and list, back to the first week of the trial.
- [ ] A deleted recipe still shows its name.

#### [ ] 21. Suggest similar ingredient names

**Needs:** 8 · **Covers:** T4

- [ ] Typing "Cornflower" asks "Did you mean Cornflour?"
- [ ] The member can still add the new name if it really is different.

#### [ ] 22. Promote an ingredient to the global catalogue

**Needs:** 8 · **Covers:** R7

- [ ] The app owner can promote a household's ingredient from Supabase.
- [ ] Every household that had its own version switches to the global one, and its recipes, lists, and ticks stay the same.

#### [ ] 23. Improve the private trial page

**Needs:** 4 · **Covers:** A2 (appearance only)

- [ ] The page fills the screen, with a "private dining" theme and food imagery, in light and dark mode and on a phone.
- [ ] The agreed private trial message keeps its wording.
