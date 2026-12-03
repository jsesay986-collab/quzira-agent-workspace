import Link from "next/link";
import OwnerLoginForm from "./owner-login-form";

export const instant = false;

const errorMessages: Record<string, string> = {
  credentials: "The email or password could not be verified.",
  link: "This account link is invalid or has expired. Request a new one.",
  setup: "Supabase environment variables are not configured for this deployment.",
  "owner-setup":
    "Owner access is not initialized. Confirm your email and apply the database migration.",
  reset: "The password reset email could not be sent. Check Supabase Auth email settings.",
  "reset-email": "Enter your email address to request a password reset.",
};

export default async function OwnerLoginPage({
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
            <div>
              <Link
                href="/"
                className="text-sm font-bold tracking-[0.18em] text-[#10233f]"
              >
                QUZIRA<span className="text-[#c9a45c]">.</span>
              </Link>
              <p className="mt-1 text-[10px] font-medium tracking-[0.2em] text-slate-400">
                GROUP
              </p>
            </div>
            <span className="rounded-full border border-[#e6dcc8] bg-[#fbf9f5] px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-[#866b3a]">
              OWNER PORTAL
            </span>
          </div>

          <div className="mt-9">
            <p className="text-[10px] font-bold tracking-[0.18em] text-[#9a8355]">
              SECURE ADMINISTRATION
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
              Sign in to your control panel
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Access is restricted to the verified QUZIRA Group owner.
            </p>
          </div>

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
              If the owner account exists, password reset instructions have
              been sent to its verified email.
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

          <OwnerLoginForm />

          <p className="mt-7 border-t border-slate-100 pt-5 text-xs leading-5 text-slate-500">
            Owner accounts are initialized through verified Supabase Auth.
            There is no public owner registration.
          </p>
        </div>
      </section>
    </main>
  );
}
