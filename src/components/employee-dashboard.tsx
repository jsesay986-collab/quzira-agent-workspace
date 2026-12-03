"use client";

import { useState } from "react";
import WorkspaceShell, {
  employeeNavigation,
  WorkspaceIcon,
  type EmployeeSection,
} from "./layout/workspace-shell";

export type AdminDashboardSummary = {
  totalEmployees: number;
  activeEmployees: number;
  pendingInvitations: number;
  awaitingApproval: number;
  suspendedEmployees: number;
};

export default function EmployeeDashboard({
  fullName,
  role,
  isAdmin,
  adminSummary,
  initialSection = "Dashboard",
}: {
  fullName: string | null;
  role: string;
  isAdmin: boolean;
  adminSummary: AdminDashboardSummary | null;
  initialSection?: EmployeeSection;
}) {
  const [active, setActive] = useState<EmployeeSection>(initialSection);

  function selectSection(section: EmployeeSection) {
    setActive(section);
  }

  return (
    <WorkspaceShell
      fullName={fullName}
      role={role}
      isAdmin={isAdmin}
      activeSection={active}
      onSelectSection={selectSection}
    >
      {active === "Dashboard" ? (
        <>
          {isAdmin && adminSummary && (
            <section
              aria-label="Company administration summary"
              className="overview-grid"
            >
              {[
                { label: "Employees", value: adminSummary.totalEmployees },
                { label: "Active employees", value: adminSummary.activeEmployees },
                {
                  label: "Pending invitations",
                  value: adminSummary.pendingInvitations,
                },
                {
                  label: "Awaiting approval",
                  value: adminSummary.awaitingApproval,
                },
                {
                  label: "Suspended employees",
                  value: adminSummary.suspendedEmployees,
                },
              ].map((metric) => (
                <article className="overview-card" key={metric.label}>
                  <p className="card-label">{metric.label}</p>
                  <p className="card-value">{metric.value}</p>
                  <p className="card-detail">Current Supabase records</p>
                </article>
              ))}
            </section>
          )}

          <section className="welcome-row">
            <div>
              <p className="welcome-kicker">
                {isAdmin ? "COMPANY OPERATIONS" : "YOUR WORKDAY, AT A GLANCE"}
              </p>
              <h2 className="welcome-title">
                Welcome to your <span>workspace.</span>
              </h2>
              <p className="welcome-copy">
                Your home for the tools and information you need at Quzira.
              </p>
            </div>
            <div className="welcome-emblem" aria-hidden="true">
              <span>Q</span>
            </div>
          </section>

          <section className="overview-grid" aria-label="Workspace overview">
            <article className="overview-card attendance-card">
              <div className="card-icon attendance-icon">
                <WorkspaceIcon name="clock" size={21} />
              </div>
              <p className="card-label">Attendance</p>
              <p className="card-value">Not connected</p>
              <p className="card-detail">Attendance setup is coming soon</p>
              <span className="status-dot" aria-hidden="true" />
            </article>
            <article className="overview-card">
              <div className="card-icon schedule-icon">
                <WorkspaceIcon name="calendar" size={21} />
              </div>
              <p className="card-label">My schedule</p>
              <p className="card-value">Schedule unavailable</p>
              <p className="card-detail">
                Your assigned shifts will appear here
              </p>
            </article>
            <article className="overview-card">
              <div className="card-icon support-icon">
                <WorkspaceIcon name="headset" size={21} />
              </div>
              <p className="card-label">Customer support</p>
              <p className="card-value">Tawk.to</p>
              <p className="card-detail">Open the support platform</p>
            </article>
          </section>

          <section className="content-grid">
            <article className="panel attendance-panel">
              <div className="panel-heading">
                <div>
                  <p className="section-kicker">DAILY OPERATIONS</p>
                  <h2>Attendance center</h2>
                </div>
                <span className="panel-icon">
                  <WorkspaceIcon name="clock" size={19} />
                </span>
              </div>
              <div className="attendance-empty">
                <div className="empty-clock">
                  <WorkspaceIcon name="clock" size={24} />
                </div>
                <div>
                  <p className="empty-title">Attendance isn&apos;t set up yet</p>
                  <p className="empty-copy">
                    Clock-in and break controls will be available when secure
                    employee access is configured.
                  </p>
                </div>
              </div>
              <div className="attendance-actions">
                <button className="button-primary" type="button" disabled>
                  Clock in
                </button>
                <button className="button-secondary" type="button" disabled>
                  Start break
                </button>
              </div>
              <p className="honesty-note">
                Attendance actions are disabled until connected to the
                attendance service.
              </p>
            </article>

            <article className="panel quick-panel">
              <div className="panel-heading">
                <div>
                  <p className="section-kicker">GET STARTED</p>
                  <h2>Quick access</h2>
                </div>
              </div>
              <a
                className="quick-link tawk-link"
                href="https://dashboard.tawk.to/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="quick-link-icon">
                  <WorkspaceIcon name="headset" size={19} />
                </span>
                <span className="quick-link-text">
                  <span className="quick-link-title">Open Tawk.to</span>
                  <span className="quick-link-description">
                    Sign in to your authorized support account
                  </span>
                </span>
                <WorkspaceIcon name="arrow" size={17} />
              </a>
              <button
                className="quick-link"
                type="button"
                onClick={() => selectSection("Knowledge base")}
              >
                <span className="quick-link-icon book-icon">
                  <WorkspaceIcon name="book" size={19} />
                </span>
                <span className="quick-link-text">
                  <span className="quick-link-title">Knowledge base</span>
                  <span className="quick-link-description">
                    Browse procedures and learning materials
                  </span>
                </span>
                <WorkspaceIcon name="arrow" size={17} />
              </button>
              <p className="tawk-note">
                Tawk.to is a separate service. This link does not sync accounts
                or attendance.
              </p>
            </article>
          </section>

          <section className="panel updates-panel">
            <div className="panel-heading">
              <div>
                <p className="section-kicker">STAY INFORMED</p>
                <h2>Company updates</h2>
              </div>
              <button
                className="text-link"
                type="button"
                onClick={() => selectSection("Announcements")}
              >
                View announcements <WorkspaceIcon name="arrow" size={15} />
              </button>
            </div>
            <div className="updates-empty">
              <span className="updates-icon">
                <WorkspaceIcon name="megaphone" size={19} />
              </span>
              <div>
                <p className="empty-title">No announcements to show</p>
                <p className="empty-copy">
                  Published company updates will appear here.
                </p>
              </div>
            </div>
          </section>
        </>
      ) : active === "Customer support" ? (
        <section className="section-page panel">
          <span className="section-page-icon">
            <WorkspaceIcon name="headset" size={25} />
          </span>
          <p className="section-kicker">CUSTOMER SUPPORT</p>
          <h2>Access Tawk.to</h2>
          <p className="section-page-copy">
            Sign in with the Tawk.to account authorized for you by your team
            administrator. Your Quzira account and Tawk.to credentials are
            managed separately.
          </p>
          <a
            className="button-primary external-button"
            href="https://dashboard.tawk.to/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open Tawk.to <WorkspaceIcon name="arrow" size={17} />
          </a>
          <p className="section-disclaimer">
            This link does not create an account or synchronize activity with
            Quzira.
          </p>
        </section>
      ) : (
        <section className="section-page panel">
          <span className="section-page-icon">
            <WorkspaceIcon
              name={
                employeeNavigation.find((item) => item.label === active)?.icon ??
                "home"
              }
              size={25}
            />
          </span>
          <p className="section-kicker">QUZIRA AGENT WORKSPACE</p>
          <h2>{active}</h2>
          <p className="section-page-copy">
            This workspace area will be available in a later implementation
            stage. No employee or company data is being shown here yet.
          </p>
          <button
            className="button-secondary return-button"
            type="button"
            onClick={() => selectSection("Dashboard")}
          >
            Return to dashboard
          </button>
        </section>
      )}
      <footer className="page-footer">
        <span>QUZIRA GROUP</span>
        <span>Internal employee workspace</span>
      </footer>
    </WorkspaceShell>
  );
}
