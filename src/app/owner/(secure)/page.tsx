import Link from "next/link";
import { requirePlatformOwner } from "@/lib/auth/owner";

export const instant = false;

export default async function OwnerOverviewPage() {
  const { supabase } = await requirePlatformOwner();
  const [
    { count: totalEmployees, error: totalError },
    { count: activeEmployees, error: activeError },
    { count: pendingInvitations, error: pendingError },
    { count: waitingApproval, error: approvalError },
    { count: suspendedEmployees, error: suspendedError },
    { data: recentEmployees, error: recentError },
    { data: recentActivity, error: activityError },
  ] = await Promise.all([
    supabase
      .from("employees")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "active", "suspended", "deactivated"]),
    supabase
      .from("employees")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("invitations")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("invitations")
      .select("id", { count: "exact", head: true })
      .eq("status", "verified_pending_approval"),
    supabase
      .from("employees")
      .select("id", { count: "exact", head: true })
      .eq("status", "suspended"),
    supabase
      .from("employees")
      .select("id, employee_id, full_name, email, department, role, status, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("audit_logs")
      .select("id, action, entity_type, entity_id, created_at")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  if (
    totalError ||
    activeError ||
    pendingError ||
    approvalError ||
    suspendedError ||
    recentError ||
    activityError
  ) {
    throw new Error("The owner overview could not load database information.");
  }

  const metrics = [
    { label: "Employees", value: totalEmployees ?? 0, tone: "text-[#10233f]" },
    { label: "Active", value: activeEmployees ?? 0, tone: "text-emerald-700" },
    {
      label: "Pending invitations",
      value: pendingInvitations ?? 0,
      tone: "text-amber-700",
    },
    {
      label: "Awaiting approval",
      value: waitingApproval ?? 0,
      tone: "text-[#866b3a]",
    },
    {
      label: "Suspended",
      value: suspendedEmployees ?? 0,
      tone: "text-rose-700",
    },
  ];

  return (
    <>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold tracking-[0.15em] text-[#9a8355]">
            OWNER OVERVIEW
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
            Business administration
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live employee and invitation records from your Supabase database.
          </p>
        </div>
        <Link
          className="inline-flex h-10 items-center rounded-md bg-[#10233f] px-4 text-sm font-semibold text-white hover:bg-[#1b385d]"
          href="/owner/employees/new"
        >
          Add new employee
        </Link>
      </header>

      <section
        aria-label="Employee overview"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"
      >
        {metrics.map((metric) => (
          <article
            key={metric.label}
            className="rounded-lg border border-slate-200 bg-white p-4"
          >
            <p className="text-xs text-slate-500">{metric.label}</p>
            <p className={`mt-3 text-3xl font-semibold ${metric.tone}`}>
              {metric.value}
            </p>
          </article>
        ))}
      </section>

      <section className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-[#10233f]">
              Recently added employees
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Employee profiles and statuses from the database.
            </p>
          </div>
          <Link
            className="text-xs font-semibold text-[#866b3a] hover:underline"
            href="/owner/employees"
          >
            View all
          </Link>
        </div>
        {recentEmployees?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-5 py-3 font-medium">Department</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentEmployees.map((employee) => (
                  <tr key={employee.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-800">
                        {employee.full_name}
                      </p>
                      <p className="mt-1 text-slate-500">
                        {employee.employee_id} · {employee.email}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {employee.department}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {employee.role.replaceAll("_", " ")}
                    </td>
                    <td className="px-5 py-3 capitalize text-slate-600">
                      {employee.status.replaceAll("_", " ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-9 text-center text-sm text-slate-500">
            There are no employee records yet. Add an employee to send the
            first invitation.
          </p>
        )}
      </section>

      <section className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-[#10233f]">
            Recent account activity
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Auditable owner and employee account events.
          </p>
        </div>
        {recentActivity?.length ? (
          <ul className="divide-y divide-slate-100">
            {recentActivity.map((event) => (
              <li
                key={event.id}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"
              >
                <span className="text-xs font-medium capitalize text-slate-700">
                  {event.action.replaceAll(".", " ").replaceAll("_", " ")}
                </span>
                <span className="text-[10px] text-slate-500">
                  {new Date(event.created_at).toISOString().replace("T", " ").slice(0, 19)} UTC
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            No account activity has been recorded yet.
          </p>
        )}
      </section>
    </>
  );
}
