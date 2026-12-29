import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DAYS_TO_KEEP = 30;

const BRANCH = "main";
const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** Text each file must contain, so an empty or cut-short export is never stored. */
const REQUIRED_CONTENT: Record<string, string[]> = {
  "roles.sql": ["RESET ALL;"],
  "schema.sql": ["CREATE EXTENSION"],
  "data.sql": ['COPY "auth"."users"', "PostgreSQL database dump complete"],
  "history-schema.sql": ['"supabase_migrations"."schema_migrations"'],
  "history-data.sql": [
    'COPY "supabase_migrations"."schema_migrations"',
    "PostgreSQL database dump complete",
  ],
};

function checkExport(exportDir: string) {
  for (const [file, required] of Object.entries(REQUIRED_CONTENT)) {
    const path = join(exportDir, file);
    if (!existsSync(path)) throw new Error(`The export has no ${file}`);

    const content = readFileSync(path, "utf8");
    // Never include the content in the error: this repository's logs are public
    if (!required.every((text) => content.includes(text))) {
      throw new Error(`The export's ${file} is incomplete`);
    }
  }
}

/** Dated folders outside the last 30 days, counting today. Other names are ignored. */
export function findExpired(names: string[], today: string) {
  const oldestKept = new Date(Date.parse(today) - (DAYS_TO_KEEP - 1) * DAY_IN_MS)
    .toISOString()
    .slice(0, 10);

  return names.filter(
    (name) => /^\d{4}-\d{2}-\d{2}$/.test(name) && name < oldestKept,
  );
}

type StoreBackupOptions = {
  exportDir: string;
  repository: string;
  /** YYYY-MM-DD */
  today: string;
};

/**
 * Adds today's export to the backup repository and removes expired ones.
 *
 * The repository is replaced with a single new commit each time. With ordinary
 * commits, deleted backups would stay in the Git history for ever.
 */
export function storeBackup({ exportDir, repository, today }: StoreBackupOptions) {
  checkExport(exportDir);

  const workDir = mkdtempSync(join(tmpdir(), "munchmate-backup-"));
  const git = (...args: string[]) =>
    execFileSync("git", ["-c", "core.autocrlf=false", ...args], {
      cwd: workDir,
      encoding: "utf8",
    }).trim();

  try {
    git("init", "--quiet", `--initial-branch=${BRANCH}`);
    git("remote", "add", "origin", repository);

    // Empty on the very first run, when the repository has no commits
    const previous = git("ls-remote", "origin", `refs/heads/${BRANCH}`).split(/\s/)[0];
    if (previous) {
      git("fetch", "--quiet", "--depth=1", "origin", previous);
      // Brings back the files without making the old commit a parent
      git("read-tree", "-u", "--reset", previous);
    }

    for (const name of findExpired(readdirSync(workDir), today)) {
      rmSync(join(workDir, name), { recursive: true });
    }

    const todayDir = join(workDir, today);
    rmSync(todayDir, { recursive: true, force: true });
    mkdirSync(todayDir);
    for (const file of Object.keys(REQUIRED_CONTENT)) {
      cpSync(join(exportDir, file), join(todayDir, file));
    }

    // Stops Git on Windows from changing line endings inside the exported data
    writeFileSync(join(workDir, ".gitattributes"), "* -text\n");

    git("add", "--all");
    git(
      "-c",
      "user.name=MunchMate backup",
      "-c",
      "user.email=backup@munchmate.invalid",
      "commit",
      "--quiet",
      "--no-verify",
      `--message=Backup ${today}`,
    );
    // The lease refuses to overwrite anything pushed since it was read
    git(
      "push",
      "--quiet",
      `--force-with-lease=refs/heads/${BRANCH}:${previous}`,
      "origin",
      `HEAD:refs/heads/${BRANCH}`,
    );
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}
