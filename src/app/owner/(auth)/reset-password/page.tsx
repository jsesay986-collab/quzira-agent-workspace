import Link from "next/link";
import { saveOwnerPassword } from "./actions";

export const instant = false;

export default async function ResetOwnerPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f6f8] px-5 py-12">
      <section className="w-full max-w-[430px] rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <p className="text-[10px] font-bold tracking-[0.16em] text-[#9a8355]">
          SECURE ACCOUNT RECOVERY
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
          Set a new password
        </h1>
        {error && (
          <p role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-800">
            {error === "password"
              ? "Use a password of at least 12 characters and enter it twice."
              : "The password could not be updated. Request a fresh reset link."}
          </p>
        )}
        <form action={saveOwnerPassword} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            New password
            <input
              autoComplete="new-password"
              className="mt-2 block h-11 w-full rounded-md border border-slate-300 px-3 text-sm"
              minLength={12}
              name="password"
              required
              type="password"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Confirm password
            <input
              autoComplete="new-password"
              className="mt-2 block h-11 w-full rounded-md border border-slate-300 px-3 text-sm"
              minLength={12}
              name="confirmation"
              required
              type="password"
            />
          </label>
          <button
            className="h-11 w-full rounded-md bg-[#10233f] px-4 text-sm font-semibold text-white"
            type="submit"
          >
            Update password
          </button>
        </form>
        <Link className="mt-5 inline-block text-sm text-[#866b3a]" href="/owner/login">
          Return to owner sign in
        </Link>
      </section>
    </main>
  );
}
