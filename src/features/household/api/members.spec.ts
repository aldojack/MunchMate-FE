import { getMembers } from "./members";

const { order } = vi.hoisted(() => ({ order: vi.fn() }));

vi.mock("@/config/supabase", () => ({
  supabase: { from: () => ({ select: () => ({ order }) }) },
}));

const answer = (result: unknown) =>
  order.mockReturnValue({ overrideTypes: async () => result });

describe("getMembers", () => {
  it("marks the member who created the household", async () => {
    const households = { created_at: "a" };
    answer({
      data: [
        { user_id: "1", joined_at: "a", profiles: { display_name: "Ana" }, households },
        { user_id: "2", joined_at: "b", profiles: { display_name: "Ben" }, households },
      ],
      error: null,
    });

    expect(await getMembers()).toEqual([
      { id: "1", displayName: "Ana", joinedAt: "a", isCreator: true },
      { id: "2", displayName: "Ben", joinedAt: "b", isCreator: false },
    ]);
  });

  it("fails when the members cannot be read", async () => {
    answer({ data: null, error: new Error("offline") });
    await expect(getMembers()).rejects.toThrow("offline");
  });
});
