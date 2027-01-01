import { type FormEvent, useState } from "react";
import { Link } from "react-router";

import Button from "@/components/ui/Button/Button";
import FormField from "@/components/ui/FormField/FormField";
import Message from "@/components/ui/Message/Message";
import PageCard from "@/components/ui/PageCard/PageCard";
import { supabase } from "@/config/supabase";

import { getAuthErrorMessage } from "../utils/authMessages";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setIsSent(false);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) setError(getAuthErrorMessage(error));
    else setIsSent(true);
    setIsSubmitting(false);
  };

  return (
    <PageCard title="Reset your password">
      {error && <Message tone="error">{error}</Message>}
      {isSent && (
        <Message>
          If {email} has an account, a link to choose a new password is on its
          way. Check your spam folder if it does not arrive.
        </Message>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setIsSent(false);
          }}
        />
        <Button
          name={isSubmitting ? "Sending…" : "Send reset link"}
          type="submit"
          disabled={isSubmitting}
        />
      </form>
      <Link to="/sign-in" className="text-primary underline">
        Back to sign in
      </Link>
    </PageCard>
  );
};

export default ForgotPassword;
