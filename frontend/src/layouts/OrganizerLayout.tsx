import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Building2,
  CalendarDays,
  FileText,
  Grid3x3,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X
} from "lucide-react";
import { useAuth } from "../features/auth/AuthContext";
import { BrandLogo } from "../components/BrandLogo";

const organizerNavItems = [
  { to: "/organizer", label: "Overview", icon: LayoutDashboard, ownerOnly: false },
  { to: "/organizer/events", label: "Events", icon: CalendarDays, ownerOnly: true },
  { to: "/organizer/venues", label: "Venues & Seating", icon: Grid3x3, ownerOnly: true },
  { to: "/organizer/profile", label: "Organization Profile", icon: Building2, ownerOnly: true },
  { to: "/organizer/documents", label: "Verification Documents", icon: FileText, ownerOnly: true },
  { to: "/organizer/team", label: "Team & Staff", icon: Users, ownerOnly: true }
];

export function OrganizerLayout({
  title,
  subtitle,
  children
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { profile, hasRole, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isOwner = hasRole("ORGANIZER");
  const visibleItems = organizerNavItems.filter((item) => !item.ownerOnly || isOwner);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white sticky top-0 z-20">
        <div className="flex h-14 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link to="/" className="focus:outline-none">
              <BrandLogo />
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right leading-tight">
              <div className="text-xs font-semibold text-slate-900">{profile?.fullName}</div>
              <div className="text-[11px] text-slate-500">{profile?.email}</div>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <aside
          className={`${
            mobileOpen ? "block" : "hidden"
          } w-64 shrink-0 border-r border-slate-200 bg-white p-4 lg:block`}
        >
          <div className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Organizer Portal
          </div>
          <nav className="space-y-1">
            {visibleItems.map((item) => {
              const active = location.pathname === item.to;
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-slate-900 text-white"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="flex-1 px-4 py-6 sm:px-8">
          <div className="mx-auto max-w-5xl">
            <div className="border-b border-slate-200 pb-4 mb-6">
              <h1 className="text-xl font-bold text-slate-900">{title}</h1>
              {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
