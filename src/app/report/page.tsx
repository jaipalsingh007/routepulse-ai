import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  Layers,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

export const metadata = {
  title: "Detailed Project Report — RoutePulse AI",
  description:
    "Comprehensive technical project report for RoutePulse AI: Smart Last-Mile Delivery Route Optimization System (Unified Mentor).",
};

const BENCHMARK_ROWS = [
  {
    feature: "Multi-vehicle capacity & time-window VRP",
    gmaps: "No",
    onfleet: "Yes",
    routific: "Yes",
    rp: "Yes (A* + 2-opt VRP)",
  },
  {
    feature: "3-Mode Pareto Trade-Off Comparator",
    gmaps: "No",
    onfleet: "No",
    routific: "No",
    rp: "Fastest vs. Eco/Fuel vs. Priority SLA",
  },
  {
    feature: "Interactive Traffic & Closure Simulator",
    gmaps: "Static alerts",
    onfleet: "No",
    routific: "No",
    rp: "Click-to-disrupt + Live A* Reroute",
  },
  {
    feature: "Fuel (L/kWh), INR Cost & CO₂ Model",
    gmaps: "No",
    onfleet: "Basic",
    routific: "No",
    rp: "Bike, EV Van, Pickup & Truck",
  },
  {
    feature: "Public Customer Live Tracker",
    gmaps: "Share link",
    onfleet: "Yes",
    routific: "Yes",
    rp: "Zero-login /track/[code] + Detour Shield",
  },
  {
    feature: "Built-In AI Dispatch Co-Pilot",
    gmaps: "No",
    onfleet: "Enterprise",
    routific: "Beta MCP",
    rp: "Gemini API + Heuristic Engine",
  },
];

const PAGES_LIST = [
  ["/login", "Role-based JWT login + 1-click evaluator demo cards + shipment tracker"],
  ["/dashboard", "Fleet Command Center: 6 KPIs, Bengaluru live map, disruptions & AI Co-Pilot"],
  ["/planner", "CSV/manual stops, 3-mode Pareto comparator, custom sliders & disruption simulator"],
  ["/fleet", "Vehicle inventory, driver assignments & distance vs. INR fuel/CO₂ comparator"],
  ["/driver", "Mobile-ready driver route view, Google Maps navigation, POD & incident reporting"],
  ["/analytics", "Recharts planned vs. actual charts, ESG CO₂ metrics & CSV report download"],
  ["/admin", "Admin user provisioning, batch registry, DB status & chronological audit trail"],
  ["/track/[code]", "Public customer live-tracking timeline (RP-1001 to RP-1008) with ETA & POD"],
];

export default function ProjectReportPage() {
  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-white">
                RoutePulse <span className="text-emerald-400">AI</span>
              </div>
              <div className="text-xs text-slate-400">
                Unified Mentor · Detailed Project Report
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/RoutePulse_AI_Detailed_Project_Report.pdf"
              download
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF Report
            </a>
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white flex items-center gap-1.5"
            >
              Open Live App <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/track/RP-1001"
              className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-xs font-medium text-cyan-200 flex items-center gap-1.5"
            >
              Public Tracker <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Hero Summary */}
        <header className="rounded-2xl border border-slate-800 bg-[#0b1120] p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
            <FileText className="h-3.5 w-3.5" />
            Capstone Technical Report · Last-Mile Logistics Optimization
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            RoutePulse AI: Smart Last-Mile Delivery Route Optimization &amp; Fleet
            Orchestration System
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            A secure, end-to-end full-stack platform built with Next.js 16,
            TypeScript, PostgreSQL/Prisma, and a custom A* + 2-opt multi-vehicle
            VRP routing engine across a 28-hub / 46-corridor Bengaluru arterial
            road network. Designed to lower fuel burn, cut carbon emissions, and
            protect urgent delivery SLAs through live traffic-aware rerouting.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-xs text-slate-400">Optimization Speed</div>
              <div className="text-lg font-bold text-emerald-400">&lt; 50 ms</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-xs text-slate-400">Road Graph Scale</div>
              <div className="text-lg font-bold text-cyan-400">28 Nodes · 46 Roads</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-xs text-slate-400">Functional Pages</div>
              <div className="text-lg font-bold text-white">9 Connected Routes</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-xs text-slate-400">Automated Verification</div>
              <div className="text-lg font-bold text-amber-300">4/4 Unit + Full E2E</div>
            </div>
          </div>
        </header>

        {/* Section 1: Problem & Differentiation */}
        <section className="rounded-2xl border border-slate-800 bg-[#0b1120] p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            1. Problem Statement &amp; Competitive Benchmark
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Logistics operators face overlapping routes, unpredictable urban
            congestion, rising fuel costs, poor driver–dispatcher visibility, and
            underutilized vehicle capacity. While commercial benchmarks like
            Google Maps, Onfleet, and Routific solve individual pieces, they hide
            route trade-offs inside black-box solvers and lack an interactive
            disruption simulator.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-3">Capability</th>
                  <th className="py-2.5 pr-3">Google Maps</th>
                  <th className="py-2.5 pr-3">Onfleet</th>
                  <th className="py-2.5 pr-3">Routific</th>
                  <th className="py-2.5 text-emerald-300">RoutePulse AI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {BENCHMARK_ROWS.map((row) => (
                  <tr key={row.feature} className="text-slate-200">
                    <td className="py-2.5 pr-3 font-medium">{row.feature}</td>
                    <td className="py-2.5 pr-3 text-slate-400">{row.gmaps}</td>
                    <td className="py-2.5 pr-3 text-slate-400">{row.onfleet}</td>
                    <td className="py-2.5 pr-3 text-slate-400">{row.routific}</td>
                    <td className="py-2.5 font-semibold text-emerald-300">
                      {row.rp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 2: Architecture & Algorithms */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-6 space-y-3">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Cpu className="h-4 w-4 text-cyan-400" />
              2. Core Algorithmic Engine
            </h2>
            <ul className="space-y-2 text-xs text-slate-300 leading-relaxed list-disc pl-4">
              <li>
                <strong className="text-white">A* &amp; Dijkstra Shortest Path:</strong>{" "}
                Evaluates multi-objective edge cost combining travel time,
                traffic-adjusted fuel INR cost, and congestion risk while skipping
                all <code className="text-rose-300">CLOSED</code> segments.
              </li>
              <li>
                <strong className="text-white">Capacitated Multi-Vehicle VRP + 2-Opt:</strong>{" "}
                Enforces payload limits across Bikes (35 kg), Tata Ace EV (600 kg),
                Bolero Pickup (1,250 kg), and Eicher Pro (2,400 kg), sequencing
                urgent time windows first and removing crossing paths.
              </li>
              <li>
                <strong className="text-white">3-Mode Pareto Generator:</strong>{" "}
                Computes <code className="text-cyan-300">FASTEST</code>,{" "}
                <code className="text-emerald-300">ECO_FUEL</code>,{" "}
                <code className="text-amber-300">PRIORITY_SLA</code>, and custom
                slider plans simultaneously.
              </li>
              <li>
                <strong className="text-white">Fuel &amp; CO₂ Physics:</strong>{" "}
                Applies differentiated congestion penalties (`0.12` regenerative
                EV vs. `0.28` ICE) for accurate INR and carbon accounting.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-6 space-y-3">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              3. Security, Data Model &amp; Stack
            </h2>
            <ul className="space-y-2 text-xs text-slate-300 leading-relaxed list-disc pl-4">
              <li>
                <strong className="text-white">Strict RBAC Authentication:</strong>{" "}
                HS256 signed JWT (`jose`) in `HttpOnly`, `SameSite=Lax` cookies,
                `bcryptjs` hashing, and role guards in `src/proxy.ts` and every
                API Route Handler (`ADMIN`, `FLEET_MANAGER`, `DRIVER`).
              </li>
              <li>
                <strong className="text-white">Database &amp; Resilience:</strong>{" "}
                Full PostgreSQL Prisma schema (7 relational models) paired with
                an automatic seeded Bengaluru repository fallback when running
                without an external DB URL.
              </li>
              <li>
                <strong className="text-white">Hybrid Map Engine:</strong>{" "}
                Supports Google Maps JS &amp; Mapbox GL keys while defaulting to
                zero-watermark MapLibre OSM + Carto vector/raster tiles.
              </li>
              <li>
                <strong className="text-white">Observability &amp; Validation:</strong>{" "}
                Zod v4 payload schemas, HTTP security headers, and
                `@vercel/functions` `metric()` instrumentation.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 3: Interconnected Modules */}
        <section className="rounded-2xl border border-slate-800 bg-[#0b1120] p-6 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Layers className="h-4 w-4 text-amber-400" />
            4. Interconnected Application Modules
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PAGES_LIST.map(([route, desc]) => (
              <div
                key={route}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs"
              >
                <div className="font-mono font-semibold text-emerald-300">
                  {route}
                </div>
                <div className="text-slate-300 mt-1">{desc}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Verification & Demo Access */}
        <section className="rounded-2xl border border-slate-800 bg-[#0b1120] p-6 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            5. Verification Summary &amp; Evaluator Credentials
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-1.5">
              <div className="font-semibold text-white">Verified Checks</div>
              <div className="text-slate-300">• Vitest algorithm &amp; auth suite: 4/4 Passed</div>
              <div className="text-slate-300">• ESLint &amp; TypeScript strict build: 0 Errors</div>
              <div className="text-slate-300">• End-to-End RBAC &amp; API workflow suite: 100% Passed</div>
              <div className="text-slate-300">• Production deployment live on Vercel HTTPS</div>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-1.5">
              <div className="font-semibold text-emerald-200">
                Evaluator Demo Accounts (Password: RoutePulse@2026)
              </div>
              <div className="text-slate-200">
                • Fleet Manager: <code>dispatcher@routepulse.in</code>
              </div>
              <div className="text-slate-200">
                • System Admin: <code>admin@routepulse.in</code>
              </div>
              <div className="text-slate-200">
                • Driver: <code>driver.karthik@routepulse.in</code>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
