import { Outlet } from "react-router";

import Header from "./Header/Header";

/** For pages that work signed out, which have no recipes, plans, or lists. */
const AuthLayout = () => (
  <div className="bg-background text-text min-h-dvh">
    <Header />
    <Outlet />
  </div>
);

export default AuthLayout;
