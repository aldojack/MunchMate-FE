import type { ReactNode } from "react";

import { MealPlannerProvider } from "@/features/planner/context/MealPlannerContext";
import { RecipeProvider } from "@/features/recipes/context/RecipeContext";
import { ShoppingListProvider } from "@/features/shopping-list/context/ShoppingListContext";

/** Data that is only loaded for a member of a household. */
const SignedInProviders = ({ children }: { children: ReactNode }) => (
  <RecipeProvider>
    <MealPlannerProvider>
      <ShoppingListProvider>{children}</ShoppingListProvider>
    </MealPlannerProvider>
  </RecipeProvider>
);

export default SignedInProviders;
