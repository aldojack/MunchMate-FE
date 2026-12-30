import { useState } from "react";

import { supabase } from "@/config/supabase";

import { getAuthErrorMessage } from "../utils/authMessages";
import { withNextPath } from "../utils/nextPath";

type ResendConfirmationProps = { email: string; next: string };

const ResendConfirmation = ({ email, next }: ResendConfirmationProps) => {
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const resend = async () => {
    setIsSending(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: window.location.origin + withNextPath("/sign-in", next),
      },
    });
    setResult(error ? getAuthErrorMessage(error) : "A new email is on its way.");
    setIsSending(false);
  };

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={resend}
        disabled={isSending}
        className="font-medium text-primary underline disabled:opacity-60"
      >
        Send the confirmation email again
      </button>
      {result && <p className="mt-1 text-sm">{result}</p>}
    </div>
  );
};

export default ResendConfirmation;
