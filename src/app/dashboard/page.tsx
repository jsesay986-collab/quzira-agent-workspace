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
  searchParams: Promise<{ section?: string }>;
}) {
  const [{ section }, { profile, supabase }] = await Promise.all([
    searchParams,
    requireActiveEmployee(),
  ]);
  const initialSection =
    employeeNavigation.find((item) => item.label === section)?.label ??
    "Dashboard";
  let isAdmin = profile.role === "super_administrator";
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
    ]);

    if (
      totalError ||
      activeError ||
      pendingError ||
      approvalError ||
      suspendedError
    ) {
      throw new Error("Company overview data could not be loaded.");
    }

    adminSummary = {
      totalEmployees: totalEmployees ?? 0,
      activeEmployees: activeEmployees ?? 0,
      pendingInvitations: pendingInvitations ?? 0,
      awaitingApproval: awaitingApproval ?? 0,
      suspendedEmployees: suspendedEmployees ?? 0,
    };
  }

  return (
    <EmployeeDashboard
      fullName={profile.full_name}
      role={profile.role}
      isAdmin={isAdmin}
      adminSummary={adminSummary}
      initialSection={initialSection}
    />
  );
}
