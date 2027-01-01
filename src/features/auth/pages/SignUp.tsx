import { type FormEvent, useState } from "react";
import { Link, useLocation } from "react-router";

import Button from "@/components/ui/Button/Button";
import FormField from "@/components/ui/FormField/FormField";
import Message from "@/components/ui/Message/Message";
import PageCard from "@/components/ui/PageCard/PageCard";
import { supabase } from "@/config/supabase";

import GoogleButton from "../components/GoogleButton";
import ResendConfirmation from "../components/ResendConfirmation";
import { getAuthErrorMessage, MIN_PASSWORD_LENGTH } from "../utils/authMessages";
import { getNextPath, withNextPath } from "../utils/nextPath";

const SignUp = () => {
  const { search } = useLocation();
  const next = getNextPath(search);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin + withNextPath("/sign-in", next),
      },
    });
    if (error) setError(getAuthErrorMessage(error));
    else setIsSent(true);
    setIsSubmitting(false);
  };

  if (isSent) {
    // Supabase does not say when an address already has an account, so that
    // nobody can use this form to find out who does. The wording covers both.
    return (
      <PageCard title="Check your email">
        <Message>
          If {email} is new to MunchMate, a link to confirm it is on its way.
          Open the link to finish signing up. Check your spam folder if it does
          not arrive.
          <ResendConfirmation email={email} next={next} />
        </Message>
        <p className="text-text">
          Already have an account?{" "}
          <Link
            to={withNextPath("/sign-in", next)}
            className="text-primary underline"
          >
            Sign in
          </Link>{" "}
          or{" "}
          <Link to="/forgot-password" className="text-primary underline">
            reset your password
          </Link>{" "}
          instead.
        </p>
      </PageCard>
    );
  }

  return (
    <PageCard title="Create an account">
      <GoogleButton next={next} />
      {error && <Message tone="error">{error}</Message>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          hint={`At least ${MIN_PASSWORD_LENGTH} characters`}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button
          name={isSubmitting ? "Creating account…" : "Create account"}
          type="submit"
          disabled={isSubmitting}
        />
      </form>
      <p className="text-text">
        Already have an account?{" "}
        <Link
          to={withNextPath("/sign-in", next)}
          className="text-primary underline"
        >
          Sign in
        </Link>
      </p>
    </PageCard>
  );
};

export default SignUp;
