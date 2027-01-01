import { getMembers, leaveHousehold, removeMember } from "./members";

const { order, rpc } = vi.hoisted(() => ({ order: vi.fn(), rpc: vi.fn() }));

vi.mock("@/config/supabase", () => ({
  supabase: { from: () => ({ select: () => ({ order }) }), rpc },
}));

const answer = (result: unknown) =>
  order.mockReturnValue({ overrideTypes: async () => result });

describe("getMembers", () => {
  it("says who the owner is", async () => {
    answer({
      data: [
        { user_id: "1", joined_at: "a", is_owner: false, profiles: { display_name: "Ana" } },
        { user_id: "2", joined_at: "b", is_owner: true, profiles: { display_name: "Ben" } },
      ],
      error: null,
    });

    expect(await getMembers()).toEqual([
      { id: "1", displayName: "Ana", joinedAt: "a", isOwner: false },
      { id: "2", displayName: "Ben", joinedAt: "b", isOwner: true },
    ]);
  });

  it("fails when the members cannot be read", async () => {
    answer({ data: null, error: new Error("offline") });
    await expect(getMembers()).rejects.toThrow("offline");
  });
});

describe("leaving and removing", () => {
  it.each([
    ["left", true],
    ["last-member", false],
  ])("treats the answer %s to leaving as %s", async (data, left) => {
    rpc.mockResolvedValue({ data, error: null });
    expect(await leaveHousehold({ deleteIfLast: false })).toBe(left);
    expect(rpc).toHaveBeenCalledWith("leave_household", {
      delete_if_last: false,
    });
  });

  it.each([
    ["leave", () => leaveHousehold({ deleteIfLast: true })],
    ["remove someone", () => removeMember("2")],
  ])("fails when the database cannot %s", async (_, request) => {
    rpc.mockResolvedValue({ data: null, error: new Error("offline") });
    await expect(request()).rejects.toThrow("offline");
  });
});
