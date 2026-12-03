import Link from "next/link";
import { requireAdministrator } from "@/lib/auth/owner";
import { EMPLOYEE_ROLE_LABELS, EMPLOYEE_ROLES } from "@/lib/auth/roles";
import { updateEmployeeAccess } from "../actions";

export const instant = false;

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error: errorKey, message } = await searchParams;
  const { supabase } = await requireAdministrator();
  const { data: employees, error } = await supabase
    .from("employees")
    .select(
      "id, auth_user_id, employee_id, full_name, email, phone, department, job_position, assigned_team, role, status, created_at",
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Employee records could not be loaded.");
  }

  const authUserIds = [
    ...new Set(
      (employees ?? [])
        .map((employee) => employee.auth_user_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const { data: profiles, error: profilesError } = authUserIds.length
    ? await supabase
        .from("profiles")
        .select("id, access_level")
        .in("id", authUserIds)
    : { data: [], error: null };

  if (profilesError) {
    console.error("Employee access levels could not be loaded:", profilesError.code);
    throw new Error("Employee access levels could not be loaded.");
  }

  const accessByUserId = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile.access_level]),
  );

  return (
    <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold tracking-[0.15em] text-[#9a8355]">
            WORKFORCE
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
            Employee management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {employees?.length ?? 0} employee records from Supabase.
          </p>
        </div>
        <Link
          className="inline-flex h-10 items-center rounded-md bg-[#10233f] px-4 text-sm font-semibold text-white"
          href="/owner/employees/new"
        >
          Add new employee
        </Link>
      </header>
      {message === "updated" && (
        <p
          role="status"
          className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          Employee access and profile details updated.
        </p>
      )}
      {errorKey && (
        <p
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {errorKey === "invalid"
            ? "Check the employee information and try again."
            : "The employee could not be updated. Pending accounts cannot be activated here; approve their verified invitation first."}
        </p>
      )}
      <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        {employees?.length ? (
          <table className="w-full min-w-[1000px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Manage account</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((employee) => (
                <tr key={employee.id}>
                  <td className="min-w-[220px] px-4 py-4 align-top">
                    <p className="font-semibold text-slate-800">
                      {employee.full_name}
                    </p>
                    <p className="mt-1 text-slate-500">{employee.email}</p>
                    <p className="mt-1 text-slate-500">
                      ID: {employee.employee_id}
                      {employee.phone && ` · ${employee.phone}`}
                    </p>
                    <p className="mt-2 capitalize text-slate-500">
                      {employee.status.replaceAll("_", " ")}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    {["active", "suspended", "deactivated"].includes(
                      employee.status,
                    ) ? (
                      <form
                        action={updateEmployeeAccess}
                        className="grid min-w-[650px] grid-cols-3 gap-2"
                      >
                        <input
                          name="employeeRecordId"
                          type="hidden"
                          value={employee.id}
                        />
                        <label className="text-[10px] font-medium text-slate-500">
                          Department
                          <input
                            className="mt-1 block h-8 w-full rounded border border-slate-300 px-2 text-xs text-slate-800"
                            defaultValue={employee.department}
                            maxLength={100}
                            minLength={2}
                            name="department"
                            required
                          />
                        </label>
                        <label className="text-[10px] font-medium text-slate-500">
                          Position
                          <input
                            className="mt-1 block h-8 w-full rounded border border-slate-300 px-2 text-xs text-slate-800"
                            defaultValue={employee.job_position}
                            maxLength={100}
                            minLength={2}
                            name="jobPosition"
                            required
                          />
                        </label>
                        <label className="text-[10px] font-medium text-slate-500">
                          Assigned team
                          <input
                            className="mt-1 block h-8 w-full rounded border border-slate-300 px-2 text-xs text-slate-800"
                            defaultValue={employee.assigned_team ?? ""}
                            maxLength={100}
                            name="assignedTeam"
                          />
                        </label>
                        <label className="text-[10px] font-medium text-slate-500">
                          Job function
                          <select
                            className="mt-1 block h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs text-slate-800"
                            defaultValue={employee.role}
                            name="role"
                            required
                          >
                            {EMPLOYEE_ROLES.map((role) => (
                              <option key={role} value={role}>
                                {EMPLOYEE_ROLE_LABELS[role]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="text-[10px] font-medium text-slate-500">
                          Access level
                          <select
                            className="mt-1 block h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs text-slate-800"
                            defaultValue={
                              employee.auth_user_id
                                ? accessByUserId.get(employee.auth_user_id) ??
                                  "employee"
                                : "employee"
                            }
                            name="accessLevel"
                            required
                          >
                            <option value="employee">Employee</option>
                            <option value="administrator">Administrator</option>
                          </select>
                        </label>
                        <label className="text-[10px] font-medium text-slate-500">
                          Account status
                          <select
                            className="mt-1 block h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs text-slate-800"
                            defaultValue={employee.status}
                            name="status"
                            required
                          >
                            <option value="active">Active</option>
                            <option value="suspended">Suspended</option>
                            <option value="deactivated">Deactivated</option>
                          </select>
                        </label>
                        <div className="flex items-end">
                          <button
                            className="h-8 rounded bg-[#10233f] px-3 text-xs font-semibold text-white hover:bg-[#1b385d]"
                            type="submit"
                          >
                            Save changes
                          </button>
                        </div>
                      </form>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Approve a verified invitation before managing access.
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="px-5 py-12 text-center text-sm text-slate-500">
            No employee records yet. Use Add new employee to issue the first
            invitation.
          </p>
        )}
      </section>
    </>
  );
}
