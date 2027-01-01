import { Outlet } from "react-router";

import Header from "./Header/Header";

type AuthLayoutProps = { showPageLinks?: boolean };

/** For pages that work without a household, which have no recipes, plans, or lists. */
const AuthLayout = ({ showPageLinks }: AuthLayoutProps) => (
  <div className="bg-background text-text min-h-dvh">
    <Header showPageLinks={showPageLinks} />
    <Outlet />
  </div>
);

export default AuthLayout;
