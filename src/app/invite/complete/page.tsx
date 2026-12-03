import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { completeEmployeeInvitation } from "./actions";

export const instant = false;

const errorMessages: Record<string, string> = {
  password: "Use a password of at least 12 characters and confirm it.",
  invitation:
    "This invitation is invalid, expired, or not associated with this verified email.",
  "password-update": "The password could not be saved. Please try again.",
};

export default async function CompleteInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email_confirmed_at) {
    redirect("/login?error=link");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f6f8] px-5 py-12">
      <section className="w-full max-w-[430px] rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <p className="text-[10px] font-bold tracking-[0.16em] text-[#9a8355]">
          INVITATION ACCEPTANCE
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
          Create your password
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Your email is verified. Once your password is set, your account will
          remain pending until an administrator approves it.
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-800">
            {errorMessages[error] ?? "The invitation could not be completed."}
          </p>
        )}
        <form action={completeEmployeeInvitation} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              autoComplete="new-password"
              className="mt-2 block h-11 w-full rounded-md border border-slate-300 px-3 text-sm"
              minLength={12}
              maxLength={128}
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
              maxLength={128}
              name="confirmation"
              required
              type="password"
            />
          </label>
          <button
            className="h-11 w-full rounded-md bg-[#10233f] px-4 text-sm font-semibold text-white"
            type="submit"
          >
            Set password and request approval
          </button>
        </form>
      </section>
    </main>
  );
}
