"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import {
  AlertOctagon,
  Clock,
  FileSpreadsheet,
  Fuel,
  Leaf,
  Plus,
  Send,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import type {
  DeliveryStopInput,
  OptimizationMode,
  ParetoPlanSummary,
  RoadDisruptionRecord,
  VehicleRecord,
} from "@/lib/types";
import {
  BENGALURU_NODES,
  DISRUPTION_PRESETS,
} from "@/lib/routing/bengaluru-graph";
import { RouteMap } from "@/components/map/RouteMap";

interface PlannerClientProps {
  initialVehicles: VehicleRecord[];
  initialStops: DeliveryStopInput[];
  initialDisruptions: RoadDisruptionRecord[];
  initialPareto: {
    fastest: ParetoPlanSummary;
    eco: ParetoPlanSummary;
    priority: ParetoPlanSummary;
  };
}

export function PlannerClient({
  initialVehicles,
  initialStops,
  initialDisruptions,
  initialPareto,
}: PlannerClientProps) {
  const router = useRouter();
  const [batchName, setBatchName] = useState("BLR Afternoon Express Wave #02");
  const [stops, setStops] = useState<DeliveryStopInput[]>(initialStops);
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<string[]>(
    initialVehicles.slice(0, 3).map((v) => v.id)
  );
  const [disruptions, setDisruptions] =
    useState<RoadDisruptionRecord[]>(initialDisruptions);
  const [pareto, setPareto] = useState<{
    fastest: ParetoPlanSummary;
    eco: ParetoPlanSummary;
    priority: ParetoPlanSummary;
    custom?: ParetoPlanSummary;
  }>(initialPareto);
  const [selectedMode, setSelectedMode] = useState<OptimizationMode>("ECO_FUEL");

  const [speedWeight, setSpeedWeight] = useState(60);
  const [fuelWeight, setFuelWeight] = useState(70);
  const [priorityWeight, setPriorityWeight] = useState(65);

  const [optimizing, setOptimizing] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  // Manual stop form state
  const [newCustomer, setNewCustomer] = useState("");
  const [newArea, setNewArea] = useState("Whitefield");
  const [newAddress, setNewAddress] = useState("");
  const [newPriority, setNewPriority] = useState<"URGENT" | "STANDARD">("URGENT");
  const [newWeight, setNewWeight] = useState("15");

  const activePlan: ParetoPlanSummary = useMemo(() => {
    if (selectedMode === "FASTEST") return pareto.fastest;
    if (selectedMode === "ECO_FUEL") return pareto.eco;
    if (selectedMode === "PRIORITY_SLA") return pareto.priority;
    return pareto.custom ?? pareto.fastest;
  }, [pareto, selectedMode]);

  async function runOptimization(
    nextStops: DeliveryStopInput[] = stops,
    nextVehicleIds: string[] = selectedVehicleIds,
    includeCustom = false
  ) {
    if (nextStops.length === 0 || nextVehicleIds.length === 0) return;
    setOptimizing(true);
    setBanner(null);
    try {
      const res = await fetch("/api/routes/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stops: nextStops,
          vehicleIds: nextVehicleIds,
          customWeights: includeCustom
            ? { speedWeight, fuelWeight, priorityWeight }
            : undefined,
        }),
      });
      const data = (await res.json()) as {
        pareto?: typeof pareto;
        activeDisruptions?: RoadDisruptionRecord[];
        error?: string;
      };
      if (res.ok && data.pareto) {
        setPareto(data.pareto);
        if (data.activeDisruptions) setDisruptions(data.activeDisruptions);
        if (includeCustom) setSelectedMode("CUSTOM");
      } else {
        setBanner(data.error ?? "Optimization error");
      }
    } finally {
      setOptimizing(false);
    }
  }

  async function togglePresetDisruption(
    segmentId: string,
    label: string,
    severity: "MODERATE" | "SEVERE" | "CLOSED",
    multiplier: number
  ) {
    const currentlyActive = disruptions.some(
      (d) => d.segmentId === segmentId && d.active
    );
    const res = await fetch("/api/disruptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        segmentId,
        label,
        severity,
        multiplier,
        active: !currentlyActive,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        disruptions: RoadDisruptionRecord[];
        reroutedBatchesCount: number;
      };
      setDisruptions(data.disruptions);
      setBanner(
        !currentlyActive
          ? `Injected "${label}" (${severity}) — A* immediately recomputed detours.`
          : `Cleared "${label}" — routes re-optimized to normal corridors.`
      );
      await runOptimization(stops, selectedVehicleIds, selectedMode === "CUSTOM");
    }
  }

  function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsed: DeliveryStopInput[] = results.data
          .map((row) => {
            const areaNode =
              BENGALURU_NODES.find((n) =>
                n.area.toLowerCase().includes((row.area ?? "").toLowerCase())
              ) ?? BENGALURU_NODES[1];
            return {
              customerName: row.customerName || "Customer",
              customerPhone: row.customerPhone || "+91-98450-00000",
              address: row.address || areaNode.name,
              area: row.area || areaNode.area,
              lat: Number.parseFloat(row.lat) || areaNode.lat,
              lng: Number.parseFloat(row.lng) || areaNode.lng,
              priority:
                row.priority?.toUpperCase() === "URGENT"
                  ? ("URGENT" as const)
                  : ("STANDARD" as const),
              timeWindowStart: row.timeWindowStart || "09:30",
              timeWindowEnd: row.timeWindowEnd || "13:30",
              weightKg: Number.parseFloat(row.weightKg) || 10,
            };
          })
          .slice(0, 50);

        if (parsed.length > 0) {
          setStops(parsed);
          setBanner(`Loaded ${parsed.length} stops from CSV "${file.name}".`);
          void runOptimization(parsed, selectedVehicleIds);
        }
      },
    });
  }

  async function loadSampleCsv() {
    const res = await fetch("/samples/bengaluru-deliveries.csv");
    const text = await res.text();
    const results = Papa.parse<Record<string, string>>(text, {
      header: true,
      skipEmptyLines: true,
    });
    const parsed: DeliveryStopInput[] = results.data.map((row) => ({
      customerName: row.customerName,
      customerPhone: row.customerPhone,
      address: row.address,
      area: row.area,
      lat: Number.parseFloat(row.lat),
      lng: Number.parseFloat(row.lng),
      priority:
        row.priority?.toUpperCase() === "URGENT"
          ? ("URGENT" as const)
          : ("STANDARD" as const),
      timeWindowStart: row.timeWindowStart,
      timeWindowEnd: row.timeWindowEnd,
      weightKg: Number.parseFloat(row.weightKg),
    }));
    setStops(parsed);
    setBanner(`Loaded 10-stop Bengaluru sample CSV (${parsed.filter((p) => p.priority === "URGENT").length} urgent).`);
    await runOptimization(parsed, selectedVehicleIds);
  }

  function addManualStop(e: React.FormEvent) {
    e.preventDefault();
    if (!newCustomer.trim()) return;
    const node =
      BENGALURU_NODES.find((n) => n.area === newArea) ?? BENGALURU_NODES[2];
    const next: DeliveryStopInput = {
      customerName: newCustomer.trim(),
      customerPhone: "+91-98451-77210",
      address: newAddress.trim() || `${node.name}, Bengaluru`,
      area: node.area,
      lat: Number((node.lat + (Math.random() - 0.5) * 0.008).toFixed(4)),
      lng: Number((node.lng + (Math.random() - 0.5) * 0.008).toFixed(4)),
      priority: newPriority,
      timeWindowStart: "09:30",
      timeWindowEnd: newPriority === "URGENT" ? "11:15" : "14:30",
      weightKg: Math.max(1, Number.parseFloat(newWeight) || 10),
    };
    const updated = [...stops, next];
    setStops(updated);
    setNewCustomer("");
    setNewAddress("");
    void runOptimization(updated, selectedVehicleIds);
  }

  async function dispatchBatch() {
    setDispatching(true);
    try {
      const res = await fetch("/api/routes/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchName,
          mode: selectedMode,
          stops,
          vehicleIds: selectedVehicleIds,
          customWeights:
            selectedMode === "CUSTOM"
              ? { speedWeight, fuelWeight, priorityWeight }
              : undefined,
        }),
      });
      if (res.ok) {
        router.push("/dashboard");
        router.refresh();
      } else {
        const data = (await res.json()) as { error?: string };
        setBanner(data.error ?? "Dispatch failed");
      }
    } finally {
      setDispatching(false);
    }
  }

  const paretoCards: Array<{
    mode: OptimizationMode;
    plan: ParetoPlanSummary;
    icon: React.ComponentType<{ className?: string }>;
    ring: string;
  }> = [
    {
      mode: "FASTEST",
      plan: pareto.fastest,
      icon: Zap,
      ring: "border-cyan-500/60 bg-cyan-500/10",
    },
    {
      mode: "ECO_FUEL",
      plan: pareto.eco,
      icon: Leaf,
      ring: "border-emerald-500/60 bg-emerald-500/10",
    },
    {
      mode: "PRIORITY_SLA",
      plan: pareto.priority,
      icon: ShieldAlert,
      ring: "border-amber-500/60 bg-amber-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Smart Route Planner &amp; Pareto Simulator
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Compare Fastest, Eco/Fuel, and Priority SLA plans side-by-side and
            test real-time road closures with A* recalculation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadSampleCsv}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-cyan-400" />
            Load 10-Stop Sample CSV
          </button>

          <label className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer">
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
            Upload CSV
            <input
              type="file"
              accept=".csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
          </label>

          <button
            type="button"
            disabled={dispatching || stops.length === 0}
            onClick={dispatchBatch}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            {dispatching
              ? "Dispatching..."
              : `Dispatch ${selectedMode.replace("_", " ")} Plan`}
          </button>
        </div>
      </div>

      {banner ? (
        <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-200">
          {banner}
        </div>
      ) : null}

      {/* 3-Mode Pareto Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {paretoCards.map(({ mode, plan, icon: Icon, ring }) => {
          const isSelected = selectedMode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => setSelectedMode(mode)}
              className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                isSelected
                  ? ring
                  : "border-slate-800 bg-[#0b1120] hover:border-slate-600"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Icon className="h-4 w-4 text-emerald-400" />
                  {plan.label}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {plan.computeTimeMs} ms
                </span>
              </div>
              <p className="text-xs text-slate-400 mb-3">{plan.tagline}</p>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg bg-slate-900/80 p-2">
                  <div className="text-slate-400">Time / Dist</div>
                  <div className="font-semibold text-white mt-0.5">
                    {plan.totalDurationMin}m · {plan.totalDistanceKm}km
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/80 p-2">
                  <div className="text-slate-400">Fuel / CO₂</div>
                  <div className="font-semibold text-emerald-300 mt-0.5">
                    ₹{plan.totalFuelCostInr} · {plan.totalCo2Kg}kg
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/80 p-2">
                  <div className="text-slate-400">Urgent SLA</div>
                  <div className="font-semibold text-amber-300 mt-0.5">
                    {plan.urgentSlaScore}% · Eff {plan.efficiencyScore}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split: Left Map + Simulator, Right Controls + Stops */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 space-y-5">
          <RouteMap
            routes={activePlan.vehicleRoutes}
            disruptions={disruptions}
            heightClass="h-[460px]"
            onSegmentClick={(segId, segName) => {
              void togglePresetDisruption(
                segId,
                `${segName} Closure`,
                "CLOSED",
                99
              );
            }}
          />

          {/* Interactive Traffic & Road-Closure Disruption Simulator */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-orange-400" />
                <h2 className="text-sm font-semibold text-white">
                  Live Traffic &amp; Road-Closure Disruption Simulator
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                Toggle to test instant A* rerouting
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DISRUPTION_PRESETS.map((preset) => {
                const isActive = disruptions.some(
                  (d) => d.segmentId === preset.segmentId && d.active
                );
                return (
                  <button
                    key={preset.segmentId}
                    type="button"
                    onClick={() =>
                      void togglePresetDisruption(
                        preset.segmentId,
                        preset.label,
                        preset.severity,
                        preset.multiplier
                      )
                    }
                    className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      isActive
                        ? "border-rose-500/60 bg-rose-500/15 text-rose-100"
                        : "border-slate-800 bg-slate-900/70 hover:border-slate-600 text-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        {preset.label}
                      </span>
                      <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-slate-950/70">
                        {preset.severity}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {isActive
                        ? "ACTIVE — Click to clear"
                        : "Click to inject & reroute"}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sequenced Stop Output per Vehicle */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white">
              Optimized Multi-Vehicle Sequence ({activePlan.label})
            </h3>

            {activePlan.unassignedStops.length > 0 ? (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                Capacity warning: {activePlan.unassignedStops.join(", ")} could
                not fit selected vehicles. Add another vehicle below.
              </div>
            ) : null}

            <div className="space-y-3">
              {activePlan.vehicleRoutes.map((route) => (
                <div
                  key={route.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-white">
                        {route.vehicleName} ({route.vehicleCode})
                      </span>
                      <span className="text-xs text-slate-400 ml-2">
                        Driver: {route.driverName}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-300">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-cyan-400" />
                        {route.totalDurationMin}m ({route.totalDistanceKm} km)
                      </span>
                      <span className="flex items-center gap-1">
                        <Fuel className="h-3.5 w-3.5 text-emerald-400" />
                        ₹{route.estimatedFuelCostInr} ({route.estimatedFuelUnits}{" "}
                        {route.fuelUnitLabel})
                      </span>
                    </div>
                  </div>

                  {route.avoidedClosures.length > 0 ? (
                    <div className="text-xs text-amber-300">
                      A* Detour active — avoided: {route.avoidedClosures.join(", ")}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    {route.stops.map((st) => (
                      <div
                        key={st.stopId}
                        className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs"
                      >
                        <span className="font-mono text-emerald-400 mr-1.5">
                          #{st.sequenceOrder}
                        </span>
                        <span className="text-white font-medium">{st.area}</span>
                        <span className="text-slate-400 ml-1.5">
                          ({st.customerName}, {st.etaMinutes}m)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Controls: Batch Config, Sliders, Fleet Selection, Manual Stop Entry */}
        <div className="xl:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Delivery Batch Name
              </label>
              <input
                type="text"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <div className="text-xs font-medium text-slate-300 mb-2">
                Select Fleet Vehicles ({selectedVehicleIds.length} active)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {initialVehicles.map((v) => {
                  const checked = selectedVehicleIds.includes(v.id);
                  return (
                    <label
                      key={v.id}
                      className={`rounded-xl border p-2.5 text-xs flex items-start gap-2 cursor-pointer ${
                        checked
                          ? "border-emerald-500/50 bg-emerald-500/10"
                          : "border-slate-800 bg-slate-900/60"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? selectedVehicleIds.filter((id) => id !== v.id)
                            : [...selectedVehicleIds, v.id];
                          setSelectedVehicleIds(next);
                          if (next.length > 0) void runOptimization(stops, next);
                        }}
                        className="mt-0.5 accent-emerald-500"
                      />
                      <div>
                        <div className="font-semibold text-white">
                          {v.name}
                        </div>
                        <div className="text-slate-400">
                          {v.fuelType} · {v.capacityKg} kg cap
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Custom Pareto Weight Slider */}
            <div className="pt-3 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Sliders className="h-3.5 w-3.5 text-cyan-400" />
                  Custom Trade-Off Weights
                </span>
                <button
                  type="button"
                  disabled={optimizing}
                  onClick={() => void runOptimization(stops, selectedVehicleIds, true)}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  Run Custom
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <label className="flex items-center justify-between gap-3">
                  <span className="text-slate-300 w-28">Speed ({speedWeight}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={speedWeight}
                    onChange={(e) => setSpeedWeight(Number(e.target.value))}
                    className="flex-1 accent-cyan-400"
                  />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="text-slate-300 w-28">Fuel/Eco ({fuelWeight}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={fuelWeight}
                    onChange={(e) => setFuelWeight(Number(e.target.value))}
                    className="flex-1 accent-emerald-400"
                  />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="text-slate-300 w-28">SLA ({priorityWeight}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={priorityWeight}
                    onChange={(e) => setPriorityWeight(Number(e.target.value))}
                    className="flex-1 accent-amber-400"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Add Manual Delivery Stop */}
          <form
            onSubmit={addManualStop}
            className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-white">
              Add Delivery Stop ({stops.length} in queue)
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Customer Name"
                value={newCustomer}
                onChange={(e) => setNewCustomer(e.target.value)}
                required
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              />
              <select
                value={newArea}
                onChange={(e) => setNewArea(e.target.value)}
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                {BENGALURU_NODES.map((n) => (
                  <option key={n.id} value={n.area}>
                    {n.area}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              placeholder="Street / Landmark Address"
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
            />

            <div className="grid grid-cols-3 gap-2.5">
              <select
                value={newPriority}
                onChange={(e) =>
                  setNewPriority(e.target.value as "URGENT" | "STANDARD")
                }
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                <option value="URGENT">URGENT</option>
                <option value="STANDARD">STANDARD</option>
              </select>
              <input
                type="number"
                min={1}
                max={500}
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                placeholder="Weight kg"
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-white flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-400" />
                Add Stop
              </button>
            </div>

            {/* Stop Queue List */}
            <div className="max-h-56 overflow-y-auto space-y-1.5 pt-2">
              {stops.map((s, idx) => (
                <div
                  key={`${s.customerName}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/80 border border-slate-800 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-white truncate">
                      {s.customerName} ·{" "}
                      <span className="text-slate-400">{s.area}</span>
                    </div>
                    <div className="text-slate-400">
                      {s.priority} · {s.weightKg} kg · {s.timeWindowStart}–
                      {s.timeWindowEnd}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = stops.filter((_, i) => i !== idx);
                      setStops(next);
                      if (next.length > 0) void runOptimization(next, selectedVehicleIds);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                    aria-label="Remove stop"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
