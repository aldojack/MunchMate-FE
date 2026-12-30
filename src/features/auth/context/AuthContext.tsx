import type { Session } from "@supabase/supabase-js";
import { type ReactNode, createContext, useEffect, useState } from "react";

import { supabase } from "@/config/supabase";

type AuthContextType = {
  session: Session | null;
  /** True until the saved session, or the one in an email link, has been read. */
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<AuthContextType>({
    session: null,
    isLoading: true,
  });

  useEffect(() => {
    // Supabase always sends one event on subscribing, with the current session
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ session, isLoading: false });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
};

export default AuthContext;
