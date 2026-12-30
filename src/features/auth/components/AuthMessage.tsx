import type { ReactNode } from "react";

type AuthMessageProps = {
  tone?: "error" | "info";
  children: ReactNode;
};

const AuthMessage = ({ tone = "info", children }: AuthMessageProps) => (
  <div
    role={tone === "error" ? "alert" : "status"}
    className={`rounded-lg border p-3 text-text ${
      tone === "error"
        ? "border-secondary bg-secondary/10"
        : "border-primary bg-primary/10"
    }`}
  >
    {children}
  </div>
);

export default AuthMessage;
