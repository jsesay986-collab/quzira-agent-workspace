import Link from "next/link";
import { ownerLogin, requestOwnerPasswordReset } from "./actions";

export const instant = false;

const errorMessages: Record<string, string> = {
  credentials: "The email or password could not be verified.",
  link: "This account link is invalid or has expired. Request a new one.",
  setup: "Supabase environment variables are not configured for this deployment.",
  "owner-setup":
    "Owner access is not initialized. Confirm your email and apply the database migration.",
  reset: "The password reset email could not be sent. Check Supabase Auth email settings.",
};

export default async function OwnerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error, message } = await searchParams;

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
          OWNER ACCESS
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
          Sign in to your control panel
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          This sign-in is reserved for the verified QUZIRA business owner.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {errorMessages[error] ?? "Sign-in could not be completed."}
          </p>
        )}
        {message === "reset" && (
          <p
            role="status"
            className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
          >
            If the owner account exists, password reset instructions have been
            sent to its verified email.
          </p>
        )}
        {message === "password-updated" && (
          <p
            role="status"
            className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
          >
            Password updated. Sign in with your new password.
          </p>
        )}

        <form action={ownerLogin} className="mt-7 space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Owner email
            <input
              autoComplete="username"
              className="mt-2 block h-11 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-[#9b7c42] focus:ring-2 focus:ring-[#c9a45c]/25"
              defaultValue="jsesay986@gmail.com"
              name="email"
              readOnly
              type="email"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              autoComplete="current-password"
              className="mt-2 block h-11 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-[#9b7c42] focus:ring-2 focus:ring-[#c9a45c]/25"
              minLength={12}
              name="password"
              required
              type="password"
            />
          </label>
          <button
            className="h-11 w-full rounded-md bg-[#10233f] px-4 text-sm font-semibold text-white transition hover:bg-[#1b385d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a45c]"
            type="submit"
          >
            Sign in securely
          </button>
        </form>

        <form action={requestOwnerPasswordReset} className="mt-4 text-center">
          <button
            className="text-sm font-medium text-[#866b3a] underline-offset-4 hover:underline"
            type="submit"
          >
            Forgot your password?
          </button>
        </form>
        <p className="mt-7 border-t border-slate-100 pt-5 text-xs leading-5 text-slate-500">
          Owner accounts are initialized through verified Supabase Auth. There
          is no public owner registration.
        </p>
      </section>
    </main>
  );
}
