import Link from "next/link";
import { EMPLOYEE_ROLE_LABELS, EMPLOYEE_ROLES } from "@/lib/auth/roles";
import { createEmployeeInvitation } from "../../actions";

export const instant = false;

const fieldErrors: Record<string, string> = {
  employeeId: "Enter a 2–32 character employee ID using letters, numbers, or hyphens.",
  fullName: "Enter the employee's full name.",
  email: "Enter a valid work email address.",
  phone: "The phone number is too long.",
  department: "Enter a department.",
  jobPosition: "Enter a job position.",
  assignedTeam: "The team name is too long.",
  role: "Select an allowed employee role.",
  configuration:
    "Set the Supabase server key and site URL before sending invitations.",
  form: "Check the form fields and try again.",
};

export default async function AddEmployeePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <>
      <header className="mb-6">
        <Link
          className="text-xs font-medium text-[#866b3a] hover:underline"
          href="/owner/employees"
        >
          ← Employee management
        </Link>
        <p className="mt-5 text-[10px] font-bold tracking-[0.15em] text-[#9a8355]">
          ADMINISTRATOR-ISSUED ACCESS
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
          Add new employee
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          An invitation will be sent after the pending employee record is saved.
          Employees remain inactive until an administrator approves their verified invitation.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="mb-5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {error === "record"
            ? "The employee record could not be created. Check for an existing email or employee ID."
            : error === "email"
              ? "The pending record was saved, but Supabase could not send the invitation email."
              : error === "link"
                ? "The invitation was sent, but its account link could not be recorded. Review invitations before retrying."
                : fieldErrors[error] ?? "The invitation could not be completed."}
        </p>
      )}

      <form
        action={createEmployeeInvitation}
        className="max-w-3xl rounded-lg border border-slate-200 bg-white p-5 sm:p-7"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">
            Full name <span aria-hidden="true">*</span>
            <input
              autoComplete="name"
              className="mt-2 block h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
              maxLength={120}
              name="fullName"
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Work email <span aria-hidden="true">*</span>
            <input
              autoComplete="email"
              className="mt-2 block h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
              maxLength={254}
              name="email"
              required
              type="email"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Employee ID <span aria-hidden="true">*</span>
            <input
              className="mt-2 block h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
              maxLength={32}
              minLength={2}
              name="employeeId"
              pattern="[A-Za-z0-9-]+"
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Phone number
            <input
              autoComplete="tel"
              className="mt-2 block h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
              maxLength={40}
              name="phone"
              type="tel"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Department <span aria-hidden="true">*</span>
            <input
              className="mt-2 block h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
              maxLength={100}
              name="department"
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Job position <span aria-hidden="true">*</span>
            <input
              className="mt-2 block h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
              maxLength={100}
              name="jobPosition"
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Assigned team
            <input
              className="mt-2 block h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
              maxLength={100}
              name="assignedTeam"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Job function <span aria-hidden="true">*</span>
            <select
              className="mt-2 block h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
              defaultValue="customer_service_agent"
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
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            className="h-10 rounded-md bg-[#10233f] px-4 text-sm font-semibold text-white hover:bg-[#1b385d]"
            type="submit"
          >
            Save and send invitation
          </button>
          <Link
            className="text-sm text-slate-500 hover:text-slate-800"
            href="/owner/employees"
          >
            Cancel
          </Link>
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-500">
          The employee receives a verification email and sets their own
          password.           Job function does not change account permissions. Employees receive
          employee access; administrator access is assigned through the
          protected database initialization.
        </p>
      </form>
    </>
  );
}
