"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Lock,
  Navigation,
  Search,
  Shield,
  Truck,
} from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "Fleet Manager",
    email: "dispatcher@routepulse.in",
    role: "FLEET_MANAGER",
    desc: "Plan batches, run 3-mode Pareto VRP, simulate disruptions",
    color: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  },
  {
    label: "System Admin",
    email: "admin@routepulse.in",
    role: "ADMIN",
    desc: "Full platform access, user roles, fleet tariffs & audit logs",
    color: "border-indigo-500/40 bg-indigo-500/10 text-indigo-300",
  },
  {
    label: "Driver (Cargo Bike)",
    email: "driver.karthik@routepulse.in",
    role: "DRIVER",
    desc: "View assigned route, mark POD status & report road issues",
    color: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("dispatcher@routepulse.in");
  const [password, setPassword] = useState("RoutePulse@2026");
  const [trackingCode, setTrackingCode] = useState("RP-1001");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitLogin(loginEmail: string, loginPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = (await res.json()) as {
        user?: { role: string };
        error?: string;
      };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Authentication failed");
        return;
      }

      const target = data.user.role === "DRIVER" ? "/driver" : "/dashboard";
      router.push(target);
      router.refresh();
    } catch {
      setError("Network error while signing in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col justify-center px-4 py-10">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Hero / Value Prop */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
            <Activity className="h-3.5 w-3.5" />
            Unified Mentor Capstone · Bengaluru Last-Mile Network
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            RoutePulse <span className="text-emerald-400">AI</span>
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Smart, traffic-aware last-mile delivery route optimization powered by
            A* shortest-path search, multi-vehicle capacitated VRP, 3-mode Pareto
            trade-offs (Fastest vs. Eco/Fuel vs. Priority SLA), and real-time
            disruption rerouting.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-3.5">
              <Truck className="h-4 w-4 text-emerald-400 mb-2" />
              <div className="text-xs font-semibold text-white">Multi-Vehicle VRP</div>
              <div className="text-xs text-slate-400 mt-0.5">
                Bikes, EV Vans &amp; Trucks
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-3.5">
              <Navigation className="h-4 w-4 text-cyan-400 mb-2" />
              <div className="text-xs font-semibold text-white">A* Traffic Reroute</div>
              <div className="text-xs text-slate-400 mt-0.5">
                Live closure simulator
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-3.5">
              <Shield className="h-4 w-4 text-amber-400 mb-2" />
              <div className="text-xs font-semibold text-white">RBAC + JWT Security</div>
              <div className="text-xs text-slate-400 mt-0.5">
                Admin, Manager &amp; Driver
              </div>
            </div>
          </div>

          {/* Public Customer Tracking Quick Lookup */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-cyan-400" />
              Customer Shipment Live Tracker (No Login Required)
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                placeholder="Enter Tracking ID e.g. RP-1001"
                className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
              <Link
                href={`/track/${encodeURIComponent(trackingCode || "RP-1001")}`}
                className="px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-semibold flex items-center gap-1.5"
              >
                Track <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/report"
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium"
              >
                Project Report
              </Link>
            </div>
          </div>
        </div>

        {/* Right Sign-in Card */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0b1120] p-6 sm:p-7 shadow-2xl space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Lock className="h-4 w-4 text-emerald-400" />
              Sign in to Operations Console
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Role-based authentication via signed HttpOnly JWT session cookies
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitLogin(email, password);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {error ? (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              {loading ? "Authenticating..." : "Sign In"}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-800 space-y-2.5">
            <div className="text-xs font-medium text-slate-400">
              1-Click Evaluator Demo Access (Password: <code className="text-slate-200">RoutePulse@2026</code>)
            </div>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("RoutePulse@2026");
                    void submitLogin(acc.email, "RoutePulse@2026");
                  }}
                  className="text-left rounded-xl border border-slate-800 hover:border-slate-600 bg-slate-900/80 p-3 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold text-white">
                      {acc.label}{" "}
                      <span className="text-slate-400 font-normal">
                        ({acc.email})
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">{acc.desc}</div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-md text-xs font-mono border ${acc.color}`}
                  >
                    {acc.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
