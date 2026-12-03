"use client";

import { useState } from "react";
import WorkspaceShell, {
  employeeNavigation,
  WorkspaceIcon,
  type EmployeeSection,
} from "./layout/workspace-shell";
import {
  employeeCancelLeaveRequest,
  employeeClockIn,
  employeeClockOut,
  employeeEndBreak,
  employeeStartBreak,
  employeeSubmitLeaveRequest,
  employeeUpdateOwnProfile,
} from "@/app/dashboard/actions";
import type { AccessLevel } from "@/lib/auth/roles";

type AttendanceBreak = {
  id: string;
  started_at: string;
  ended_at: string | null;
};

type AttendanceEntry = {
  id: string;
  clock_in_at: string;
  clock_out_at: string | null;
  attendance_breaks: AttendanceBreak[];
};

type ScheduleEntry = {
  id: string;
  starts_at: string;
  ends_at: string;
  break_minutes: number;
  team: string | null;
  notes: string | null;
};

type LeaveRequestEntry = {
  id: string;
  starts_on: string;
  ends_on: string;
  reason: string;
  status: string;
  created_at: string;
};

export type AdminDashboardSummary = {
  totalEmployees: number;
  activeEmployees: number;
  pendingInvitations: number;
  awaitingApproval: number;
  suspendedEmployees: number;
  currentlyWorking: number;
  currentlyOnBreak: number;
};

export default function EmployeeDashboard({
  fullName,
  email,
  role,
  isAdmin,
  adminSummary,
  initialSection = "Dashboard",
  attendance,
  schedules,
  leaveRequests,
  phone,
  actionError,
  actionMessage,
}: {
  fullName: string | null;
  email: string;
  role: AccessLevel;
  isAdmin: boolean;
  adminSummary: AdminDashboardSummary | null;
  initialSection?: EmployeeSection;
  attendance: AttendanceEntry[];
  schedules: ScheduleEntry[];
  leaveRequests: LeaveRequestEntry[];
  phone: string;
  actionError?: string;
  actionMessage?: string;
}) {
  const [active, setActive] = useState<EmployeeSection>(initialSection);
  const activeAttendance = attendance.find((entry) => !entry.clock_out_at);
  const activeBreak = activeAttendance?.attendance_breaks.find(
    (breakEntry) => !breakEntry.ended_at,
  );

  function formatDateTime(value: string) {
    return new Date(value).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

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
                {
                  label: "Currently working",
                  value: adminSummary.currentlyWorking,
                },
                {
                  label: "On break",
                  value: adminSummary.currentlyOnBreak,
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
              <p className="card-value">
                {activeBreak
                  ? "On break"
                  : activeAttendance
                    ? "Clocked in"
                    : "Clocked out"}
              </p>
              <p className="card-detail">
                {activeAttendance
                  ? `Since ${formatDateTime(activeAttendance.clock_in_at)}`
                  : "No active shift"}
              </p>
              <span className="status-dot" aria-hidden="true" />
            </article>
            <article className="overview-card">
              <div className="card-icon schedule-icon">
                <WorkspaceIcon name="calendar" size={21} />
              </div>
              <p className="card-label">My schedule</p>
              <p className="card-value">
                {schedules[0]
                  ? new Date(schedules[0].starts_at).toLocaleDateString()
                  : "No upcoming shift"}
              </p>
              <p className="card-detail">
                {schedules[0]
                  ? `${new Date(schedules[0].starts_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} start`
                  : "No shifts are currently assigned"}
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
              {actionError === "attendance" && (
                <p role="alert" className="my-4 rounded-md bg-red-50 p-3 text-sm text-red-800">
                  Attendance could not be updated. Check your current shift status.
                </p>
              )}
              {actionMessage === "attendance" && (
                <p role="status" className="my-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
                  Attendance status updated.
                </p>
              )}
              <p className="my-5 text-sm text-slate-600">
                {activeAttendance
                  ? `Clocked in at ${formatDateTime(activeAttendance.clock_in_at)}.`
                  : "You are currently clocked out."}
                {activeBreak && " Your break is in progress."}
              </p>
              <div className="attendance-actions">
                {!activeAttendance ? (
                  <form action={employeeClockIn}>
                    <button className="button-primary" type="submit">
                      Clock in
                    </button>
                  </form>
                ) : (
                  <>
                    <form
                      action={activeBreak ? employeeEndBreak : employeeStartBreak}
                    >
                      <button className="button-secondary" type="submit">
                        {activeBreak ? "End break" : "Start break"}
                      </button>
                    </form>
                    {!activeBreak && (
                      <form action={employeeClockOut}>
                        <button className="button-primary" type="submit">
                          Clock out
                        </button>
                      </form>
                    )}
                  </>
                )}
              </div>
              <button
                className="text-link mt-4"
                type="button"
                onClick={() => selectSection("My attendance")}
              >
                View attendance history <WorkspaceIcon name="arrow" size={15} />
              </button>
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
      ) : active === "My attendance" ? (
        <section className="space-y-5">
          <div className="panel">
            <div className="panel-heading">
              <div>
                <p className="section-kicker">DAILY OPERATIONS</p>
                <h2>Attendance and breaks</h2>
              </div>
              <span className="panel-icon">
                <WorkspaceIcon name="clock" size={19} />
              </span>
            </div>
            {actionError === "attendance" && (
              <p role="alert" className="my-4 rounded-md bg-red-50 p-3 text-sm text-red-800">
                The attendance action could not be recorded. Refresh and check your current shift status.
              </p>
            )}
            {actionMessage === "attendance" && (
              <p role="status" className="my-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
                Attendance status updated.
              </p>
            )}
            <p className="my-4 text-sm text-slate-600">
              {activeAttendance
                ? `Clocked in at ${formatDateTime(activeAttendance.clock_in_at)}.`
                : "You are currently clocked out."}
              {activeBreak && " You are currently on break."}
            </p>
            <div className="attendance-actions">
              {!activeAttendance ? (
                <form action={employeeClockIn}>
                  <button className="button-primary" type="submit">
                    Clock in
                  </button>
                </form>
              ) : (
                <>
                  <form action={activeBreak ? employeeEndBreak : employeeStartBreak}>
                    <button className="button-secondary" type="submit">
                      {activeBreak ? "End break" : "Start break"}
                    </button>
                  </form>
                  {!activeBreak && (
                    <form action={employeeClockOut}>
                      <button className="button-primary" type="submit">
                        Clock out
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="panel">
            <div className="panel-heading">
              <div>
                <p className="section-kicker">YOUR RECORDS</p>
                <h2>Recent attendance</h2>
              </div>
            </div>
            {attendance.length ? (
              <ul className="divide-y divide-slate-100">
                {attendance.map((entry) => (
                  <li className="py-3 text-sm" key={entry.id}>
                    <p className="font-medium text-slate-800">
                      {formatDateTime(entry.clock_in_at)}
                      {" — "}
                      {entry.clock_out_at
                        ? formatDateTime(entry.clock_out_at)
                        : "In progress"}
                    </p>
                    <p className="mt-1 text-slate-500">
                      {entry.attendance_breaks.length} recorded break
                      {entry.attendance_breaks.length === 1 ? "" : "s"}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-5 text-sm text-slate-500">
                No attendance records yet.
              </p>
            )}
          </div>
        </section>
      ) : active === "My schedule" ? (
        <section className="panel">
          <p className="section-kicker">YOUR WORK WEEK</p>
          <h2 className="text-xl font-semibold text-[#10233f]">My schedule</h2>
          {schedules.length ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {schedules.map((shift) => (
                <li className="py-3 text-sm" key={shift.id}>
                  <p className="font-medium text-slate-800">
                    {formatDateTime(shift.starts_at)}
                    {" — "}
                    {formatDateTime(shift.ends_at)}
                  </p>
                  <p className="mt-1 text-slate-500">
                    {shift.team ?? "Assigned shift"} · {shift.break_minutes} min break
                  </p>
                  {shift.notes && (
                    <p className="mt-1 text-slate-500">{shift.notes}</p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              No upcoming shifts have been assigned.
            </p>
          )}
        </section>
      ) : active === "My leave" ? (
        <section className="space-y-5">
          <div className="panel">
            <p className="section-kicker">TIME AWAY</p>
            <h2 className="text-xl font-semibold text-[#10233f]">
              Request leave
            </h2>
            {actionError === "leave" && (
              <p role="alert" className="my-4 rounded-md bg-red-50 p-3 text-sm text-red-800">
                The leave request could not be submitted. Check the dates and try again.
              </p>
            )}
            {actionMessage === "leave-submitted" && (
              <p role="status" className="my-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
                Your leave request was submitted for review.
              </p>
            )}
            {actionMessage === "leave-cancelled" && (
              <p role="status" className="my-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
                Your pending leave request was cancelled.
              </p>
            )}
            <form action={employeeSubmitLeaveRequest} className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-slate-700">
                Start date
                <input className="mt-1 block h-10 w-full rounded-md border border-slate-300 px-3" name="startsOn" required type="date" />
              </label>
              <label className="text-sm text-slate-700">
                End date
                <input className="mt-1 block h-10 w-full rounded-md border border-slate-300 px-3" name="endsOn" required type="date" />
              </label>
              <label className="text-sm text-slate-700 sm:col-span-2">
                Reason
                <textarea className="mt-1 block min-h-24 w-full rounded-md border border-slate-300 p-3" maxLength={2000} minLength={3} name="reason" required />
              </label>
              <button className="button-primary sm:col-span-2 sm:justify-self-start" type="submit">
                Submit request
              </button>
            </form>
          </div>
          <div className="panel">
            <p className="section-kicker">YOUR REQUESTS</p>
            <h2 className="text-xl font-semibold text-[#10233f]">Leave history</h2>
            {leaveRequests.length ? (
              <ul className="mt-4 divide-y divide-slate-100">
                {leaveRequests.map((request) => (
                  <li className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm" key={request.id}>
                    <div>
                      <p className="font-medium text-slate-800">
                        {request.starts_on} — {request.ends_on} · {request.status}
                      </p>
                      <p className="mt-1 text-slate-500">{request.reason}</p>
                    </div>
                    {request.status === "pending" && (
                      <form action={employeeCancelLeaveRequest}>
                        <input name="requestId" type="hidden" value={request.id} />
                        <button className="text-sm font-medium text-red-700 underline" type="submit">
                          Cancel
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-slate-500">No leave requests yet.</p>
            )}
          </div>
        </section>
      ) : active === "My profile" ? (
        <section className="panel max-w-2xl">
          <p className="section-kicker">ACCOUNT</p>
          <h2 className="text-xl font-semibold text-[#10233f]">My profile</h2>
          <p className="mt-2 text-sm text-slate-500">
            Your account permission is{" "}
            <span className="font-medium">{role}</span>. Only an administrator
            can change account permissions.
          </p>
          {actionError === "profile" && (
            <p
              role="alert"
              className="my-4 rounded-md bg-red-50 p-3 text-sm text-red-800"
            >
              Profile changes could not be saved.
            </p>
          )}
          {actionMessage === "profile-updated" && (
            <p
              role="status"
              className="my-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800"
            >
              Profile updated.
            </p>
          )}
          <form action={employeeUpdateOwnProfile} className="mt-5 grid gap-4">
            <label className="text-sm text-slate-700">
              Full name
              <input
                autoComplete="name"
                className="mt-1 block h-10 w-full rounded-md border border-slate-300 px-3"
                defaultValue={fullName ?? ""}
                maxLength={120}
                minLength={2}
                name="fullName"
                required
              />
            </label>
            <label className="text-sm text-slate-700">
              Email address
              <input
                className="mt-1 block h-10 w-full rounded-md border border-slate-300 bg-slate-50 px-3 text-slate-500"
                readOnly
                value={email}
              />
            </label>
            <label className="text-sm text-slate-700">
              Phone number
              <input
                autoComplete="tel"
                className="mt-1 block h-10 w-full rounded-md border border-slate-300 px-3"
                defaultValue={phone}
                maxLength={40}
                name="phone"
                type="tel"
              />
            </label>
            <button
              className="button-primary sm:justify-self-start"
              type="submit"
            >
              Save profile
            </button>
          </form>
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
