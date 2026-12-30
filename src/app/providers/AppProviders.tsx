import type { ReactNode } from "react";

import { AuthProvider } from "@/features/auth/context/AuthContext";

import { ThemeProvider } from "./ThemeContext";

const AppProviders = ({ children }: { children: ReactNode }) => (
  <ThemeProvider>
    <AuthProvider>{children}</AuthProvider>
  </ThemeProvider>
);

export default AppProviders;
