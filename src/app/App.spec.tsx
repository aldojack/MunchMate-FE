// @vitest-environment jsdom
import type { Session } from "@supabase/supabase-js";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import App from "./App";

const auth = vi.hoisted(() => ({
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signInWithOAuth: vi.fn(),
  signUp: vi.fn(),
  resend: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("@/config/supabase", () => ({ supabase: { auth } }));
vi.mock("@/features/recipes/api/recipes", () => ({
  getAllRecipes: async () => [],
}));
vi.mock("@/features/planner/pages/Planner", () => ({
  default: () => <h1>Planner page</h1>,
}));
vi.mock("@/features/home/pages/Home", () => ({
  default: () => <h1>Home page</h1>,
}));

const session = { user: { id: "1", email: "sam@example.com" } } as Session;
const ORIGIN = window.location.origin;

let emit: (session: Session | null) => void;

/** Opens the app at an address, optionally before the session is known. */
const open = (address: string, current?: Session | null) => {
  window.history.replaceState(null, "", address);
  render(<App />);
  if (current !== undefined) emit(current);
};

const currentAddress = () =>
  window.location.pathname + window.location.search + window.location.hash;

const fill = async (label: string, value: string) =>
  userEvent.type(screen.getByLabelText(label), value);
const press = async (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));
const heading = (name: string) => screen.findByRole("heading", { name });

beforeEach(() => {
  vi.resetAllMocks();
  auth.onAuthStateChange.mockImplementation((callback) => {
    emit = (next) => act(() => callback("SIGNED_IN", next));
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
  for (const method of [
    auth.signInWithPassword,
    auth.signInWithOAuth,
    auth.signUp,
    auth.resend,
    auth.resetPasswordForEmail,
    auth.updateUser,
  ]) {
    method.mockResolvedValue({ error: null });
  }
});

afterEach(cleanup);

describe("pages that need sign-in", () => {
  it.each(["/", "/planner", "/recipes", "/recipes/add", "/recipe/3", "/nope"])(
    "sends a signed-out visitor from %s to sign in",
    async (path) => {
      open(path, null);

      expect(await heading("Sign in")).toBeTruthy();
      expect(window.location.pathname).toBe("/sign-in");
    },
  );

  it("returns to the page that was asked for after signing in", async () => {
    open("/planner?week=next", null);
    await fill("Email", "sam@example.com");
    await fill("Password", "correct horse");
    await press("Sign in");

    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: "sam@example.com",
      password: "correct horse",
    });
    emit(session);

    expect(await heading("Planner page")).toBeTruthy();
    expect(currentAddress()).toBe("/planner?week=next");
  });

  it("waits for the saved session instead of showing sign-in", async () => {
    open("/planner");
    expect(window.location.pathname).toBe("/planner");
    expect(screen.queryByRole("heading")).toBeNull();

    emit(session);
    expect(await heading("Planner page")).toBeTruthy();
  });

  it("goes back to sign in after signing out", async () => {
    auth.signOut.mockImplementation(async () => {
      emit(null);
      return { error: null };
    });
    open("/planner", session);
    await press("Sign out");

    expect(await heading("Sign in")).toBeTruthy();
  });
});

describe("sign in", () => {
  it("keeps the email address and explains a wrong password", async () => {
    auth.signInWithPassword.mockResolvedValue({
      error: { code: "invalid_credentials" },
    });
    open("/sign-in", null);
    await fill("Email", "sam@example.com");
    await fill("Password", "wrong");
    await press("Sign in");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "incorrect",
    );
    expect(screen.getByLabelText<HTMLInputElement>("Email").value).toBe(
      "sam@example.com",
    );
  });

  it("offers a new confirmation email to an unconfirmed account", async () => {
    auth.signInWithPassword.mockResolvedValue({
      error: { code: "email_not_confirmed" },
    });
    open("/sign-in?next=/planner", null);
    await fill("Email", "sam@example.com");
    await fill("Password", "correct horse");
    await press("Sign in");
    await press("Send the confirmation email again");

    expect(auth.resend).toHaveBeenCalledWith({
      type: "signup",
      email: "sam@example.com",
      options: { emailRedirectTo: `${ORIGIN}/sign-in?next=/planner` },
    });
  });

  it("brings Google sign-in back to the page that was asked for", async () => {
    open("/planner", null);
    await press("Continue with Google");

    expect(auth.signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: "google",
        options: expect.objectContaining({
          redirectTo: `${ORIGIN}/sign-in?next=/planner`,
        }),
      }),
    );
  });

  it.each([
    ["#error=access_denied&error_code=otp_expired", "expired"],
    ["?error=access_denied#error=access_denied", "not completed"],
  ])("explains a failed return to %s", async (address, message) => {
    open(`/sign-in${address}`, null);

    expect((await screen.findByRole("alert")).textContent).toContain(message);
  });
});

describe("sign up", () => {
  it("asks for the address to be confirmed, then returns to the page", async () => {
    open("/sign-up?next=/planner", null);
    await fill("Email", "sam@example.com");
    await fill("Password", "correct horse");
    await press("Create account");

    expect(await heading("Check your email")).toBeTruthy();
    expect(auth.signUp).toHaveBeenCalledWith({
      email: "sam@example.com",
      password: "correct horse",
      options: { emailRedirectTo: `${ORIGIN}/sign-in?next=/planner` },
    });
  });

  it("keeps the form when signing up fails", async () => {
    auth.signUp.mockResolvedValue({
      error: { code: "over_email_send_rate_limit" },
    });
    open("/sign-up", null);
    await fill("Email", "sam@example.com");
    await fill("Password", "correct horse");
    await press("Create account");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Too many emails",
    );
    expect(screen.getByLabelText<HTMLInputElement>("Email").value).toBe(
      "sam@example.com",
    );
  });
});

describe("password reset", () => {
  it("sends a link to the page for choosing a new password", async () => {
    open("/forgot-password", null);
    await fill("Email", "sam@example.com");
    await press("Send reset link");

    expect(await screen.findByRole("status")).toBeTruthy();
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("sam@example.com", {
      redirectTo: `${ORIGIN}/reset-password`,
    });
  });

  it("saves the new password, then opens the home page", async () => {
    open("/reset-password", session);
    await fill("New password", "correct horse");
    await press("Save password");

    expect(auth.updateUser).toHaveBeenCalledWith({ password: "correct horse" });
    expect(await heading("Home page")).toBeTruthy();
  });

  it("offers a new link when the old one has expired", async () => {
    open("/reset-password#error=access_denied&error_code=otp_expired", null);

    expect((await screen.findByRole("alert")).textContent).toContain("expired");
    expect(screen.getByText("Send a new reset link")).toBeTruthy();
  });
});
