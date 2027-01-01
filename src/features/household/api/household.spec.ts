import { createHousehold, getHouseholdStatus } from "./household";

const { from, rpc, answers } = vi.hoisted(() => {
  const answers: Record<string, unknown> = {};
  const from = vi.fn((table: string) => {
    const query = {
      select: () => query,
      eq: () => query,
      maybeSingle: async () => answers[table],
    };
    return query;
  });
  return { answers, from, rpc: vi.fn() };
});

vi.mock("@/config/supabase", () => ({ supabase: { from, rpc } }));

beforeEach(() => {
  vi.clearAllMocks();
  answers.household_members = { data: null, error: null };
  answers.profiles = { data: { display_name: "Sam" }, error: null };
  rpc.mockResolvedValue({ data: true, error: null });
});

describe("getHouseholdStatus", () => {
  it("recognises a member", async () => {
    answers.household_members = { data: { household_id: "h" }, error: null };
    expect(await getHouseholdStatus("1")).toEqual({ kind: "member" });
  });

  it("says whether an account without a household may create one", async () => {
    expect(await getHouseholdStatus("1")).toEqual({
      kind: "none",
      canCreate: true,
      displayName: "Sam",
    });
  });

  it("copes with an account that has no name", async () => {
    answers.profiles = { data: { display_name: null }, error: null };
    expect(await getHouseholdStatus("1")).toMatchObject({ displayName: "" });
  });

  it.each(["household_members", "profiles"])(
    "fails instead of guessing when %s cannot be read",
    async (table) => {
      answers[table] = { data: null, error: new Error("offline") };
      await expect(getHouseholdStatus("1")).rejects.toThrow("offline");
    },
  );

  it("fails instead of guessing when approval cannot be checked", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("offline") });
    await expect(getHouseholdStatus("1")).rejects.toThrow("offline");
  });
});

describe("createHousehold", () => {
  it.each([
    [null, "created"],
    [{ code: "MM001" }, "not-approved"],
    [{ code: "MM002" }, "already-in-household"],
    [{ code: "" }, "failed"],
  ])("turns the database's answer %o into %s", async (error, result) => {
    rpc.mockResolvedValue({ data: null, error });

    expect(await createHousehold("Sam")).toBe(result);
    expect(rpc).toHaveBeenCalledWith("create_household", {
      display_name: "Sam",
    });
  });
});
