import Link from "next/link";
import { employeeLogin } from "./actions";

export const instant = false;

export default async function EmployeeLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f6f8] px-5 py-12">
      <section className="w-full max-w-[430px] rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <Link
          href="/"
          className="text-sm font-bold tracking-[0.16em] text-[#10233f]"
        >
          QUZIRA<span className="text-[#c9a45c]">.</span>
        </Link>
        <p className="mt-8 text-[10px] font-bold tracking-[0.16em] text-[#9a8355]">
          EMPLOYEE ACCESS
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
          Sign in to your workspace
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Employee access is available only after an owner-issued invitation
          and approval.
        </p>
        {error && (
          <p
            role="alert"
            className="mt-5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
          >
            {error === "setup"
              ? "Supabase is not configured for this deployment. Contact the platform owner."
              : error === "approval-required"
                ? "Your invitation is awaiting owner approval or is not active."
                : error === "owner-only"
                  ? "Use the owner sign-in page for administrator access."
                  : error === "link"
                    ? "This invitation link is invalid or expired."
                    : "The email or password could not be verified."}
          </p>
        )}
        <form action={employeeLogin} className="mt-7 space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Work email
            <input
              autoComplete="username"
              className="mt-2 block h-11 w-full rounded-md border border-slate-300 px-3 text-sm"
              maxLength={254}
              name="email"
              required
              type="email"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              autoComplete="current-password"
              className="mt-2 block h-11 w-full rounded-md border border-slate-300 px-3 text-sm"
              minLength={12}
              name="password"
              required
              type="password"
            />
          </label>
          <button
            className="h-11 w-full rounded-md bg-[#10233f] px-4 text-sm font-semibold text-white"
            type="submit"
          >
            Sign in
          </button>
        </form>
        <Link
          className="mt-5 inline-block text-sm text-[#866b3a]"
          href="/owner/login"
        >
          Owner sign in
        </Link>
      </section>
    </main>
  );
}
