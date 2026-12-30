import type { AuthError } from "@supabase/supabase-js";

export const MIN_PASSWORD_LENGTH = 8;

const messages: Record<string, string> = {
  invalid_credentials: "That email address or password is incorrect.",
  email_not_confirmed: "Confirm your email address before signing in.",
  weak_password: `Choose a stronger password with at least ${MIN_PASSWORD_LENGTH} characters.`,
  same_password: "Choose a password that is different from your current one.",
  email_address_invalid: "Enter a valid email address.",
  over_email_send_rate_limit:
    "Too many emails have been sent. Wait a while, then try again.",
  over_request_rate_limit: "Too many attempts. Wait a few minutes, then try again.",
};

export const getAuthErrorMessage = (error: AuthError): string =>
  messages[error.code ?? ""] ??
  "Something went wrong. Check your connection and try again.";

/**
 * Explains a failed email link or Google sign-in. Supabase reports these in the
 * address it returns to, in the query, the hash, or both.
 */
export const getRedirectErrorMessage = (
  search: string,
  hash: string,
): string | null => {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ""));
  const read = (name: string) => fragment.get(name) ?? query.get(name);

  if (!read("error") && !read("error_code")) return null;
  if (read("error_code") === "otp_expired") {
    return "That link has expired or has already been used.";
  }
  return "Sign-in was not completed. Please try again.";
};
