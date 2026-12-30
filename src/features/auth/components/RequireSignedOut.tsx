import { Navigate, Outlet, useLocation } from "react-router";

import useAuthContext from "@/hooks/useAuthContext";

import AuthLoading from "./AuthLoading";

import { getNextPath } from "../utils/nextPath";

/** Wraps the sign-in pages, and sends people on once they are signed in. */
const RequireSignedOut = () => {
  const { session, isLoading } = useAuthContext();
  const { search } = useLocation();

  if (isLoading) return <AuthLoading />;
  if (session) return <Navigate to={getNextPath(search)} replace />;
  return <Outlet />;
};

export default RequireSignedOut;
