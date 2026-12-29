import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error(
    "Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. See README.md.",
  );
}

// Everything in the frontend is public, so a secret key must never reach it.
if (!publishableKey.startsWith("sb_publishable_")) {
  throw new Error(
    "VITE_SUPABASE_PUBLISHABLE_KEY must be the publishable key, which starts with sb_publishable_.",
  );
}

export const supabase = createClient(url, publishableKey);
