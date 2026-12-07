"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Leaf, TrendingUp } from "lucide-react";
import type { DashboardKPIs } from "@/lib/types";

interface AnalyticsClientProps {
  data: {
    kpis: DashboardKPIs;
    batchComparison: Array<{
      name: string;
      plannedKm: number;
      actualKm: number;
      fuelCostInr: number;
      co2Kg: number;
      efficiencyScore: number;
    }>;
    vehicleBreakdown: Array<{
      vehicleCode: string;
      vehicleName: string;
      fuelType: string;
      totalKm: number;
      totalFuelInr: number;
      totalCo2: number;
      stopsServed: number;
      utilizationPct: number;
    }>;
    weeklyTrend: Array<{
      day: string;
      onTimePct: number;
      fuelPerStopInr: number;
      baselineFuelInr: number;
    }>;
  };
}

export function AnalyticsClient({ data }: AnalyticsClientProps) {
  function downloadCsvReport() {
    const headers = [
      "Vehicle Code",
      "Vehicle Name",
      "Fuel Type",
      "Distance (km)",
      "Fuel Cost (INR)",
      "CO2 (kg)",
      "Stops Served",
      "Utilization (%)",
    ];
    const rows = data.vehicleBreakdown.map((v) => [
      v.vehicleCode,
      v.vehicleName,
      v.fuelType,
      v.totalKm,
      v.totalFuelInr,
      v.totalCo2,
      v.stopsServed,
      v.utilizationPct,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `routepulse-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const { kpis } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Performance Analytics &amp; Carbon ESG Reports
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Planned vs. actual route performance, fuel cost arbitrage, and
            Bengaluru fleet utilization KPIs.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadCsvReport}
          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV Report
        </button>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-4">
          <div className="text-xs text-slate-400">On-Time SLA Rate</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">
            {kpis.onTimeDeliveryRatePct}%
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Avg {kpis.averageDeliveryTimeMin} min / stop
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-4">
          <div className="text-xs text-slate-400">Fuel Cost per Delivery</div>
          <div className="text-2xl font-bold text-cyan-400 mt-1">
            ₹{kpis.fuelCostPerDeliveryInr}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            vs ₹68 unoptimized baseline
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-4">
          <div className="text-xs text-slate-400">Route Efficiency Score</div>
          <div className="text-2xl font-bold text-white mt-1">
            {kpis.routeEfficiencyScore} / 100
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {kpis.deliveryCompletionRatePct}% completion rate
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-4">
          <div className="text-xs text-slate-400">Carbon Savings (ESG)</div>
          <div className="text-2xl font-bold text-emerald-300 mt-1 flex items-center gap-1.5">
            <Leaf className="h-5 w-5" />
            {kpis.co2SavedKg} kg CO₂
          </div>
          <div className="text-xs text-slate-400 mt-1">
            EV + Bike prioritization
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-cyan-400" />
            Fuel Cost / Delivery vs. Static Map Baseline (INR)
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.weeklyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Line
                  type="monotone"
                  dataKey="baselineFuelInr"
                  name="Static Baseline (₹)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="fuelPerStopInr"
                  name="RoutePulse AI (₹)"
                  stroke="#10b981"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-white">
            Planned vs. Actual Distance by Batch (km)
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.batchComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="plannedKm" name="Planned km" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                <Bar dataKey="actualKm" name="Actual km" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Per-Vehicle Utilization Table */}
      <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white">
          Per-Vehicle Efficiency, Fuel &amp; Emissions Breakdown
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 pr-3">Vehicle</th>
                <th className="py-2.5 pr-3">Fuel Type</th>
                <th className="py-2.5 pr-3">Stops Served</th>
                <th className="py-2.5 pr-3">Total Distance</th>
                <th className="py-2.5 pr-3">Fuel Cost</th>
                <th className="py-2.5 pr-3">CO₂ Output</th>
                <th className="py-2.5">Capacity Util.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.vehicleBreakdown.map((v) => (
                <tr key={v.vehicleCode} className="text-slate-200">
                  <td className="py-3 pr-3 font-medium">
                    {v.vehicleName}{" "}
                    <span className="text-slate-400 font-mono">
                      ({v.vehicleCode})
                    </span>
                  </td>
                  <td className="py-3 pr-3">{v.fuelType}</td>
                  <td className="py-3 pr-3">{v.stopsServed}</td>
                  <td className="py-3 pr-3">{v.totalKm} km</td>
                  <td className="py-3 pr-3 text-emerald-300">
                    ₹{v.totalFuelInr}
                  </td>
                  <td className="py-3 pr-3">{v.totalCo2} kg</td>
                  <td className="py-3">{v.utilizationPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
