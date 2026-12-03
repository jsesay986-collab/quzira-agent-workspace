import { requireAdministrator } from "@/lib/auth/owner";
import WorkspaceShell from "@/components/layout/workspace-shell";

export const instant = false;

export default async function OwnerLayout({
  children,
}: LayoutProps<"/owner">) {
  const { profile } = await requireAdministrator();

  return (
    <WorkspaceShell
      fullName={profile.full_name}
      isAdmin
      role={profile.access_level}
    >
      {children}
    </WorkspaceShell>
  );
}
