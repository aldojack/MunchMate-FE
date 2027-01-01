import { Navigate, Outlet, useLocation } from "react-router";

import Loading from "@/components/ui/Loading/Loading";
import useAuthContext from "@/hooks/useAuthContext";

import { getNextPath } from "../utils/nextPath";

/** Wraps the sign-in pages, and sends people on once they are signed in. */
const RequireSignedOut = () => {
  const { session, isLoading } = useAuthContext();
  const { search } = useLocation();

  if (isLoading) return <Loading />;
  if (session) return <Navigate to={getNextPath(search)} replace />;
  return <Outlet />;
};

export default RequireSignedOut;
