import ScheduleForm from "@/components/schedule-form";
import { requireAdministrator } from "@/lib/auth/owner";
import { deleteWorkSchedule } from "../actions";

export const instant = false;

export default async function SchedulesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const [{ error: errorKey, message }, { supabase }] = await Promise.all([
    searchParams,
    requireAdministrator(),
  ]);
  const [
    { data: employees, error: employeeError },
    { data: schedules, error: scheduleError },
  ] = await Promise.all([
    supabase
      .from("employees")
      .select("auth_user_id, full_name, email")
      .eq("status", "active")
      .not("auth_user_id", "is", null)
      .order("full_name"),
    supabase
      .from("work_schedules")
      .select("id, user_id, starts_at, ends_at, break_minutes, team, notes")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at", { ascending: true })
      .limit(100),
  ]);

  if (employeeError || scheduleError) {
    console.error("Schedule data could not be loaded:", {
      employees: employeeError?.code,
      schedules: scheduleError?.code,
    });
    throw new Error("Schedule data could not be loaded.");
  }

  const userIds = [...new Set((schedules ?? []).map((shift) => shift.user_id))];
  const { data: profiles, error: profileError } = userIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", userIds)
    : { data: [], error: null };

  if (profileError) {
    console.error("Schedule employee details could not be loaded:", profileError.code);
    throw new Error("Schedule employee details could not be loaded.");
  }

  const profileById = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile]),
  );

  return (
    <>
      <header className="mb-6">
        <p className="text-[10px] font-bold tracking-[0.15em] text-[#9a8355]">
          WORKFORCE
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
          Schedules
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Assign shifts in your browser&apos;s timezone. Stored timestamps are
          UTC.
        </p>
      </header>
      {errorKey && (
        <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-800">
          {errorKey === "invalid"
            ? "Check the employee, times, and break duration."
            : "The schedule could not be saved or removed."}
        </p>
      )}
      {message && (
        <p role="status" className="mb-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
          {message === "created" ? "Schedule created." : "Schedule removed."}
        </p>
      )}
      <ScheduleForm employees={employees ?? []} />
      <section className="mt-6 overflow-x-auto rounded-lg border border-slate-200 bg-white">
        {(schedules ?? []).length ? (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Shift</th>
                <th className="px-4 py-3 font-medium">Team / break</th>
                <th className="px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(schedules ?? []).map((shift) => {
                const profile = profileById.get(shift.user_id);
                return (
                  <tr key={shift.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{profile?.full_name ?? "Unknown employee"}</p>
                      <p className="text-xs text-slate-500">{profile?.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      {new Date(shift.starts_at).toLocaleString()} —{" "}
                      {new Date(shift.ends_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      {shift.team ?? "No team"} · {shift.break_minutes} min
                      {shift.notes && <p className="text-xs text-slate-500">{shift.notes}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <form action={deleteWorkSchedule}>
                        <input name="scheduleId" type="hidden" value={shift.id} />
                        <button className="text-red-700 underline" type="submit">
                          Remove
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="px-5 py-12 text-center text-sm text-slate-500">
            No upcoming shifts are scheduled.
          </p>
        )}
      </section>
    </>
  );
}
