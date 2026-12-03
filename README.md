# QUZIRA Agent Workspace

Internal employee workspace with one Supabase email/password sign-in, a shared
role-aware dashboard, employee invitations, and administrator approval.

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
3. In Supabase Auth, enable email/password, require email confirmation, disable
   public sign-ups, and configure a production SMTP provider. Set the Auth Site
   URL and allow `${NEXT_PUBLIC_SITE_URL}/auth/callback` as a redirect URL.
4. Ensure the registered `jsesay986@gmail.com` Supabase Auth user has confirmed
   their email. Apply the migrations in order:
   `20261203094500_owner_auth_and_invitations.sql`, then
   `20261203120000_unified_role_based_access.sql`. The second migration
   associates the confirmed Auth user ID with the administrator profile. It
   stops without changes if that verified Auth user does not exist.
5. Sign in at `/login`. The administrator and employees use the same login and
   dashboard; administrator links and data are role-gated.
6. Add the same environment variables to Vercel. Add each production or preview
   site URL to Supabase Auth's allowed redirect URLs.

Only the administrator can issue and approve employee invitations. Supabase
sends the verification email; invitees set their password and remain inactive
until the administrator approves their verified invitation.

## Validation

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Attendance, Tawk.to reporting, website analytics, schedules, and other workforce
modules are not connected in this authentication/invitation stage.
