// @vitest-environment jsdom
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Household from "./Household";

import RecheckHouseholdContext from "../context/RecheckHouseholdContext";

const api = vi.hoisted(() => ({
  getSentInvitations: vi.fn(),
  createInvitation: vi.fn(),
  cancelInvitation: vi.fn(),
  getMembers: vi.fn(),
  saveDisplayName: vi.fn(),
  leaveHousehold: vi.fn(),
  removeMember: vi.fn(),
}));

vi.mock("../api/invitations", () => api);
vi.mock("../api/members", () => api);
vi.mock("@/hooks/useAuthContext", () => ({
  default: () => ({ session: { user: { id: "1" } } }),
}));

const LINK = "https://example.com/invite/abc";
const member = (id: string, displayName: string, isOwner = false) => ({
  id,
  displayName,
  joinedAt: "2027-01-01T15:00:00Z",
  isOwner,
});
const invite = (status: string, invitedName: string | null = null) => ({
  id: status,
  status,
  invitedName,
  invitedIsMe: false,
  senderName: "Ana",
  senderIsMe: true,
  createdAt: "2027-01-01T15:00:00Z",
  expiresAt: "2027-01-08T15:00:00Z",
});

const press = async (name: string | RegExp) =>
  userEvent.click(await screen.findByRole("button", { name }));
const nameField = () => screen.findByLabelText<HTMLInputElement>("Your name");

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  api.getMembers.mockResolvedValue([
    member("1", "Ana", true),
    member("2", "Ben"),
  ]);
  api.getSentInvitations.mockResolvedValue([]);
  api.createInvitation.mockResolvedValue({ id: "awaiting", link: LINK });
});

afterEach(cleanup);

describe("household page", () => {
  it("lists the members", async () => {
    render(<Household />);

    const ana = within(await screen.findByRole("row", { name: /^Ana ?\(you\)/ }));
    expect(ana.getByText("Owner")).toBeTruthy();
    expect(ana.getByText("1 January 2027")).toBeTruthy();
    const ben = within(screen.getByRole("row", { name: /^Ben/ }));
    expect(ben.queryByText("Owner")).toBeNull();
  });

  it("offers another try when it cannot be loaded", async () => {
    api.getMembers.mockRejectedValueOnce(new Error("offline"));
    render(<Household />);
    await press("Try again");

    expect(await screen.findByText("Ben")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("changing your name", () => {
  it("saves the name and updates the list", async () => {
    render(<Household />);
    await userEvent.clear(await nameField());
    await userEvent.type(await nameField(), " Anna ");
    api.getMembers.mockResolvedValue([member("1", "Anna")]);
    await press("Save name");

    expect(api.saveDisplayName).toHaveBeenCalledWith("Anna");
    expect(await screen.findByRole("row", { name: /^Anna ?\(you\)/ })).toBeTruthy();
    expect(screen.getByText("Name saved")).toBeTruthy();
  });

  it("can only be saved after it has been edited", async () => {
    render(<Household />);
    const save = await screen.findByRole<HTMLButtonElement>("button", {
      name: "Save name",
    });
    expect(save.disabled).toBe(true);

    await userEvent.type(await nameField(), "b");
    expect(save.disabled).toBe(false);
    await userEvent.type(await nameField(), "{Backspace}");
    expect(save.disabled).toBe(true);

    await userEvent.type(await nameField(), "b");
    await press("Save name");
    await screen.findByText("Name saved");
    expect(save.disabled).toBe(true);
  });

  it("hides the saved message after a few seconds", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      render(<Household />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.type(await nameField(), "b");
      await user.click(screen.getByRole("button", { name: "Save name" }));
      expect(await screen.findByText("Name saved")).toBeTruthy();

      act(() => vi.advanceTimersByTime(3000));
      act(() => vi.advanceTimersByTime(1000)); // Fading out
      expect(screen.queryByText("Name saved")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps what was typed when saving fails", async () => {
    api.saveDisplayName.mockRejectedValue(new Error("offline"));
    render(<Household />);
    await userEvent.type(await nameField(), "bel");
    await press("Save name");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "not saved",
    );
    expect((await nameField()).value).toBe("Anabel");
  });
});

describe("invites", () => {
  it("shows the status of each one, and only offers to cancel open ones", async () => {
    api.getSentInvitations.mockResolvedValue([
      invite("awaiting"),
      invite("opened", "Cat"),
      invite("accepted", "Ben"),
      invite("declined", null),
      invite("cancelled"),
      invite("expired"),
    ]);
    render(<Household />);

    for (const text of [
      /^Awaiting/,
      "Opened by Cat",
      "Accepted by Ben",
      "Declined by someone who has not given a name",
      "Cancelled",
      "Expired",
    ]) {
      expect(await screen.findByText(text)).toBeTruthy();
    }
    expect(screen.getAllByRole("button", { name: /^Cancel/ })).toHaveLength(2);
  });

  it("tells the person who was invited who invited them", async () => {
    api.getSentInvitations.mockResolvedValue([
      {
        ...invite("accepted", "Ana"),
        invitedIsMe: true,
        senderName: "Ben",
        senderIsMe: false,
      },
    ]);
    render(<Household />);

    expect(await screen.findByText("Invited by Ben")).toBeTruthy();
    expect(screen.queryByText(/^Accepted by/)).toBeNull();
  });

  it("says who created each invite", async () => {
    api.getSentInvitations.mockResolvedValue([
      invite("awaiting"),
      { ...invite("opened", "Cat"), senderName: "Ben", senderIsMe: false },
    ]);
    render(<Household />);

    expect(await screen.findByText(/^Created .* by you$/)).toBeTruthy();
    expect(screen.getByText(/^Created .* by Ben$/)).toBeTruthy();
  });

  it("creates a link that can be copied", async () => {
    const user = userEvent.setup();
    render(<Household />);
    await user.click(
      await screen.findByRole("button", { name: "Create invite link" }),
    );

    expect(
      (await screen.findByLabelText<HTMLInputElement>("Invite link")).value,
    ).toBe(LINK);
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(await screen.findByText("Link copied.")).toBeTruthy();
    expect(await navigator.clipboard.readText()).toBe(LINK);
  });

  it("hides the link once its invite is cancelled", async () => {
    api.cancelInvitation.mockResolvedValue(true);
    render(<Household />);
    await screen.findByText("Ben");
    api.getSentInvitations.mockResolvedValue([invite("awaiting")]);
    await press("Create invite link");
    await screen.findByLabelText("Invite link");
    api.getSentInvitations.mockResolvedValue([invite("cancelled")]);
    await press(/^Cancel invite/);

    expect(api.cancelInvitation).toHaveBeenCalledWith("awaiting");
    expect(await screen.findByText("Cancelled")).toBeTruthy();
    expect(screen.queryByLabelText("Invite link")).toBeNull();
  });

  it("says so when an invite was accepted before it could be cancelled", async () => {
    api.getSentInvitations.mockResolvedValueOnce([invite("opened", "Cat")]);
    api.getSentInvitations.mockResolvedValue([invite("accepted", "Cat")]);
    api.cancelInvitation.mockResolvedValue(false);
    render(<Household />);
    await press(/^Cancel invite/);

    expect((await screen.findByRole("alert")).textContent).toContain(
      "no longer be cancelled",
    );
    expect(await screen.findByText("Accepted by Cat")).toBeTruthy();
  });

  it("explains when an invite cannot be created", async () => {
    api.createInvitation.mockRejectedValue(new Error("offline"));
    render(<Household />);
    await press("Create invite link");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "not created",
    );
  });
});

describe("removing a member", () => {
  it("is only offered to the owner, and not for themselves", async () => {
    render(<Household />);
    await screen.findByRole("button", { name: "Remove Ben" });
    expect(screen.getAllByRole("button", { name: /^Remove/ })).toHaveLength(1);
    cleanup();

    api.getMembers.mockResolvedValue([
      member("1", "Ana"),
      member("2", "Ben", true),
    ]);
    render(<Household />);
    await screen.findByText("Ben");
    expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();
  });

  it("warns first, and does nothing when cancelled", async () => {
    render(<Household />);
    await press("Remove Ben");
    expect(
      await screen.findByRole("dialog", { name: "Remove Ben?" }),
    ).toBeTruthy();
    await press("Cancel");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.removeMember).not.toHaveBeenCalled();
  });

  it("removes them and updates the list", async () => {
    render(<Household />);
    await press("Remove Ben");
    api.getMembers.mockResolvedValue([member("1", "Ana", true)]);
    await press("Remove");

    expect(api.removeMember).toHaveBeenCalledWith("2");
    await waitFor(() => expect(screen.queryByText("Ben")).toBeNull());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps the warning open when it fails", async () => {
    api.removeMember.mockRejectedValue(new Error("offline"));
    render(<Household />);
    await press("Remove Ben");
    await press("Remove");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Ben was not removed",
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("leaving", () => {
  const recheck = vi.fn();
  const open = () =>
    render(
      <RecheckHouseholdContext.Provider value={recheck}>
        <Household />
      </RecheckHouseholdContext.Provider>,
    );

  it("says who becomes the owner, then leaves", async () => {
    api.leaveHousehold.mockResolvedValue(true);
    open();
    await press("Leave household");
    expect(await screen.findByText("Ben will become the owner.")).toBeTruthy();
    expect(recheck).not.toHaveBeenCalled();
    await press("Leave");

    expect(api.leaveHousehold).toHaveBeenCalledWith({ deleteIfLast: false });
    expect(recheck).toHaveBeenCalledOnce();
  });

  it("does not mention the owner to other members", async () => {
    api.getMembers.mockResolvedValue([
      member("2", "Ben", true),
      member("1", "Ana"),
    ]);
    open();
    await press("Leave household");

    await screen.findByRole("dialog", { name: "Leave this household?" });
    expect(screen.queryByText(/become the owner/)).toBeNull();
  });

  it("warns the last member that everything is deleted", async () => {
    api.getMembers.mockResolvedValue([member("1", "Ana", true)]);
    api.leaveHousehold.mockResolvedValue(true);
    open();
    await press("Leave household");
    expect(await screen.findByText(/all its data will be deleted/)).toBeTruthy();
    expect(api.leaveHousehold).not.toHaveBeenCalled();
    await press("Leave and delete");

    expect(api.leaveHousehold).toHaveBeenCalledWith({ deleteIfLast: true });
    expect(recheck).toHaveBeenCalledOnce();
  });

  it("warns again when everyone else left in the meantime", async () => {
    api.leaveHousehold.mockResolvedValueOnce(false).mockResolvedValue(true);
    open();
    await press("Leave household");
    await press("Leave");
    expect(await screen.findByText(/all its data will be deleted/)).toBeTruthy();
    expect(recheck).not.toHaveBeenCalled();
    await press("Leave and delete");

    expect(api.leaveHousehold).toHaveBeenLastCalledWith({ deleteIfLast: true });
    expect(recheck).toHaveBeenCalledOnce();
  });

  it("stays when leaving fails", async () => {
    api.leaveHousehold.mockRejectedValue(new Error("offline"));
    open();
    await press("Leave household");
    await press("Leave");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "You have not left",
    );
    expect(recheck).not.toHaveBeenCalled();
  });

  it("notices when they have been removed by someone else", async () => {
    api.getMembers.mockResolvedValue([]);
    open();

    await waitFor(() => expect(recheck).toHaveBeenCalledOnce());
  });
});
