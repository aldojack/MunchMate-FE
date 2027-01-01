# Sign-in setup

People sign in with Google or with email and password, using Supabase Auth. These settings live in dashboards rather than in Git, so they are recorded here. Passwords and secrets go straight into the dashboards or an ignored file, never into Git, a ticket, or a chat.

Do steps 1 to 3 **before** merging sign-in. Without the variables in step 2, the live site shows a blank page.

## 1. Render: make every page open directly

Without this rule, opening or refreshing any page except the home page returns 404, which breaks email links and Google sign-in.

In the static site, open **Redirects/Rewrites** and add:

| Source | Destination | Action |
|---|---|---|
| `/*` | `/index.html` | **Rewrite** (not Redirect) |

Check it by opening <https://munchmate-fe.onrender.com/planner> directly. It should load the app, not "Not Found".

## 2. Render: environment variables

Under **Environment**, add these and choose **Save, rebuild, and deploy**. They are built into the app, so a deploy without a rebuild has no effect.

| Key | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://<project ref>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The publishable key, starting `sb_publishable_` |

Both are public. Never add the secret key (`sb_secret_…`).

## 3. Supabase: addresses and email accounts

Under **Authentication > URL Configuration**:

| Setting | Value |
|---|---|
| Site URL | `https://munchmate-fe.onrender.com` |
| Redirect URLs | `https://munchmate-fe.onrender.com/**` |

The `/**` is needed because sign-in links also carry the page to return to.

Under **Authentication > Sign In / Providers > Email**:

| Setting | Value |
|---|---|
| Enable email provider | On |
| Confirm email | **On**. Household creation relies on addresses being confirmed |
| Minimum password length | 8 |

Under **Authentication > Sign In / Providers**, keep **Allow new users to sign up** on. Approval is only needed to create a household.

## 4. Google sign-in

Any Google account can own these credentials; it does not have to be the one that sends email. Its address may be visible on Google's sign-in screen as the support contact.

In [Google Auth Platform](https://console.cloud.google.com/auth/overview), create a project called MunchMate, then:

1. **Branding:** set the app name to MunchMate, the home page to `https://munchmate-fe.onrender.com`, and fill in the two contact addresses. Leave the logo empty, because adding one can trigger a review by Google.
2. **Audience:** choose **External** and leave the app in **Testing**. Under **Test users**, add the Google account address of each person in the trial. Google refuses anyone else.
3. **Data Access:** add `openid`, `userinfo.email` and `userinfo.profile`, and nothing else.
4. **Clients > Create client:** choose **Web application** and enter:

| Field | Values |
|---|---|
| Authorized JavaScript origins | `https://munchmate-fe.onrender.com` and `http://localhost:5173` |
| Authorized redirect URIs | `https://<project ref>.supabase.co/auth/v1/callback` and `http://127.0.0.1:54321/auth/v1/callback` |

The `localhost` and `127.0.0.1` addresses are only for testing on your own computer.

Copy the client ID and secret into Supabase, under **Authentication > Sign In / Providers > Google**, and turn the provider on. Leave **Skip nonce checks** off.

### Review before opening to other households

- **Publish the app.** Google requires a privacy policy page first, which must be readable without signing in.
- **Decide whether to remove the local addresses** from this client. Local Google sign-in would then need a separate client for development.

### On your computer

Local Google sign-in is optional; email sign-in works without it. Create `supabase/.env`, which Git ignores:

```text
SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=<client ID>
SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=<client secret>
```

Then restart the local Supabase with `npm run db:stop` and `npm run db:start`. Open the app at <http://localhost:5173>. Another port will not work, because it is not in the allowed addresses.

## 5. Sending email

Until this is set up, Supabase only sends to members of the Supabase team, and only 2 emails an hour. That is enough to test with your own address.

Use a Gmail account created only for MunchMate, not a personal one: an app password gives access to the whole mailbox.

1. In the Google account, turn on **2-Step Verification**.
2. Create an [app password](https://myaccount.google.com/apppasswords) called Supabase.
3. In Supabase, open **Authentication > Emails > SMTP Settings**, turn on custom SMTP, and enter:

| Setting | Value |
|---|---|
| Sender email | The MunchMate Gmail address |
| Sender name | MunchMate |
| Host | `smtp.gmail.com` |
| Port | `465` |
| Username | The MunchMate Gmail address |
| Password | The app password, without spaces |

Supabase then allows 30 emails an hour, which can be changed under **Authentication > Rate Limits**.

## Check it on the live site

1. Open `/planner` in a private window. You are sent to sign in.
2. Create an account with an address **outside** the Supabase team. Before confirming, try to sign in: it is refused.
3. Open the emailed link. You land on the planner.
4. Sign out, reset the password by email, and sign in with the new one.
5. Sign out, then sign in with Google.

## Local emails

Locally, no email is really sent. Every message appears in the test inbox at <http://127.0.0.1:54324>.
