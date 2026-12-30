import axios from "axios";

import { getAllRecipes } from "./recipes";

describe("getAllRecipes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fails when the web server answers with a page instead of recipes", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(axios, "get").mockResolvedValue({ data: "<!doctype html>" });

    await expect(getAllRecipes()).rejects.toThrow("Network response");
  });
});
