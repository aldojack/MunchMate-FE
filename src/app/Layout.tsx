import { Outlet } from "react-router";

import ShoppingListDrawer from "@/features/shopping-list/components/ShoppingListDrawer";
import ShoppingListFab from "@/features/shopping-list/components/ShoppingListFab";

import Header from "./Header/Header";
import SignedInProviders from "./providers/SignedInProviders";

const Layout = () => {
  return (
    <SignedInProviders>
      <div className="bg-background text-text min-h-dvh">
        <Header />
        <Outlet />
        <ShoppingListDrawer />
        <ShoppingListFab />
      </div>
    </SignedInProviders>
  );
};

export default Layout;
