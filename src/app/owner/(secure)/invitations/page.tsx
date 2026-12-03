import Link from "next/link";
import {
  approveEmployeeInvitation,
  rejectEmployeeInvitation,
} from "../actions";
import { requireAdministrator } from "@/lib/auth/owner";

export const instant = false;

const messages: Record<string, string> = {
  sent: "Invitation email sent. The employee must verify their address before approval.",
  approved: "Employee access approved.",
  rejected: "Invitation rejected.",
};

const errors: Record<string, string> = {
  invalid: "That invitation could not be identified.",
  approval: "Approval failed. Confirm the employee verified their email and try again.",
  rejection: "The invitation could not be rejected.",
};

export default async function InvitationsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error: errorKey, message: messageKey } = await searchParams;
  const { supabase } = await requireAdministrator();
  const { data: invitations, error } = await supabase
    .from("invitations")
    .select(
      "id, email, status, created_at, expires_at, employee:employees(employee_id, full_name, department, role)",
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Invitation records could not be loaded.");
  }

  return (
    <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold tracking-[0.15em] text-[#9a8355]">
            OWNER APPROVAL
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
            Employee invitations
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Email verification is required before an invitation can be approved.
          </p>
        </div>
        <Link
          className="inline-flex h-10 items-center rounded-md bg-[#10233f] px-4 text-sm font-semibold text-white"
          href="/owner/employees/new"
        >
          Add new employee
        </Link>
      </header>
      {messageKey && messages[messageKey] && (
        <p
          role="status"
          className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {messages[messageKey]}
        </p>
      )}
      {errorKey && errors[errorKey] && (
        <p
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {errors[errorKey]}
        </p>
      )}
      <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        {invitations?.length ? (
          <table className="w-full min-w-[850px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Invitation status</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 font-medium">Administrator action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invitations.map((invitation) => {
                const employee = Array.isArray(invitation.employee)
                  ? invitation.employee[0]
                  : invitation.employee;
                const canApprove =
                  invitation.status === "verified_pending_approval";
                const canReject = ["pending", "verified_pending_approval"].includes(
                  invitation.status,
                );

                return (
                  <tr key={invitation.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">
                        {employee?.full_name ?? "Employee record"}
                      </p>
                      <p className="mt-1 text-slate-500">
                        {employee?.employee_id ?? "—"} · {invitation.email}
                      </p>
                      <p className="mt-1 capitalize text-slate-500">
                        {employee?.department} · {employee?.role?.replaceAll("_", " ")}
                      </p>
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-600">
                      {invitation.status.replaceAll("_", " ")}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {new Date(invitation.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        {canApprove && (
                          <form action={approveEmployeeInvitation}>
                            <input
                              name="invitationId"
                              type="hidden"
                              value={invitation.id}
                            />
                            <button
                              className="rounded bg-emerald-700 px-3 py-2 font-semibold text-white hover:bg-emerald-800"
                              type="submit"
                            >
                              Approve
                            </button>
                          </form>
                        )}
                        {canReject && (
                          <form action={rejectEmployeeInvitation}>
                            <input
                              name="invitationId"
                              type="hidden"
                              value={invitation.id}
                            />
                            <button
                              className="rounded border border-slate-300 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                              type="submit"
                            >
                              Reject
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="px-5 py-12 text-center text-sm text-slate-500">
            There are no employee invitations yet.
          </p>
        )}
      </section>
    </>
  );
}
