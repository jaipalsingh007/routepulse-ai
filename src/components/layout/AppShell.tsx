"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Compass,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Navigation,
  ShieldCheck,
  Truck,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/types";

interface AppShellProps {
  user: SessionUser;
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Array<SessionUser["role"]>;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Command Center",
    icon: LayoutDashboard,
    roles: ["ADMIN", "FLEET_MANAGER"],
  },
  {
    href: "/planner",
    label: "Route Planner",
    icon: Compass,
    roles: ["ADMIN", "FLEET_MANAGER"],
  },
  {
    href: "/fleet",
    label: "Fleet & Fuel",
    icon: Truck,
    roles: ["ADMIN", "FLEET_MANAGER"],
  },
  {
    href: "/driver",
    label: "Driver Panel",
    icon: Navigation,
    roles: ["ADMIN", "FLEET_MANAGER", "DRIVER"],
  },
  {
    href: "/analytics",
    label: "Analytics & ESG",
    icon: BarChart3,
    roles: ["ADMIN", "FLEET_MANAGER"],
  },
  {
    href: "/admin",
    label: "Admin Console",
    icon: ShieldCheck,
    roles: ["ADMIN", "FLEET_MANAGER"],
  },
];

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex bg-[#070b14] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800/80 bg-[#0b1120]">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-800/80">
          <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="font-semibold tracking-tight text-slate-100">
              RoutePulse <span className="text-emerald-400">AI</span>
            </div>
            <div className="text-xs text-slate-400">BLR Smart Logistics</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-800/80">
            <Link
              href="/track/RP-1001"
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm text-cyan-300 hover:bg-cyan-500/10 border border-cyan-500/20 transition-colors"
            >
              <span>Public Live Tracker</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-800/80 bg-[#090e1a]">
          <div className="flex items-center gap-3 mb-3">
            <div
              className="h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold text-slate-950 shrink-0"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.name
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium truncate text-slate-100">
                {user.name}
              </div>
              <div className="text-xs font-mono text-emerald-400">
                {user.role}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-rose-500/20 hover:text-rose-300 border border-slate-700/80 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Header + Main */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#0b1120]/95 backdrop-blur border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-emerald-400" />
            <span className="font-semibold text-sm">
              RoutePulse <span className="text-emerald-400">AI</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="p-2 rounded-lg bg-slate-800 text-slate-200"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {mobileOpen ? (
          <div className="lg:hidden fixed inset-0 top-14 z-40 bg-[#0b1120] p-4 space-y-2 overflow-y-auto">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium ${
                    active
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "text-slate-300 bg-slate-900/50"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/track/RP-1001"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between px-4 py-3 rounded-xl text-sm text-cyan-300 bg-cyan-500/10 border border-cyan-500/20"
            >
              <span>Public Live Tracker</span>
              <ExternalLink className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium bg-rose-500/15 text-rose-300 border border-rose-500/30"
            >
              <LogOut className="h-4 w-4" />
              Sign Out ({user.name})
            </button>
          </div>
        ) : null}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
