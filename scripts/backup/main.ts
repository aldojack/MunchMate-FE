// Run by .github/workflows/nightly-backup.yml:
//   node scripts/backup/main.ts <export folder> <backup repository>
import { storeBackup } from "./storeBackup.ts";

const [exportDir, repository] = process.argv.slice(2);
if (!exportDir || !repository) {
  throw new Error("Usage: node scripts/backup/main.ts <export folder> <repository>");
}

storeBackup({
  exportDir,
  repository,
  today: new Date().toISOString().slice(0, 10),
});
