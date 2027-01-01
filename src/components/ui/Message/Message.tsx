import type { ReactNode } from "react";

type MessageProps = {
  tone?: "error" | "info";
  children: ReactNode;
};

const Message = ({ tone = "info", children }: MessageProps) => (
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

export default Message;
