// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";

import AcceptInvite from "./AcceptInvite";

const api = vi.hoisted(() => ({
  openInvitation: vi.fn(),
  acceptInvitation: vi.fn(),
  declineInvitation: vi.fn(),
}));

vi.mock("../api/invitations", () => api);
vi.mock("@/hooks/useAuthContext", () => ({
  default: () => ({ session: { user: { id: "1", email: "cat@example.com" } } }),
}));

const invitation = {
  status: "open",
  invitedBy: "Ana",
  expiresAt: "2027-01-08T15:00:00Z",
  displayName: "",
  inOtherHousehold: false,
};

const open = () =>
  render(
    <MemoryRouter initialEntries={["/invite/abc"]}>
      <Routes>
        <Route path="/invite/:token" element={<AcceptInvite />} />
        <Route path="/household" element={<h1>Household page</h1>} />
      </Routes>
    </MemoryRouter>,
  );
const press = async (name: string) =>
  userEvent.click(await screen.findByRole("button", { name }));
const nameField = () => screen.findByLabelText<HTMLInputElement>("Your name");

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  api.openInvitation.mockResolvedValue(invitation);
  api.acceptInvitation.mockResolvedValue(true);
});

afterEach(cleanup);

describe("accepting an invite", () => {
  it("says who sent it and how long it lasts, without answering it", async () => {
    open();

    expect(await screen.findByText(/^Ana has invited you/)).toBeTruthy();
    expect(screen.getByText(/Friday,? 8 January/)).toBeTruthy();
    expect(api.openInvitation).toHaveBeenCalledWith("abc");
    expect(api.acceptInvitation).not.toHaveBeenCalled();
  });

  it("joins with the name that was entered", async () => {
    open();
    await userEvent.type(await nameField(), " Cat ");
    await press("Accept");

    expect(api.acceptInvitation).toHaveBeenCalledWith("abc", "Cat");
    expect(
      await screen.findByRole("heading", { name: "Household page" }),
    ).toBeTruthy();
  });

  it("fills in the name from Google", async () => {
    api.openInvitation.mockResolvedValue({
      ...invitation,
      displayName: "Cat Smith",
    });
    open();

    expect((await nameField()).value).toBe("Cat Smith");
  });

  it("does not accept a name made of spaces", async () => {
    open();
    await userEvent.type(await nameField(), "   ");
    await press("Accept");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Enter your name",
    );
    expect(api.acceptInvitation).not.toHaveBeenCalled();
  });

  it("keeps the name when accepting fails", async () => {
    api.acceptInvitation.mockRejectedValue(new Error("offline"));
    open();
    await userEvent.type(await nameField(), "Cat");
    await press("Accept");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "not joined",
    );
    expect((await nameField()).value).toBe("Cat");
  });

  it("shows an invite that was cancelled while the page was open", async () => {
    api.openInvitation
      .mockResolvedValueOnce(invitation)
      .mockResolvedValue({ status: "cancelled" });
    api.acceptInvitation.mockResolvedValue(false);
    open();
    await userEvent.type(await nameField(), "Cat");
    await press("Accept");

    expect(await screen.findByText(/was cancelled/)).toBeTruthy();
  });

  it("can be declined without giving a name", async () => {
    api.openInvitation
      .mockResolvedValueOnce(invitation)
      .mockResolvedValue({ status: "declined" });
    open();
    await press("Decline");

    expect(api.declineInvitation).toHaveBeenCalledWith("abc");
    expect(await screen.findByText(/was declined/)).toBeTruthy();
  });

  it("does not let someone in another household accept", async () => {
    api.openInvitation.mockResolvedValue({
      ...invitation,
      inOtherHousehold: true,
    });
    open();

    expect(await screen.findByText(/must leave it/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Accept" })).toBeNull();
    expect(screen.getByRole("button", { name: "Decline" })).toBeTruthy();
  });

  it.each([
    ["member", /already belong to this household/],
    ["taken", /different account/],
    ["used", /already been used/],
    ["declined", /was declined/],
    ["cancelled", /was cancelled/],
    ["expired", /has expired/],
    ["not-found", /not valid/],
  ])("explains an invite that is %s", async (status, message) => {
    api.openInvitation.mockResolvedValue({ status });
    open();

    expect(await screen.findByText(message)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Accept" })).toBeNull();
  });

  it("offers another try when the invite cannot be opened", async () => {
    api.openInvitation.mockRejectedValueOnce(new Error("offline"));
    open();
    await press("Try again");

    expect(await nameField()).toBeTruthy();
  });
});
