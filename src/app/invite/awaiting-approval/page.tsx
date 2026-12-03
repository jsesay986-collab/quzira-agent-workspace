import Link from "next/link";

export default function AwaitingApprovalPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f6f8] px-5 py-12">
      <section className="w-full max-w-[430px] rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <p className="text-[10px] font-bold tracking-[0.16em] text-[#9a8355]">
          INVITATION VERIFIED
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
          Waiting for administrator approval
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Your email is verified and your password is set. You can sign in
          after a QUZIRA administrator approves your account.
        </p>
        <Link
          className="mt-6 inline-flex h-10 items-center rounded-md bg-[#10233f] px-4 text-sm font-semibold text-white"
          href="/login"
        >
          Go to QUZIRA sign in
        </Link>
      </section>
    </main>
  );
}
