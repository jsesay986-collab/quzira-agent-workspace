import EmployeeDashboard, {
  type AdminDashboardSummary,
} from "@/components/employee-dashboard";
import { redirect } from "next/navigation";
import { requireActiveEmployee } from "@/lib/auth/owner";
import { employeeNavigation } from "@/components/layout/workspace-shell";

export const instant = false;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; error?: string; message?: string }>;
}) {
  const [{ section, error, message }, { profile, supabase, user }] =
    await Promise.all([
      searchParams,
      requireActiveEmployee(),
    ]);
  const initialSection =
    employeeNavigation.find((item) => item.label === section)?.label ??
    "Dashboard";
  let isAdmin = profile.access_level === "administrator";
  let adminSummary: AdminDashboardSummary | null = null;

  if (isAdmin) {
    const { data: authorizedAdmin, error: authorizationError } =
      await supabase.rpc("is_platform_admin");

    if (authorizationError) {
      console.error(
        "Administrator dashboard authorization check failed:",
        authorizationError.code,
      );
      await supabase.auth.signOut();
      redirect("/login?error=database-setup");
    }

    isAdmin = authorizedAdmin;
  }

  if (isAdmin) {
    const [
      { count: totalEmployees, error: totalError },
      { count: activeEmployees, error: activeError },
      { count: pendingInvitations, error: pendingError },
      { count: awaitingApproval, error: approvalError },
      { count: suspendedEmployees, error: suspendedError },
      { data: activeAttendance, error: attendanceSummaryError },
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
        .from("attendance")
        .select("id, attendance_breaks(id, ended_at)")
        .is("clock_out_at", null),
    ]);

    if (
      totalError ||
      activeError ||
      pendingError ||
      approvalError ||
      suspendedError ||
      attendanceSummaryError
    ) {
      throw new Error("Company overview data could not be loaded.");
    }

    adminSummary = {
      totalEmployees: totalEmployees ?? 0,
      activeEmployees: activeEmployees ?? 0,
      pendingInvitations: pendingInvitations ?? 0,
      awaitingApproval: awaitingApproval ?? 0,
      suspendedEmployees: suspendedEmployees ?? 0,
      currentlyWorking: (activeAttendance ?? []).filter(
        (record) =>
          !record.attendance_breaks.some((breakEntry) => !breakEntry.ended_at),
      ).length,
      currentlyOnBreak: (activeAttendance ?? []).filter((record) =>
        record.attendance_breaks.some((breakEntry) => !breakEntry.ended_at),
      ).length,
    };
  }

  const [
    { data: employeeRecord, error: employeeRecordError },
    { data: attendance, error: attendanceError },
    { data: schedules, error: schedulesError },
    { data: leaveRequests, error: leaveError },
  ] = await Promise.all([
    supabase
      .from("employees")
      .select("phone")
      .eq("auth_user_id", user.id)
      .maybeSingle(),
    supabase
      .from("attendance")
      .select(
        "id, clock_in_at, clock_out_at, attendance_breaks(id, started_at, ended_at)",
      )
      .eq("user_id", user.id)
      .order("clock_in_at", { ascending: false })
      .limit(30),
    supabase
      .from("work_schedules")
      .select("id, starts_at, ends_at, break_minutes, team, notes")
      .eq("user_id", user.id)
      .gte("ends_at", new Date().toISOString())
      .order("starts_at", { ascending: true })
      .limit(30),
    supabase
      .from("leave_requests")
      .select("id, starts_on, ends_on, reason, status, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  if (employeeRecordError || attendanceError || schedulesError || leaveError) {
    console.error("Personal workspace data load failed:", {
      employee: employeeRecordError?.code,
      attendance: attendanceError?.code,
      schedules: schedulesError?.code,
      leave: leaveError?.code,
    });
    await supabase.auth.signOut();
    redirect("/login?error=database-setup");
  }

  return (
    <EmployeeDashboard
      key={initialSection}
      fullName={profile.full_name}
      email={user.email ?? ""}
      role={profile.access_level}
      isAdmin={isAdmin}
      adminSummary={adminSummary}
      initialSection={initialSection}
      attendance={attendance ?? []}
      schedules={schedules ?? []}
      leaveRequests={leaveRequests ?? []}
      phone={employeeRecord?.phone ?? ""}
      actionError={error}
      actionMessage={message}
    />
  );
}
