import Link from "next/link";
import { requirePlatformOwner } from "@/lib/auth/owner";
import { ownerSignOut } from "./sign-out";

export const instant = false;

const navigation = [
  { href: "/owner", label: "Overview" },
  { href: "/owner/employees", label: "Employee management" },
  { href: "/owner/employees/new", label: "Add new employee" },
  { href: "/owner/invitations", label: "Invitations" },
];

export default async function OwnerLayout({
  children,
}: LayoutProps<"/owner">) {
  const { user } = await requirePlatformOwner();

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-slate-800 lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="bg-[#10233f] px-5 py-5 text-white lg:flex lg:min-h-screen lg:flex-col lg:px-5 lg:py-7">
        <Link href="/owner" className="text-xl font-bold tracking-[0.1em]">
          QUZIRA<span className="text-[#c9a45c]">.</span>
        </Link>
        <p className="mt-1 text-[9px] font-semibold tracking-[0.17em] text-slate-400">
          OWNER CONTROL PANEL
        </p>
        <nav
          aria-label="Owner navigation"
          className="mt-6 flex gap-1 overflow-x-auto lg:mt-10 lg:flex-col lg:overflow-visible"
        >
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-md px-3 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-4 border-t border-white/10 pt-4 lg:mt-auto">
          <p className="truncate text-[10px] text-slate-400">{user.email}</p>
          <form action={ownerSignOut} className="mt-3">
            <button
              className="text-xs font-medium text-[#dfc384] hover:text-white"
              type="submit"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
        {children}
      </main>
    </div>
  );
}
