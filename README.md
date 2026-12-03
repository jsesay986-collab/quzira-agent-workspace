# QUZIRA Agent Workspace

Internal employee workspace with one Supabase email/password sign-in, a shared
administrator/employee dashboard, employee invitations, attendance, schedules,
and leave requests.

## Run locally

```bash
npm install
npm run dev
```

## Supabase setup

1. Use the existing Supabase project and copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   (or the legacy anon key), `NEXT_PUBLIC_SITE_URL`, and
   `SUPABASE_SERVICE_ROLE_KEY`. The service-role key is server-only; never add
   a `NEXT_PUBLIC_` prefix to it. The URL is the project root, without
   `/rest/v1/`. Login requires the two `NEXT_PUBLIC_SUPABASE_*` values; the
   server-only key is used for administrator invitation operations.
3. In Supabase Auth, enable email/password, require email confirmation, disable
   public sign-ups, and configure a production SMTP provider. Set the Auth Site
   URL and allow `${NEXT_PUBLIC_SITE_URL}/auth/callback` as a redirect URL.
4. Ensure the registered `jsesay986@gmail.com` Supabase Auth user has confirmed
   their email. Before changing the database, run `supabase/verify_workspace.sql`
   in the Supabase SQL Editor and inspect the migration history and existing
   tables/policies. Apply only migrations that are not already recorded, in
   order:
   `20261203094500_owner_auth_and_invitations.sql`,
   `20261203120000_unified_role_based_access.sql`, then
   `20261203140000_workforce_access_attendance_schedules_leave.sql`. The final
   migration adds the two access levels, audited attendance and break RPCs,
   schedules, and leave requests. It requires the confirmed administrator Auth
   account and does not create a second profiles table. Never rerun the initial
   migration over an existing schema. If applying through SQL Editor, remember
   that manual execution may not update Supabase CLI migration tracking; check
   and reconcile history before a later CLI push.
5. Sign in at `/login`. The administrator and employees use the same login and
   dashboard. Database RLS and server checks enforce administrator-only
   management and employee-owned records.
6. Add the same environment variables to Vercel. Add each production or preview
   site URL to Supabase Auth's allowed redirect URLs, then redeploy.

Only the administrator can issue and approve employee invitations. Supabase
sends the verification email; invitees set their password and remain inactive
until the administrator approves their verified invitation.

## Validation

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Attendance, schedules, and leave request features use the new migration.
Tawk.to conversation reporting, public website analytics, quality assessments,
and leave/time-off policy rules require their respective external data sources
or business configuration and are not represented by fabricated metrics.
