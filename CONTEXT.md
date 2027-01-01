# MunchMate

MunchMate helps users discover recipes, plan meals, and derive a shopping list from that plan.

## Language

**Feature ownership**:
The feature that owns a domain concept owns its context, hooks, services, and domain types even when other features consume its state.
_Avoid_: Calling every provider global because it is mounted near the application root.

**Application-wide state**:
State that represents the application shell or cross-cutting presentation, such as the current theme.
_Avoid_: Treating domain state as application-wide solely because multiple features read it.

**Household**:
A group of people with their own accounts who share a recipe library, meal plan, and shopping list.
_Avoid_: Treating shared household data as owned by one member's personal account or allowing an account to join multiple households in the MVP.

**Household owner**:
The member who created the household, or who took over when the previous owner left; their only extra right is removing another member.
_Avoid_: Confusing them with the app owner, who runs MunchMate, or giving them other rights over shared data.

**Household invitation**:
A single-use link that lets an authenticated account request membership in a household and expires seven days after creation.
_Avoid_: Granting household access just because someone has opened or received the link.

**Shopping list**:
A feature-owned projection of selected recipes and planner meals into ingredients to buy.
_Avoid_: Treating the shopping list as generic shared state.

**Domain type**:
A type whose meaning is defined by one feature, even when another feature consumes it.
_Avoid_: Keeping feature-owned types global only to make imports shorter.

**Shared UI component**:
A presentation component with more than one genuine consumer or a clearly feature-neutral role.
_Avoid_: Promoting a component to shared UI because it might be reusable later.

**Shared utility**:
A behavior with multiple feature consumers and no domain-specific meaning.
_Avoid_: Keeping genuinely shared behavior inside the first feature that happened to introduce it.

**Shared hook**:
A hook used as an access point by multiple application areas, even when the state it accesses is owned by one feature.
_Avoid_: Promoting every context hook to shared code merely because it uses React context.

**Shopping-list item**:
One line for one ingredient or product, combining every amount needed from recipes, recurring items, and manual additions; amounts convert only between exact units, and others are shown side by side, such as "2 cloves + 5 g".
_Avoid_: Separate lines for the same ingredient in different units, or estimating a conversion such as cloves to grams.

**Shopping-list checked state**:
Household-shared progress on a shopping-list item that covers the whole line and survives live list changes only while every amount on that line is unchanged.
_Avoid_: Clearing all shopping progress whenever the meal plan changes, or keeping an item checked after the amount needed has changed.

**Recurring shopping item**:
A household item with an optional quantity and unit that is automatically included in each new weekly shopping list without tracking how much is in stock.
_Avoid_: Treating repeat purchases as pantry inventory.

**Shopping category**:
A centrally curated store department where shopping-list items can be found; items without a category appear under Uncategorized.
_Avoid_: Confusing store departments with ingredient types or allowing household-defined categories in the MVP.

**Recipe**:
The frontend domain model for a meal recipe used by recipe discovery, planning, and shopping-list derivation.
_Avoid_: Calling the application model `RecipeDTO` when no separate API mapping exists.

**Meal type**:
A fixed planner label for a meal slot: breakfast, lunch, or dinner.
_Avoid_: Household-defined meal-type labels in the initial scope.

**Planning week**:
A dated Monday-to-Sunday period with its own household meal plan, for the current or immediately upcoming week.
_Avoid_: Treating the planner as one undated, continually overwritten grid or making the week start configurable in the MVP.

**Meal history**:
A record of meal occurrences planned, cooked, skipped, or left unconfirmed by a household over time.
_Avoid_: Treating a planned or unconfirmed meal as proof that it was cooked or eaten.

**Recipe library**:
A household collection of complete recipe details and their attributions, used to plan meals.
_Avoid_: Treating saved links alone as complete recipes when ingredients are needed for shopping-list derivation, or treating household recipes as globally visible by default.

**Recipe ingredient**:
An ingredient belonging to a recipe, with an optional amount, used as the source data for shopping-list items; without an amount, such as salt to taste, it is listed by name only.
_Avoid_: Calling it `RecipeIngredientDTO` unless an explicit API response boundary is introduced.

**Ingredient catalogue item**:
An ingredient in the global catalogue available to every household from the day it joins, used when entering recipes; each ingredient appears once, and names differing only by capitalisation or spacing are the same ingredient.
_Avoid_: Treating the catalogue as private to one household like its recipes, adding a second entry for an ingredient that already exists, or moving its code type to shared types merely because its shape is small or reusable-looking.

**Recipe source**:
Attribution metadata describing where a recipe originated.
_Avoid_: Treating recipe attribution as shared content metadata without another independently sourced content type.

## Relationships

- The **Recipe** feature provides recipe data used by the **Planner** and **Shopping list** features.
- A **Recipe library** belongs to one **Household** by default; sharing recipes across households is a later feature.
- Each account belongs to one **Household** in the MVP; members join through a household invite link.
- Opening a **Household invitation** binds it to the signed-in account; membership begins only after the invite is accepted.
- **Recipes** are private to a **Household**, while the ingredient catalogue is global so a new household does not start from nothing.
- Only the app owner changes the global catalogue. An ingredient a **Household** adds is visible only to that household, and cannot duplicate a global ingredient or one of its own additions.
- When a household's own ingredient is later added to the global catalogue, that household switches to the global one and its **Recipes** keep working.
- Any member can edit or delete any **Recipe** in their **Household**. Edits update the current and upcoming weeks' **Shopping lists** but not past weeks.
- Deleting a **Recipe** removes it from the current and upcoming plans after a warning; past plans keep its name.
- A **Recipe** image is an optional link; image uploads are out of the MVP.
- Signing up never creates a **Household** automatically; an account without one either creates a household or opens an invitation.
- People sign in with Google or with an email address and password; an email address must be confirmed before the account can be used.
- During the private trial anyone can sign in, but only email addresses approved by the app owner can create a **Household**; accepting an invitation needs no approval. An account without a household sees no recipes or ingredients.
- Any member can cancel a pending **Household invitation**, and the invited person can decline it; both end the link. Opening a link does not extend its seven days.
- An account that already belongs to a **Household** must leave it before accepting an invitation to another.
- The person who creates a **Household** is its **Household owner**. Any member can leave, but only the owner can remove someone else. If the owner leaves, the member who joined earliest becomes the owner. A departing member's contributions stay with the **Household**, but open invitations they sent or opened are cancelled; when the last member leaves, the household and all its data are deleted after a clear warning.
- The **Planner** feature stores selected meal IDs by day and meal type for the current and immediately upcoming **Planning week**.
- Past **Planning weeks** remain available as history; a planned meal is not recorded as eaten unless a future explicit action says so.
- Each planned meal occurrence can be marked **Cooked** or **Skipped** for **Meal history**.
- Any **Household** member can mark a meal **Cooked** or **Skipped** from the day it is planned for, and can change that status later, even after it becomes **Unconfirmed**. One status covers the whole household and never changes the **Shopping list**.
- Once a **Planning week** has ended, its meals cannot be added, moved, or removed; only their status can change.
- Meals awaiting review appear in a dismissible home-page reminder that includes marking them all as cooked; there are no email or push reminders in the MVP.
- Removing an accidental planner entry is separate from marking a meal **Skipped** and does not create a history record.
- Past meals without a status are prompted for review; after two weeks they become **Unconfirmed**, remain in history, and no longer count as pending review.
- Each **Planning week** has its own **Shopping list**, derived live from that week's selected **Planner** meals and their **Recipes**; household members share checkoffs, which remain only while every amount on an item's line is unchanged. If a plan change affects a checked item, the editor must acknowledge a modal with “OK” or “View shopping list,” while other members receive a temporary dashboard notice; changes to unchecked items are silent.
- The **Shopping list** uses each **Recipe**'s ingredient quantities as written, and every planned occurrence counts as cooking the full recipe; leftovers and scaling by portion size are later features.
- **Household** members share and can edit the **Recipe library**, **Planner**, and **Shopping list** across their accounts and devices.
- **Shopping list** changes appear live for every **Household** member who has the app open; **Planner** and **Recipe library** changes appear when a member opens or returns to the app. When edits conflict, the last change wins, and a checkoff that cannot be saved visibly reverts.
- A new weekly **Shopping list** includes the **Household**'s recurring shopping items as well as ingredients derived from planned recipes.
- Removing a **Recurring shopping item** from one week's list affects that week only. Changing the recurring item itself updates the current and upcoming lists, except where it was removed for that week.
- When a **Planning week** ends, unticked manual items move to the new current week's list; unticked recipe ingredients do not, and recurring items are already on it. Past lists can be viewed but not changed.
- **Planning weeks** change over at midnight at the end of Sunday, UK time, for every **Household**.
- The **Shopping list** opens grouped by **Shopping category** by default and can be switched to a flat checklist.
- **Shopping categories** represent store departments, not ingredient types. In display order they are: Uncategorized, Fruit & Veg, Meat & Fish, Dairy & Chilled, Bakery & Eggs, Food Cupboard, Frozen, Drinks, and Household & Toiletries.
- Any **Household** member can move an item to another existing **Shopping category**, and that choice is remembered for their household only; only the app owner can add, rename, or reorder categories.
- **Theme** is application-wide presentation state consumed by the application shell and pages.
- **Planner** owns days, meal types, and planner state types; **Recipes** owns recipe and ingredient types; **Shopping list** owns its derived list item type.
- The **Recipe form** owns its current form controls; a control becomes shared UI only after another feature genuinely needs it.
- `stringToTitleCase` is shared presentation formatting because both planner and recipe components consume it; `getMealIds` and `combineIngredients` remain feature-owned helpers.
- Context implementations follow domain ownership; only context access hooks used across features remain in the shared `src/hooks` folder.
- `useShoppingContext` is currently shopping-list-local because its consumers are both inside the shopping-list feature; `useMealPlannerContext`, `useRecipeContext`, and `useThemeContext` are shared access hooks based on their current consumers.
- The shopping list follows the current meal plan, including changes made during a shopping trip; checked state is shared and retained only for items whose amounts are all unchanged; each item shows which recipes need it.
- The frontend uses `Recipe` and `RecipeIngredient` as domain names; API-specific response names are reserved for a future mapping layer if needed.
- `Ingredient` is currently the recipe-owned ingredient catalogue type used by the recipe API and recipe form.
- `Source` is currently recipe-owned because recipes are the only sourced content type.
- `DAYS`, `MEAL_TYPES`, and `defaultPlanner` are planner-owned unless another feature independently needs those concepts.

## Example dialogue

> **Dev:** "The shopping list reads planner and recipe state. Should its context live globally?"
> **Domain expert:** "No. It belongs to the shopping-list feature because it owns the shopping-list rules; the dependencies describe where its input comes from, not who owns it."

## Flagged ambiguities

- Provider placement and domain ownership are currently mixed: `ShoppingListProvider` is composed in the application layout but owns shopping-list behavior. The intended rule is domain ownership, with provider composition handled separately.
