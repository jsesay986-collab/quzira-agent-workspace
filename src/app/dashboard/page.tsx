import EmployeeDashboard from "@/components/employee-dashboard";
import { requireActiveEmployee } from "@/lib/auth/owner";

export const instant = false;

export default async function DashboardPage() {
  const { profile } = await requireActiveEmployee();

  return (
    <EmployeeDashboard
      fullName={profile.full_name}
      role={profile.role}
    />
  );
}
