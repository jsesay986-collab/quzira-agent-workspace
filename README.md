# QUZIRA Agent Workspace

Internal employee workspace with an owner-only administration area, Supabase
email/password authentication, employee invitations, and owner approval.

## Run locally

```bash
npm install
npm run dev
```

## Supabase setup

1. Create a Supabase project and copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   (or the legacy anon key), `NEXT_PUBLIC_SITE_URL`, and
   `SUPABASE_SERVICE_ROLE_KEY`. The service-role key is server-only; never add
   a `NEXT_PUBLIC_` prefix to it.
3. Apply `supabase/migrations/20261203094500_owner_auth_and_invitations.sql`
   to the project before deploying.
4. In Supabase Auth, enable email/password, require email confirmation, disable
   public sign-ups, and configure a production SMTP provider. Set the Auth Site
   URL and allow `${NEXT_PUBLIC_SITE_URL}/auth/callback` as a redirect URL.
5. Create/invite `jsesay986@gmail.com` from the Supabase dashboard, verify the
   mailbox, then sign in at `/owner/login`. The first verified owner sign-in
   initializes the unique owner record in the database.
6. Add the same environment variables to Vercel. Add each production or preview
   site URL to Supabase Auth's allowed redirect URLs.

Only the owner can issue employee invitations. Supabase sends the verification
email; invitees set their password and remain inactive until the owner approves
their verified invitation in the owner panel.

## Validation

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Attendance, Tawk.to reporting, website analytics, schedules, and other workforce
modules are not connected in this authentication/invitation stage.
