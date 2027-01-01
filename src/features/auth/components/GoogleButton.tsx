import { useState } from "react";

import Message from "@/components/ui/Message/Message";
import { supabase } from "@/config/supabase";

import { getAuthErrorMessage } from "../utils/authMessages";
import { withNextPath } from "../utils/nextPath";

const GoogleButton = ({ next }: { next: string }) => {
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + withNextPath("/sign-in", next),
        // Without this, Google silently reuses the last account on a shared device
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) setError(getAuthErrorMessage(error));
  };

  return (
    <>
      <button
        type="button"
        onClick={signIn}
        className="w-full rounded-lg border-2 border-primary px-4 py-2 font-medium text-text transition hover:bg-primary/10"
      >
        Continue with Google
      </button>
      {error && <Message tone="error">{error}</Message>}
      <p className="text-center text-sm text-text/70">or use your email</p>
    </>
  );
};

export default GoogleButton;
