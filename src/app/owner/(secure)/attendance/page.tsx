import { requireAdministrator } from "@/lib/auth/owner";
import { WorkspaceIcon } from "@/components/layout/workspace-shell";

export const instant = false;

function formatTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function workedMinutes(record: {
  clock_in_at: string;
  clock_out_at: string | null;
  attendance_breaks: { started_at: string; ended_at: string | null }[];
}) {
  if (!record.clock_out_at) return null;
  const total =
    Date.parse(record.clock_out_at) - Date.parse(record.clock_in_at);
  const breaks = record.attendance_breaks.reduce((sum, item) => {
    if (!item.ended_at) return sum;
    return sum + Date.parse(item.ended_at) - Date.parse(item.started_at);
  }, 0);
  return Math.max(0, Math.round((total - breaks) / 60000));
}

export default async function AttendancePage() {
  const { supabase } = await requireAdministrator();
  const today = new Date().toISOString().slice(0, 10);
  const dayStart = new Date(`${today}T00:00:00.000Z`).toISOString();
  const dayEnd = new Date(Date.parse(dayStart) + 24 * 60 * 60 * 1000).toISOString();
  const searchStart = new Date(
    Date.parse(dayStart) - 24 * 60 * 60 * 1000,
  ).toISOString();
  const [
    { data: records, error },
    { data: todayAttendance, error: todayError },
    { data: todaySchedules, error: scheduleError },
    { data: openRecords, error: openRecordsError },
  ] = await Promise.all([
    supabase
      .from("attendance")
      .select(
        "id, user_id, clock_in_at, clock_out_at, attendance_breaks(id, started_at, ended_at)",
      )
      .order("clock_in_at", { ascending: false })
      .limit(250),
    supabase
      .from("attendance")
      .select("id, user_id, clock_in_at, clock_out_at")
      .gte("clock_in_at", searchStart)
      .lt("clock_in_at", dayEnd),
    supabase
      .from("work_schedules")
      .select("id, user_id, starts_at, ends_at")
      .lt("starts_at", dayEnd)
      .gt("ends_at", dayStart),
    supabase
      .from("attendance")
      .select("id, user_id, clock_in_at, clock_out_at, attendance_breaks(id, ended_at)")
      .is("clock_out_at", null),
  ]);

  if (error || todayError || scheduleError || openRecordsError) {
    console.error("Company attendance could not be loaded:", {
      attendance: error?.code,
      todayAttendance: todayError?.code,
      schedules: scheduleError?.code,
      openRecords: openRecordsError?.code,
    });
    throw new Error("Company attendance could not be loaded.");
  }

  const userIds = [...new Set((records ?? []).map((record) => record.user_id))];
  const { data: profiles, error: profilesError } = userIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", userIds)
    : { data: [], error: null };

  if (profilesError) {
    console.error("Attendance employee details could not be loaded:", profilesError.code);
    throw new Error("Attendance employee details could not be loaded.");
  }

  const profileById = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile]),
  );
  const attendanceForDay = todayAttendance ?? [];
  const todayRecords = attendanceForDay.filter((record) =>
    record.clock_in_at.startsWith(today),
  );
  const working = openRecords ?? [];
  const onBreak = working.filter((record) =>
    record.attendance_breaks.some((breakEntry) => !breakEntry.ended_at),
  );
  const now = new Date().getTime();
  function attendanceForShift(shift: {
    user_id: string;
    starts_at: string;
    ends_at: string;
  }) {
    const shiftStart = Date.parse(shift.starts_at);
    const shiftEnd = Date.parse(shift.ends_at);
    return attendanceForDay.find((record) => {
      if (record.user_id !== shift.user_id) return false;
      const clockIn = Date.parse(record.clock_in_at);
      const clockOut = record.clock_out_at
        ? Date.parse(record.clock_out_at)
        : Number.POSITIVE_INFINITY;
      return clockIn <= shiftEnd && clockOut >= shiftStart;
    });
  }

  const lateShifts = (todaySchedules ?? []).filter((shift) => {
    if (Date.parse(shift.starts_at) > now) return false;
    const matchingAttendance = attendanceForShift(shift);
    return matchingAttendance
      ? Date.parse(matchingAttendance.clock_in_at) > Date.parse(shift.starts_at)
      : Date.parse(shift.ends_at) > now;
  }).length;
  const absentShifts = (todaySchedules ?? []).filter((shift) => {
    if (Date.parse(shift.ends_at) > now) return false;
    return !attendanceForShift(shift);
  }).length;

  return (
    <>
      <header className="mb-6">
        <p className="text-[10px] font-bold tracking-[0.15em] text-[#9a8355]">
          COMPANY OPERATIONS · UTC DAY
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
          Attendance
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Clock records use server-generated UTC timestamps. Working time
          subtracts completed breaks. Late means after scheduled start with no
          grace period; an ended shift with no matching clock-in is absent.
        </p>
      </header>
      <section className="overview-grid mb-6" aria-label="Attendance summary">
        {[
          { label: "Clock-ins today", value: todayRecords.length },
          { label: "Currently working", value: working.length },
          { label: "Currently on break", value: onBreak.length },
          { label: "Late shifts", value: lateShifts },
          { label: "Absences", value: absentShifts },
        ].map((metric) => (
          <article className="overview-card" key={metric.label}>
            <p className="card-label">{metric.label}</p>
            <p className="card-value">{metric.value}</p>
            <p className="card-detail">From recorded attendance</p>
          </article>
        ))}
      </section>
      <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        {(records ?? []).length ? (
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Clock in</th>
                <th className="px-4 py-3 font-medium">Clock out</th>
                <th className="px-4 py-3 font-medium">Breaks</th>
                <th className="px-4 py-3 font-medium">Worked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(records ?? []).map((record) => {
                const profile = profileById.get(record.user_id);
                const minutes = workedMinutes(record);
                return (
                  <tr key={record.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">
                        {profile?.full_name ?? "Unknown employee"}
                      </p>
                      <p className="text-xs text-slate-500">{profile?.email}</p>
                    </td>
                    <td className="px-4 py-3">{formatTime(record.clock_in_at)}</td>
                    <td className="px-4 py-3">
                      {record.clock_out_at
                        ? formatTime(record.clock_out_at)
                        : "Working"}
                    </td>
                    <td className="px-4 py-3">
                      {record.attendance_breaks.length}
                    </td>
                    <td className="px-4 py-3">
                      {minutes === null
                        ? "In progress"
                        : `${Math.floor(minutes / 60)}h ${minutes % 60}m`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="px-5 py-12 text-center">
            <WorkspaceIcon name="clock" size={26} />
            <p className="mt-3 text-sm text-slate-500">
              No attendance records have been recorded.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
