import Link from "next/link";
import UnifiedLoginForm from "./login-form";

export const instant = false;

const errorMessages: Record<string, string> = {
  credentials: "The email or password could not be verified.",
  "approval-required":
    "This account is pending approval, suspended, or not provisioned. Contact your administrator.",
  setup: "Supabase authentication is not configured for this deployment.",
  "database-setup":
    "The employee database is not ready. Apply the Supabase migrations, then try again.",
  link: "This authentication link is invalid or has expired. Request a new one.",
  reset: "The password reset email could not be sent. Check Supabase Auth email settings.",
  "reset-email": "Enter a valid email address to request a password reset.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error, message } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f5f8] px-5 py-12">
      <section className="w-full max-w-[450px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_70px_-35px_rgba(16,35,63,0.35)]">
        <div className="h-1.5 bg-[#c9a45c]" />
        <div className="p-7 sm:p-10">
          <div className="flex items-start justify-between gap-4">
            <Link
              href="/"
              className="text-sm font-bold tracking-[0.18em] text-[#10233f]"
            >
              QUZIRA<span className="text-[#c9a45c]">.</span>
            </Link>
            <span className="rounded-full border border-[#e6dcc8] bg-[#fbf9f5] px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-[#866b3a]">
              AGENT WORKSPACE
            </span>
          </div>
          <p className="mt-9 text-[10px] font-bold tracking-[0.18em] text-[#9a8355]">
            SECURE SIGN IN
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
            Sign in to your workspace
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Employees and administrators use the same secure sign-in.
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
              If an account exists for that email, password reset instructions
              have been sent.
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
          <UnifiedLoginForm />
          <p className="mt-7 border-t border-slate-100 pt-5 text-xs leading-5 text-slate-500">
            Account access is issued by an authorized QUZIRA administrator.
            There is no public employee registration.
          </p>
        </div>
      </section>
    </main>
  );
}
