"use client";

import { useState } from "react";
import { employeeSignOut } from "@/app/dashboard/actions";

const navigation = [
  { label: "Dashboard", icon: "home" },
  { label: "My attendance", icon: "clock" },
  { label: "My schedule", icon: "calendar" },
  { label: "Customer support", icon: "headset" },
  { label: "Knowledge base", icon: "book" },
  { label: "Announcements", icon: "megaphone" },
  { label: "My profile", icon: "user" },
] as const;

type IconName = (typeof navigation)[number]["icon"] | "menu" | "arrow";

function Icon({
  name,
  size = 20,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, React.ReactNode> = {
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

export default function EmployeeDashboard({
  fullName,
  role,
}: {
  fullName: string | null;
  role: string;
}) {
  const [active, setActive] = useState<(typeof navigation)[number]["label"]>(
    "Dashboard",
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function selectSection(label: (typeof navigation)[number]["label"]) {
    setActive(label);
    setMobileMenuOpen(false);
  }

  return (
    <div className="workspace">
      <aside className="sidebar">
        <a
          className="brand"
          href="#dashboard"
          onClick={() => selectSection("Dashboard")}
          aria-label="Quzira Agent Workspace home"
        >
          <span className="brand-word">
            QUZIRA<span className="brand-period">.</span>
          </span>
          <span className="brand-caption">AGENT WORKSPACE</span>
        </a>

        <div className="sidebar-divider" />
        <p className="nav-heading">WORKSPACE</p>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              key={item.label}
              className={`nav-item${active === item.label ? " is-active" : ""}`}
              onClick={() => selectSection(item.label)}
              aria-current={active === item.label ? "page" : undefined}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {active === item.label && <span className="nav-active-mark" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <span className="support-mark">
            <Icon name="headset" size={18} />
          </span>
          <div>
            <p className="support-title">Need a hand?</p>
            <p className="support-copy">Your team administrator can help.</p>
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
            <Icon name="menu" />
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
            {navigation.map((item) => (
              <button
                key={item.label}
                className={`nav-item${active === item.label ? " is-active" : ""}`}
                onClick={() => selectSection(item.label)}
                aria-current={active === item.label ? "page" : undefined}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        )}

        <main className="page-content">
          {active === "Dashboard" ? (
            <>
              <section className="welcome-row">
                <div>
                  <p className="welcome-kicker">YOUR WORKDAY, AT A GLANCE</p>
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
                    <Icon name="clock" size={21} />
                  </div>
                  <p className="card-label">Attendance</p>
                  <p className="card-value">Not connected</p>
                  <p className="card-detail">Attendance setup is coming soon</p>
                  <span className="status-dot" aria-hidden="true" />
                </article>
                <article className="overview-card">
                  <div className="card-icon schedule-icon">
                    <Icon name="calendar" size={21} />
                  </div>
                  <p className="card-label">My schedule</p>
                  <p className="card-value">Schedule unavailable</p>
                  <p className="card-detail">Your assigned shifts will appear here</p>
                </article>
                <article className="overview-card">
                  <div className="card-icon support-icon">
                    <Icon name="headset" size={21} />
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
                      <Icon name="clock" size={19} />
                    </span>
                  </div>
                  <div className="attendance-empty">
                    <div className="empty-clock">
                      <Icon name="clock" size={24} />
                    </div>
                    <div>
                      <p className="empty-title">Attendance isn&apos;t set up yet</p>
                      <p className="empty-copy">
                        Clock-in and break controls will be available when
                        secure employee access is configured.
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
                      <Icon name="headset" size={19} />
                    </span>
                    <span className="quick-link-text">
                      <span className="quick-link-title">Open Tawk.to</span>
                      <span className="quick-link-description">
                        Sign in to your authorized support account
                      </span>
                    </span>
                    <Icon name="arrow" size={17} />
                  </a>
                  <button
                    className="quick-link"
                    type="button"
                    onClick={() => selectSection("Knowledge base")}
                  >
                    <span className="quick-link-icon book-icon">
                      <Icon name="book" size={19} />
                    </span>
                    <span className="quick-link-text">
                      <span className="quick-link-title">Knowledge base</span>
                      <span className="quick-link-description">
                        Browse procedures and learning materials
                      </span>
                    </span>
                    <Icon name="arrow" size={17} />
                  </button>
                  <p className="tawk-note">
                    Tawk.to is a separate service. This link does not sync
                    accounts or attendance.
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
                    View announcements <Icon name="arrow" size={15} />
                  </button>
                </div>
                <div className="updates-empty">
                  <span className="updates-icon">
                    <Icon name="megaphone" size={19} />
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
                <Icon name="headset" size={25} />
              </span>
              <p className="section-kicker">CUSTOMER SUPPORT</p>
              <h2>Access Tawk.to</h2>
              <p className="section-page-copy">
                Sign in with the Tawk.to account authorized for you by your
                team administrator. Your Quzira account and Tawk.to credentials
                are managed separately.
              </p>
              <a
                className="button-primary external-button"
                href="https://dashboard.tawk.to/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Tawk.to <Icon name="arrow" size={17} />
              </a>
              <p className="section-disclaimer">
                This link does not create an account or synchronize activity
                with Quzira.
              </p>
            </section>
          ) : (
            <section className="section-page panel">
              <span className="section-page-icon">
                <Icon
                  name={
                    navigation.find((item) => item.label === active)?.icon ??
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
        </main>
      </div>
    </div>
  );
}
