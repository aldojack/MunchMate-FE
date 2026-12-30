// @vitest-environment jsdom
import { getNextPath, withNextPath } from "./nextPath";

describe("getNextPath", () => {
  it("returns the page that was asked for, with its query and hash", () => {
    const search = withNextPath("/sign-in", "/recipes?q=a&b=c#top").slice(
      "/sign-in".length,
    );

    expect(getNextPath(search)).toBe("/recipes?q=a&b=c#top");
  });

  it.each([
    ["nothing", ""],
    ["another site", "?next=https://evil.example"],
    ["a protocol-relative address", "?next=//evil.example"],
    ["a backslash address", "?next=/%5Cevil.example"],
    ["a tab hidden between slashes", "?next=/%09/evil.example"],
    ["a dot segment before two slashes", "?next=/.//evil.example"],
    ["a script", "?next=javascript:alert(1)"],
  ])("falls back to the home page for %s", (_, search) => {
    expect(getNextPath(search)).toBe("/");
  });
});

describe("withNextPath", () => {
  it("keeps the address readable", () => {
    expect(withNextPath("/sign-in", "/recipe/3")).toBe(
      "/sign-in?next=/recipe/3",
    );
  });

  it("leaves out the home page", () => {
    expect(withNextPath("/sign-in", "/")).toBe("/sign-in");
  });
});
