// @vitest-environment jsdom
import {
  acceptInvitation,
  cancelInvitation,
  createInvitation,
  declineInvitation,
  getSentInvitations,
  openInvitation,
} from "./invitations";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));

vi.mock("@/config/supabase", () => ({ supabase: { rpc } }));

const answer = (data: unknown) => rpc.mockResolvedValue({ data, error: null });

beforeEach(() => {
  rpc.mockReset();
});

describe("invitations", () => {
  it("builds a link to the invite page", async () => {
    answer({ id: "i", token: "abc" });
    expect(await createInvitation()).toEqual({
      id: "i",
      link: `${window.location.origin}/invite/abc`,
    });
  });

  it("lists the household's invites", async () => {
    answer([
      {
        id: "i",
        status: "opened",
        invited_name: "Cat",
        invited_is_me: false,
        sender_name: "Ana",
        sender_is_me: true,
        created_at: "a",
        expires_at: "b",
      },
    ]);
    expect(await getSentInvitations()).toEqual([
      {
        id: "i",
        status: "opened",
        invitedName: "Cat",
        invitedIsMe: false,
        senderName: "Ana",
        senderIsMe: true,
        createdAt: "a",
        expiresAt: "b",
      },
    ]);
  });

  it("describes an invite that can be answered", async () => {
    answer({
      status: "open",
      invited_by: "Ana",
      expires_at: "b",
      display_name: null,
      in_other_household: false,
    });
    expect(await openInvitation("abc")).toEqual({
      status: "open",
      invitedBy: "Ana",
      expiresAt: "b",
      displayName: "",
      inOtherHousehold: false,
    });
    expect(rpc).toHaveBeenCalledWith("open_invitation", { token: "abc" });
  });

  it("passes on why an invite cannot be answered", async () => {
    answer({ status: "expired" });
    expect(await openInvitation("abc")).toEqual({ status: "expired" });
  });

  it.each([
    ["accepted", true],
    ["cancelled", false],
    ["in-other-household", false],
  ])("treats the answer %s to accepting as %s", async (data, accepted) => {
    answer(data);
    expect(await acceptInvitation("abc", "Cat")).toBe(accepted);
    expect(rpc).toHaveBeenCalledWith("accept_invitation", {
      token: "abc",
      display_name: "Cat",
    });
  });

  it.each([
    ["create", () => createInvitation()],
    ["list", () => getSentInvitations()],
    ["cancel", () => cancelInvitation("i")],
    ["open", () => openInvitation("abc")],
    ["accept", () => acceptInvitation("abc", "Cat")],
    ["decline", () => declineInvitation("abc")],
  ])("fails when the database cannot %s", async (_, request) => {
    rpc.mockResolvedValue({ data: null, error: new Error("offline") });
    await expect(request()).rejects.toThrow("offline");
  });
});
