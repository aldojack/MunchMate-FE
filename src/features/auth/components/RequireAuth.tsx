import { Fragment } from "react";
import { Navigate, Outlet, useLocation } from "react-router";

import useAuthContext from "@/hooks/useAuthContext";

import AuthLoading from "./AuthLoading";

import { withNextPath } from "../utils/nextPath";

const RequireAuth = () => {
  const { session, isLoading } = useAuthContext();
  const { pathname, search, hash } = useLocation();

  if (isLoading) return <AuthLoading />;
  if (!session) {
    return (
      <Navigate to={withNextPath("/sign-in", pathname + search + hash)} replace />
    );
  }

  // The key discards everything held in memory if a different account signs in
  return (
    <Fragment key={session.user.id}>
      <Outlet />
    </Fragment>
  );
};

export default RequireAuth;
