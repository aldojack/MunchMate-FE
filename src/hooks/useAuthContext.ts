import { useContext } from "react";

import AuthContext from "@/features/auth/context/AuthContext";

const useAuthContext = () => {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("useAuthContext must be used within AuthProvider");
  }
  return auth;
};

export default useAuthContext;
