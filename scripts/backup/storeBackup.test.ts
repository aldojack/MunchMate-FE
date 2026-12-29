import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { findExpired, storeBackup } from "./storeBackup.ts";

describe("findExpired", () => {
  it("keeps 30 days including today, and leaves other files alone", () => {
    const names = ["2026-11-29", "2026-11-30", "2026-12-29", "README.md", ".git"];

    expect(findExpired(names, "2026-12-29")).toEqual(["2026-11-29"]);
  });
});

describe("storeBackup", () => {
  let root: string;
  let exportDir: string;
  let repository: string;

  const git = (...args: string[]) =>
    execFileSync("git", ["-C", repository, ...args], { encoding: "utf8" });
  const storedFolders = () =>
    git("ls-tree", "-d", "--name-only", "main").trim().split("\n");
  const store = (today: string) => storeBackup({ exportDir, repository, today });

  const writeExport = (email: string) => {
    const done = "-- PostgreSQL database dump complete\n";
    const files = {
      "roles.sql": "RESET ALL;\n",
      "schema.sql": "CREATE EXTENSION x;\n",
      "data.sql": `COPY "auth"."users" ("email") FROM stdin;\n${email}\n\\.\n${done}`,
      "history-schema.sql":
        'CREATE TABLE "supabase_migrations"."schema_migrations" ();\n',
      "history-data.sql": `COPY "supabase_migrations"."schema_migrations" FROM stdin;\n\\.\n${done}`,
    };
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(join(exportDir, name), content);
    }
  };

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "munchmate-backup-test-"));
    exportDir = join(root, "export");
    repository = join(root, "backups.git");
    mkdirSync(exportDir);
    execFileSync("git", ["init", "--quiet", "--bare", repository]);
    writeExport("first@example.com");
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("stores the first backup in an empty repository", () => {
    store("2026-12-01");

    expect(storedFolders()).toEqual(["2026-12-01"]);
    expect(git("show", "main:2026-12-01/data.sql")).toContain("first@example.com");
  });

  it("removes expired backups from the history as well as the files", () => {
    store("2026-12-01");
    store("2026-12-02");
    store("2026-12-31");

    expect(storedFolders()).toEqual(["2026-12-02", "2026-12-31"]);
    expect(git("rev-list", "--count", "main").trim()).toBe("1");
  });

  it("replaces the backup when run twice in one day", () => {
    store("2026-12-01");
    writeExport("second@example.com");
    store("2026-12-01");

    expect(storedFolders()).toEqual(["2026-12-01"]);
    expect(git("show", "main:2026-12-01/data.sql")).toContain("second@example.com");
  });

  it("refuses an incomplete export and keeps the existing backups", () => {
    store("2026-12-01");
    writeFileSync(join(exportDir, "data.sql"), 'COPY "auth"."users" FROM stdin;\n');

    expect(() => store("2026-12-31")).toThrow("data.sql is incomplete");
    expect(storedFolders()).toEqual(["2026-12-01"]);
  });
});
