"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { employeeSignOut } from "@/app/dashboard/actions";
import type { AccessLevel } from "@/lib/auth/roles";

export const employeeNavigation = [
  { label: "Dashboard", icon: "home" },
  { label: "My attendance", icon: "clock" },
  { label: "My schedule", icon: "calendar" },
  { label: "My leave", icon: "calendar" },
  { label: "Customer support", icon: "headset" },
  { label: "Knowledge base", icon: "book" },
  { label: "Announcements", icon: "megaphone" },
  { label: "My profile", icon: "user" },
] as const;

export type EmployeeSection = (typeof employeeNavigation)[number]["label"];
export type WorkspaceIconName =
  | EmployeeSectionIcon
  | "users"
  | "mail"
  | "menu"
  | "arrow";

type EmployeeSectionIcon = (typeof employeeNavigation)[number]["icon"];

export function WorkspaceIcon({
  name,
  size = 20,
}: {
  name: WorkspaceIconName;
  size?: number;
}) {
  const paths: Record<WorkspaceIconName, ReactNode> = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v11h14V9M9 20v-6h6v6" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18" />
      </>
    ),
    headset: (
      <>
        <path d="M3 14v-2a9 9 0 0 1 18 0v2" />
        <path d="M5 14h2v6H6a3 3 0 0 1-3-3v-1a2 2 0 0 1 2-2ZM19 14h-2v6h1a3 3 0 0 0 3-3v-1a2 2 0 0 0-2-2ZM17 20a5 5 0 0 1-5 2" />
      </>
    ),
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" />
        <path d="M4 16h16M8 7h8M8 11h6" />
      </>
    ),
    megaphone: (
      <>
        <path d="m3 11 18-5v12L3 13z" />
        <path d="m7 14 2 7h4l-2-6M21 10v4" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

const administrationNavigation = [
  { href: "/owner/employees", label: "Employee management", icon: "users" },
  { href: "/owner/invitations", label: "Invitations", icon: "mail" },
  { href: "/owner/attendance", label: "Attendance", icon: "clock" },
  { href: "/owner/schedules", label: "Schedules", icon: "calendar" },
  { href: "/owner/leave-requests", label: "Leave requests", icon: "mail" },
] as const;

export default function WorkspaceShell({
  fullName,
  role,
  isAdmin,
  children,
  activeSection,
  onSelectSection,
}: {
  fullName: string | null;
  role: AccessLevel;
  isAdmin: boolean;
  children: ReactNode;
  activeSection?: string;
  onSelectSection?: (section: EmployeeSection) => void;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const routeSection = pathname.startsWith("/owner/employees")
    ? "Employee management"
    : pathname.startsWith("/owner/invitations")
      ? "Invitations"
      : pathname.startsWith("/owner/attendance")
        ? "Attendance"
        : pathname.startsWith("/owner/schedules")
          ? "Schedules"
          : pathname.startsWith("/owner/leave-requests")
            ? "Leave requests"
      : "Dashboard";
  const active = activeSection ?? routeSection;

  function getSectionHref(section: EmployeeSection) {
    return section === "Dashboard"
      ? "/dashboard"
      : `/dashboard?section=${encodeURIComponent(section)}`;
  }

  function renderEmployeeItem(item: (typeof employeeNavigation)[number]) {
    const className = `nav-item${active === item.label ? " is-active" : ""}`;
    if (onSelectSection) {
      return (
        <button
          key={item.label}
          className={className}
          onClick={() => {
            onSelectSection(item.label);
            setMobileMenuOpen(false);
          }}
          aria-current={active === item.label ? "page" : undefined}
        >
          <WorkspaceIcon name={item.icon} />
          <span>{item.label}</span>
          {active === item.label && <span className="nav-active-mark" />}
        </button>
      );
    }

    return (
      <Link
        key={item.label}
        href={getSectionHref(item.label)}
        className={className}
        onClick={() => setMobileMenuOpen(false)}
        aria-current={active === item.label ? "page" : undefined}
      >
        <WorkspaceIcon name={item.icon} />
        <span>{item.label}</span>
        {active === item.label && <span className="nav-active-mark" />}
      </Link>
    );
  }

  function renderAdministrationItem(
    item: (typeof administrationNavigation)[number],
  ) {
    const selected =
      active === item.label ||
      (item.label === "Employee management" &&
        pathname.startsWith("/owner/employees"));
    return (
      <Link
        key={item.href}
        href={item.href}
        className={`nav-item${selected ? " is-active" : ""}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-current={selected ? "page" : undefined}
      >
        <WorkspaceIcon name={item.icon} />
        <span>{item.label}</span>
        {selected && <span className="nav-active-mark" />}
      </Link>
    );
  }

  function renderNavigation() {
    return (
      <>
        {employeeNavigation.map(renderEmployeeItem)}
        {isAdmin && (
          <>
            <p className="nav-heading mt-5">ADMINISTRATION</p>
            {administrationNavigation.map(renderAdministrationItem)}
          </>
        )}
      </>
    );
  }

  return (
    <div className="workspace">
      <aside className="sidebar">
        <Link
          className="brand"
          href="/dashboard"
          aria-label="Quzira Agent Workspace home"
        >
          <span className="brand-word">
            QUZIRA<span className="brand-period">.</span>
          </span>
          <span className="brand-caption">AGENT WORKSPACE</span>
        </Link>

        <div className="sidebar-divider" />
        <p className="nav-heading">WORKSPACE</p>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {renderNavigation()}
        </nav>

        <div className="sidebar-bottom">
          <span className="support-mark">
            <WorkspaceIcon name="headset" size={18} />
          </span>
          <div>
            <p className="support-title">Need a hand?</p>
            <p className="support-copy">Contact your team administrator.</p>
          </div>
        </div>
        <p className="sidebar-footnote">QUZIRA GROUP · INTERNAL</p>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
          >
            <WorkspaceIcon name="menu" />
          </button>
          <div className="topbar-title">
            <p className="eyebrow">QUZIRA GROUP</p>
            <h1>{active}</h1>
          </div>
          <div className="topbar-profile">
            <span className="profile-avatar" aria-hidden="true">
              {fullName?.charAt(0).toUpperCase() ?? "Q"}
            </span>
            <span className="profile-label">
              <span className="profile-name">{fullName ?? "Employee"}</span>
              <span className="profile-role">
                {role.replaceAll("_", " ")}
              </span>
            </span>
            <form action={employeeSignOut} className="ml-3">
              <button
                className="text-xs font-medium text-slate-500 hover:text-[#10233f]"
                type="submit"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        {mobileMenuOpen && (
          <nav className="mobile-nav" aria-label="Mobile navigation">
            {renderNavigation()}
          </nav>
        )}

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
