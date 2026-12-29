const URL = "http://127.0.0.1:54321";
const PUBLISHABLE_KEY = "sb_publishable_example";

const loadClient = async (url: string, key: string) => {
  vi.stubEnv("VITE_SUPABASE_URL", url);
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", key);
  return import("./supabase");
};

describe("supabase client", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends requests to the configured project with the publishable key", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => Response.json([]));
    vi.stubGlobal("fetch", fetchMock);
    const { supabase } = await loadClient(URL, PUBLISHABLE_KEY);

    await supabase.from("example").select();

    const [requestUrl, init] = fetchMock.mock.calls[0];
    expect(String(requestUrl)).toBe(`${URL}/rest/v1/example?select=*`);
    expect(new Headers(init?.headers).get("apikey")).toBe(PUBLISHABLE_KEY);
  });

  it.each([
    ["URL", "", PUBLISHABLE_KEY],
    ["key", URL, ""],
  ])("explains what to set when the %s is missing", async (_, url, key) => {
    await expect(loadClient(url, key)).rejects.toThrow(
      "Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY",
    );
  });

  it("refuses a secret key", async () => {
    await expect(loadClient(URL, "sb_secret_example")).rejects.toThrow(
      "must be the publishable key",
    );
  });
});
