import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router";

import Button from "@/components/ui/Button/Button";
import { supabase } from "@/config/supabase";
import useAuthContext from "@/hooks/useAuthContext";

import AuthCard from "../components/AuthCard";
import AuthField from "../components/AuthField";
import AuthLoading from "../components/AuthLoading";
import AuthMessage from "../components/AuthMessage";
import { getAuthErrorMessage, MIN_PASSWORD_LENGTH } from "../utils/authMessages";

/** Opened from the reset email, whose link signs the person in. */
const ResetPassword = () => {
  const { session, isLoading } = useAuthContext();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setError(getAuthErrorMessage(error));
      setIsSubmitting(false);
      return;
    }
    navigate("/", { replace: true });
  };

  if (isLoading) return <AuthLoading />;

  if (!session) {
    return (
      <AuthCard title="Choose a new password">
        <AuthMessage tone="error">
          That link has expired or has already been used.
        </AuthMessage>
        <Link to="/forgot-password" className="text-primary underline">
          Send a new reset link
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password">
      <p className="text-text">For {session.user.email}</p>
      {error && <AuthMessage tone="error">{error}</AuthMessage>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <AuthField
          id="password"
          label="New password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          hint={`At least ${MIN_PASSWORD_LENGTH} characters`}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button
          name={isSubmitting ? "Saving…" : "Save password"}
          type="submit"
          disabled={isSubmitting}
        />
      </form>
    </AuthCard>
  );
};

export default ResetPassword;
