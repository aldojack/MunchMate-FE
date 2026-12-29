# Backups

Every night at 02:23 UTC, the [Nightly backup](../.github/workflows/nightly-backup.yml) workflow exports the hosted database, including accounts, to the private `Munchmate-backups` repository. Each backup is a folder named after its date, and the last 30 days are kept.

The backups contain email addresses and password hashes. Keep that repository private, and delete any copy you download once you have finished with it.

The backup repository only ever has one commit, which is replaced each night. Otherwise, deleted backups would stay in its Git history.

## Set up

The migrations must have been applied to the hosted project at least once (`npx supabase db push --remote`), or the export of the migration history fails.

### 1. Create a key for the backup repository

Run this in PowerShell (not Command Prompt, where `$HOME` does not work), and press Enter twice when asked for a passphrase to leave it empty. The nightly job cannot type one:

```powershell
ssh-keygen -t ed25519 -C "MunchMate nightly backup" -f "$HOME\munchmate-backup-key"
```

Copy the **public** key:

```powershell
Get-Content "$HOME\munchmate-backup-key.pub" | Set-Clipboard
```

In **Munchmate-backups**, go to **Settings > Deploy keys > Add deploy key**. Paste it, tick **Allow write access**, and save.

### 2. Add two secrets

In **MunchMate-FE** (not the backup repository), go to **Settings > Secrets and variables > Actions > New repository secret**:

| Name | Value |
|---|---|
| `BACKUP_DEPLOY_KEY` | The whole **private** key, including its first and last lines. Copy it with `Get-Content -Raw "$HOME\munchmate-backup-key" \| Set-Clipboard` |
| `SUPABASE_DB_URL` | The **Session pooler** address with the database password filled in |

To get the address, open the project in the Supabase dashboard, select **Connect**, and choose **Session pooler**. It looks like this:

```text
postgresql://postgres.<project ref>:[YOUR-PASSWORD]@aws-1-eu-west-1.pooler.supabase.com:5432/postgres
```

Replace `[YOUR-PASSWORD]`, including the brackets, with the database password. **Use a password with only letters and numbers.** Symbols such as `#`, `/`, `?`, `%` and `@` break the address. If yours has any, reset it under **Database Settings**; the app does not use this password.

The direct connection does not work here. It only has an IPv6 address, and GitHub's runners only support IPv4.

Then delete both key files:

```powershell
Remove-Item "$HOME\munchmate-backup-key", "$HOME\munchmate-backup-key.pub"
```

### 3. Test it

In **MunchMate-FE**, go to **Actions > Nightly backup > Run workflow**. When it finishes, `Munchmate-backups` should contain a folder with today's date and five `.sql` files.

## When a backup fails

GitHub opens an issue called "Nightly backup failed" in this repository, assigned to the app owner, and adds a comment for each further failure. Existing backups are not touched, and none expire until a backup succeeds. The usual causes are:

- **The Supabase project is paused.** [Restart it](#restart-a-paused-project).
- **The database password was changed.** Update `SUPABASE_DB_URL`.
- **The log says "failed to parse connection string".** The password in `SUPABASE_DB_URL` contains a symbol. Reset it to one with only letters and numbers.
- **The deploy key was removed.** Repeat steps 1 and 2 of the setup.

Once it is fixed, run the workflow by hand and close the issue.

GitHub turns off scheduled workflows in a public repository after 60 days without activity. No issue is opened in that case, because nothing runs. Turn it back on from **Actions > Nightly backup**.

## Restart a paused project

Supabase pauses a Free project after about a week of low activity. Its data is kept.

1. Open the [Supabase dashboard](https://supabase.com/dashboard) and select the paused project.
2. Select **Resume project** and confirm.
3. When it is running, open the app and check that it loads.
4. Run the **Nightly backup** workflow by hand.

A project can be resumed for up to one year after it was paused. After that, restore a backup into a new project.

## Restore a backup

Always restore into a new, empty Supabase project, so that a mistake cannot damage the existing one. You need Docker Desktop running.

1. Create a new project in the Supabase dashboard, in the same region. If the old one used any extra extensions, turn them on. **Do not run `db push` on it first**: the backup already contains the tables.
2. Clone `Munchmate-backups` and choose a dated folder.
3. In the new project, select **Connect > Session pooler** and copy the address. Remove `:[YOUR-PASSWORD]` from it, as you will be asked for the password.
4. From the root of this repository, run this in PowerShell with your own values on the first two lines:

   ```powershell
   $backup = "C:\path\to\Munchmate-backups\2026-12-29"
   $database = "postgresql://postgres.<new project ref>@<pooler host>:5432/postgres"

   docker run --rm -it -v "${backup}:/backup:ro" -v "${PWD}\supabase\migrations:/migrations:ro" -w /backup postgres:17 `
     psql --single-transaction --variable ON_ERROR_STOP=1 `
     --file /migrations/20261229120000_require_explicit_grants.sql `
     --file roles.sql --file schema.sql --file history-schema.sql `
     --command 'SET session_replication_role = replica' `
     --file data.sql --file history-data.sql `
     --dbname $database
   ```

   If anything fails, nothing is changed, so it is safe to fix the problem and try again.

   The migration must stay first. A new project gives everyone access to new tables by default, and the backup does not undo that.

5. Recreate any triggers on Supabase's own `auth` or `storage` tables, because the export leaves them out. Find them by searching `supabase/migrations` for `on auth.` and `on storage.`, and run each `create trigger` statement in the dashboard's SQL editor.
6. Check the data in the dashboard: the accounts under **Authentication**, and a few rows of each table.

To switch the app over to the new project:

1. Set up sign-in again, because these settings are not in the backup: the site address, redirect addresses, email sender, and Google credentials.
2. Update `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Render and in your `.env.local`, then redeploy.
3. Update the `SUPABASE_DB_URL` secret.
4. Run `npx supabase link` and choose the new project. Then run `npx supabase db push --remote --dry-run`, which should list only migrations newer than the backup.
5. Everyone will need to sign in again. Their passwords still work.

Uploaded files are not in the backup. MunchMate does not store any.
