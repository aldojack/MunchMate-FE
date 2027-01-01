import { type FormEvent, useState } from "react";
import { Link, useLocation } from "react-router";

import Button from "@/components/ui/Button/Button";
import FormField from "@/components/ui/FormField/FormField";
import Message from "@/components/ui/Message/Message";
import PageCard from "@/components/ui/PageCard/PageCard";
import { supabase } from "@/config/supabase";

import GoogleButton from "../components/GoogleButton";
import ResendConfirmation from "../components/ResendConfirmation";
import {
  getAuthErrorMessage,
  getRedirectErrorMessage,
} from "../utils/authMessages";
import { getNextPath, withNextPath } from "../utils/nextPath";

const Login = () => {
  const { search, hash } = useLocation();
  const next = getNextPath(search);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(() =>
    getRedirectErrorMessage(search, hash),
  );
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setUnconfirmedEmail(null);

    // RequireSignedOut moves on to the next page once the session arrives
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setError(getAuthErrorMessage(error));
      if (error.code === "email_not_confirmed") setUnconfirmedEmail(email);
    }
    setIsSubmitting(false);
  };

  return (
    <PageCard title="Sign in">
      {error && (
        <Message tone="error">
          {error}
          {unconfirmedEmail && (
            <ResendConfirmation email={unconfirmedEmail} next={next} />
          )}
        </Message>
      )}
      <GoogleButton next={next} />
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
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button
          name={isSubmitting ? "Signing in…" : "Sign in"}
          type="submit"
          disabled={isSubmitting}
        />
      </form>
      <div className="flex flex-col gap-2 text-text">
        <Link to="/forgot-password" className="text-primary underline">
          Forgotten your password?
        </Link>
        <p>
          New to MunchMate?{" "}
          <Link
            to={withNextPath("/sign-up", next)}
            className="text-primary underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </PageCard>
  );
};

export default Login;
