"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Fuel,
  Gauge,
  Leaf,
  RefreshCw,
  Truck,
} from "lucide-react";
import type {
  AuditEventRecord,
  DashboardKPIs,
  DeliveryBatchRecord,
  RoadDisruptionRecord,
  VehicleRecord,
} from "@/lib/types";
import { RouteMap } from "@/components/map/RouteMap";
import { AiCopilotCard } from "@/components/copilot/AiCopilotCard";

interface DashboardClientProps {
  initialKpis: DashboardKPIs;
  initialBatches: DeliveryBatchRecord[];
  initialVehicles: VehicleRecord[];
  initialDisruptions: RoadDisruptionRecord[];
  initialAuditEvents: AuditEventRecord[];
}

export function DashboardClient({
  initialKpis,
  initialBatches,
  initialVehicles,
  initialDisruptions,
  initialAuditEvents,
}: DashboardClientProps) {
  const [kpis, setKpis] = useState(initialKpis);
  const [batches, setBatches] = useState(initialBatches);
  const [vehicles, setVehicles] = useState(initialVehicles);
  const [disruptions, setDisruptions] = useState(initialDisruptions);
  const [auditEvents, setAuditEvents] = useState(initialAuditEvents);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const activeBatch = batches[0];
  const activeRoutes = activeBatch?.routes ?? [];

  async function refreshDashboard() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const data = (await res.json()) as {
          kpis: DashboardKPIs;
          batches: DeliveryBatchRecord[];
          vehicles: VehicleRecord[];
          disruptions: RoadDisruptionRecord[];
          auditEvents: AuditEventRecord[];
        };
        setKpis(data.kpis);
        setBatches(data.batches);
        setVehicles(data.vehicles);
        setDisruptions(data.disruptions);
        setAuditEvents(data.auditEvents);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function toggleDisruption(dis: RoadDisruptionRecord) {
    const res = await fetch("/api/disruptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        segmentId: dis.segmentId,
        label: dis.label,
        severity: dis.severity,
        multiplier: dis.multiplier,
        active: !dis.active,
      }),
    });
    if (res.ok) {
      await refreshDashboard();
    }
  }

  const kpiCards = [
    {
      label: "On-Time Delivery Rate",
      value: `${kpis.onTimeDeliveryRatePct}%`,
      sub: `${kpis.completedDeliveriesCount}/${kpis.totalDeliveriesCount} stops delivered`,
      icon: CheckCircle2,
      accent: "text-emerald-400",
    },
    {
      label: "Avg Delivery Time",
      value: `${kpis.averageDeliveryTimeMin} min`,
      sub: "Traffic-adjusted transit",
      icon: Clock,
      accent: "text-cyan-400",
    },
    {
      label: "Fuel Cost / Delivery",
      value: `₹${kpis.fuelCostPerDeliveryInr}`,
      sub: `${kpis.co2SavedKg} kg CO₂ saved`,
      icon: Fuel,
      accent: "text-amber-400",
    },
    {
      label: "Route Efficiency Score",
      value: `${kpis.routeEfficiencyScore}/100`,
      sub: "A* + 2-opt VRP score",
      icon: Gauge,
      accent: "text-indigo-400",
    },
    {
      label: "Vehicle Utilization",
      value: `${kpis.vehicleUtilizationPct}%`,
      sub: `${vehicles.filter((v) => v.status === "ON_ROUTE").length}/${vehicles.length} active`,
      icon: Truck,
      accent: "text-emerald-300",
    },
    {
      label: "Active Disruptions",
      value: String(kpis.activeDisruptionsCount),
      sub: "Bengaluru arterial monitor",
      icon: AlertTriangle,
      accent:
        kpis.activeDisruptionsCount > 0 ? "text-orange-400" : "text-slate-400",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Fleet Command Center
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Real-time Bengaluru last-mile visibility, active A* route telemetry,
            and AI dispatch intelligence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={refreshDashboard}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh Live State
          </button>
          <Link
            href="/planner"
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
          >
            Plan New Batch <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-800 bg-[#0b1120] p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.accent}`} />
              </div>
              <div className="text-2xl font-bold text-white">{card.value}</div>
              <div className="text-xs text-slate-400">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Map + Co-Pilot / Disruptions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Live Active Wave:{" "}
                  <span className="text-emerald-400">
                    {activeBatch?.name ?? "No active batch"}
                  </span>
                </h2>
                <p className="text-xs text-slate-400">
                  Mode: {activeBatch?.optimizationMode ?? "—"} ·{" "}
                  {activeBatch?.plannedDistanceKm ?? 0} km total · ₹
                  {activeBatch?.plannedFuelCostInr ?? 0} fuel
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedRouteId(null)}
                  className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                    selectedRouteId === null
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                      : "bg-slate-900 border-slate-700 text-slate-300"
                  }`}
                >
                  All Vehicles ({activeRoutes.length})
                </button>
                {activeRoutes.map((route) => (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => setSelectedRouteId(route.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                      selectedRouteId === route.id
                        ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-200"
                        : "bg-slate-900 border-slate-700 text-slate-300"
                    }`}
                  >
                    {route.vehicleCode} ({route.stops.length})
                  </button>
                ))}
              </div>
            </div>

            <RouteMap
              routes={activeRoutes}
              disruptions={disruptions}
              selectedRouteId={selectedRouteId}
              heightClass="h-[400px]"
            />
          </div>

          {/* Active Route Breakdown Table */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                Active Driver &amp; Vehicle Assignments
              </h3>
              <span className="text-xs text-emerald-400 flex items-center gap-1">
                <Leaf className="h-3.5 w-3.5" />
                {kpis.co2SavedKg} kg CO₂ avoided today
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-3">Vehicle</th>
                    <th className="py-2.5 pr-3">Driver</th>
                    <th className="py-2.5 pr-3">Stops</th>
                    <th className="py-2.5 pr-3">Load</th>
                    <th className="py-2.5 pr-3">Distance</th>
                    <th className="py-2.5 pr-3">Est. Fuel</th>
                    <th className="py-2.5">Traffic</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {activeRoutes.map((r) => (
                    <tr key={r.id} className="text-slate-200">
                      <td className="py-3 pr-3 font-medium">
                        <div>{r.vehicleName}</div>
                        <div className="text-slate-400 font-mono">
                          {r.vehicleCode}
                        </div>
                      </td>
                      <td className="py-3 pr-3">{r.driverName ?? "Unassigned"}</td>
                      <td className="py-3 pr-3">{r.stops.length} stops</td>
                      <td className="py-3 pr-3">
                        {r.totalLoadKg} kg ({r.capacityUtilizationPct}%)
                      </td>
                      <td className="py-3 pr-3">
                        {r.totalDistanceKm} km · {r.totalDurationMin}m
                      </td>
                      <td className="py-3 pr-3">
                        {r.estimatedFuelUnits} {r.fuelUnitLabel} (₹
                        {r.estimatedFuelCostInr})
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded-md font-mono ${
                            r.trafficFactor > 1.45
                              ? "bg-orange-500/20 text-orange-300"
                              : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {r.trafficFactor}x
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="xl:col-span-4 space-y-5">
          <AiCopilotCard />

          {/* Traffic & Disruption Monitor */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                Traffic &amp; Corridor Alerts
              </h3>
              <Link
                href="/planner"
                className="text-xs text-cyan-400 hover:underline"
              >
                Open Simulator
              </Link>
            </div>
            <div className="space-y-2">
              {disruptions.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-white truncate">
                      {d.label}
                    </div>
                    <div className="text-xs text-slate-400">
                      {d.severity} · {d.active ? "Active A* Reroute" : "Cleared"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleDisruption(d)}
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                      d.active
                        ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                        : "bg-slate-800 text-slate-300 border border-slate-700"
                    }`}
                  >
                    {d.active ? "Clear" : "Reactivate"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Live Activity Feed */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              Recent Dispatch &amp; Driver Feed
            </h3>
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {auditEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="text-xs border-l-2 border-emerald-500/50 pl-3 py-0.5"
                >
                  <div className="text-slate-200">{ev.summary}</div>
                  <div className="text-slate-500 mt-0.5">
                    {ev.actorName} · {ev.action}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
