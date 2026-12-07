"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Navigation,
  Phone,
  Truck,
  XCircle,
} from "lucide-react";
import type {
  DeliveryStatus,
  RoadDisruptionRecord,
  SessionUser,
  UserRecord,
  VehicleRecord,
  VehicleRoutePlan,
} from "@/lib/types";
import { BENGALURU_SEGMENTS } from "@/lib/routing/bengaluru-graph";
import { RouteMap } from "@/components/map/RouteMap";

interface DriverRouteWrapper {
  batchId: string;
  batchName: string;
  route: VehicleRoutePlan;
}

interface DriverClientProps {
  user: SessionUser;
  initialDriverId: string;
  drivers: Array<Omit<UserRecord, "passwordHash">>;
  initialVehicle: VehicleRecord | null;
  initialActiveRoutes: DriverRouteWrapper[];
  initialDisruptions: RoadDisruptionRecord[];
}

export function DriverClient({
  user,
  initialDriverId,
  drivers,
  initialVehicle,
  initialActiveRoutes,
  initialDisruptions,
}: DriverClientProps) {
  const [selectedDriverId, setSelectedDriverId] = useState(initialDriverId);
  const [vehicle, setVehicle] = useState(initialVehicle);
  const [activeRoutes, setActiveRoutes] = useState(initialActiveRoutes);
  const [disruptions, setDisruptions] = useState(initialDisruptions);
  const [podInputs, setPodInputs] = useState<Record<string, string>>({});
  const [incidentSegment, setIncidentSegment] = useState(
    BENGALURU_SEGMENTS[0].id
  );
  const [incidentSeverity, setIncidentSeverity] = useState<
    "MODERATE" | "SEVERE" | "CLOSED"
  >("SEVERE");
  const [feedback, setFeedback] = useState<string | null>(null);

  const primaryWrapper = activeRoutes[0];
  const primaryRoute = primaryWrapper?.route;

  async function reloadDriver(driverId: string) {
    const res = await fetch(
      `/api/driver/stops?driverId=${encodeURIComponent(driverId)}`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        vehicle: VehicleRecord | null;
        activeRoutes: DriverRouteWrapper[];
        disruptions: RoadDisruptionRecord[];
      };
      setVehicle(data.vehicle);
      setActiveRoutes(data.activeRoutes);
      setDisruptions(data.disruptions);
    }
  }

  async function updateStop(
    stopId: string,
    status: DeliveryStatus,
    note?: string
  ) {
    setFeedback(null);
    const res = await fetch("/api/driver/stops", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stopId,
        status,
        podNote: status === "COMPLETED" ? note || "Delivered with OTP POD" : undefined,
        failureReason: status === "FAILED" ? note || "Customer unavailable" : undefined,
      }),
    });
    if (res.ok) {
      setFeedback(`Updated stop status to ${status}.`);
      await reloadDriver(selectedDriverId);
    } else {
      const data = (await res.json()) as { error?: string };
      setFeedback(data.error ?? "Failed to update stop");
    }
  }

  async function reportIncident(e: React.FormEvent) {
    e.preventDefault();
    const seg = BENGALURU_SEGMENTS.find((s) => s.id === incidentSegment);
    if (!seg) return;
    const res = await fetch("/api/driver/stops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        segmentId: seg.id,
        label: `Driver Alert: ${seg.name}`,
        severity: incidentSeverity,
      }),
    });
    if (res.ok) {
      setFeedback(
        `Reported ${incidentSeverity} incident on ${seg.name}. A* rerouted active stops automatically!`
      );
      await reloadDriver(selectedDriverId);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Driver Execution &amp; Navigation Panel
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {vehicle
              ? `${vehicle.name} (${vehicle.code}) · Capacity ${vehicle.capacityKg} kg`
              : "Assigned Driver Route Console"}
          </p>
        </div>

        {user.role !== "DRIVER" && drivers.length > 0 ? (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Preview Driver:</span>
            <select
              value={selectedDriverId}
              onChange={(e) => {
                setSelectedDriverId(e.target.value);
                void reloadDriver(e.target.value);
              }}
              className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {feedback ? (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          {feedback}
        </div>
      ) : null}

      {!primaryRoute ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-8 text-center text-sm text-slate-400">
          No active route is currently assigned to this driver.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left: Stop Sequence & POD Actions */}
          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-emerald-400 font-medium">
                    {primaryWrapper.batchName}
                  </div>
                  <h2 className="text-base font-semibold text-white">
                    Assigned Route ({primaryRoute.stops.length} Stops ·{" "}
                    {primaryRoute.totalDistanceKm} km ·{" "}
                    {primaryRoute.totalDurationMin} min)
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-cyan-400" />
                  {primaryRoute.vehicleCode}
                </span>
              </div>

              {primaryRoute.avoidedClosures.length > 0 ? (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  Reroute Active — Avoided: {primaryRoute.avoidedClosures.join(", ")}
                </div>
              ) : null}

              <div className="space-y-3">
                {primaryRoute.stops.map((stop) => {
                  const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${stop.lat},${stop.lng}`;
                  return (
                    <div
                      key={stop.stopId}
                      className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-xs font-mono">
                              Stop #{stop.sequenceOrder}
                            </span>
                            <span className="text-sm font-semibold text-white">
                              {stop.customerName}
                            </span>
                            <span className="text-xs font-mono text-slate-400">
                              {stop.trackingCode}
                            </span>
                          </div>
                          <div className="text-xs text-slate-300 mt-1">
                            {stop.address}, {stop.area}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5 flex flex-wrap gap-3">
                            <span>ETA: {stop.etaMinutes} min</span>
                            <span>
                              Window: {stop.timeWindowStart}–{stop.timeWindowEnd}
                            </span>
                            <span>{stop.weightKg} kg</span>
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {stop.priority}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              stop.status === "COMPLETED"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : stop.status === "FAILED"
                                ? "bg-rose-500/20 text-rose-300"
                                : stop.status === "IN_TRANSIT"
                                ? "bg-cyan-500/20 text-cyan-300"
                                : "bg-slate-800 text-slate-300"
                            }`}
                          >
                            {stop.status}
                          </span>
                          <a
                            href={navUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-cyan-300 flex items-center gap-1"
                          >
                            <Navigation className="h-3 w-3" />
                            Maps
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          placeholder="POD / Delivery / Failure note..."
                          value={podInputs[stop.stopId] ?? ""}
                          onChange={(e) =>
                            setPodInputs((prev) => ({
                              ...prev,
                              [stop.stopId]: e.target.value,
                            }))
                          }
                          className="flex-1 rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white"
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void updateStop(stop.stopId, "IN_TRANSIT")
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-medium cursor-pointer"
                          >
                            In Transit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateStop(
                                stop.stopId,
                                "COMPLETED",
                                podInputs[stop.stopId]
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Delivered
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateStop(
                                stop.stopId,
                                "FAILED",
                                podInputs[stop.stopId]
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Failed
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Live Map & Report Issue */}
          <div className="xl:col-span-5 space-y-5">
            <RouteMap
              routes={[primaryRoute]}
              disruptions={disruptions}
              heightClass="h-[360px]"
            />

            <form
              onSubmit={reportIncident}
              className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                Report Road Blockage / Traffic Delay
              </h3>
              <p className="text-xs text-slate-400">
                Reporting an incident immediately notifies Fleet Control and
                triggers A* route recalculation.
              </p>

              <select
                value={incidentSegment}
                onChange={(e) => setIncidentSegment(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                {BENGALURU_SEGMENTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={incidentSeverity}
                onChange={(e) =>
                  setIncidentSeverity(
                    e.target.value as "MODERATE" | "SEVERE" | "CLOSED"
                  )
                }
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                <option value="MODERATE">Moderate Slowdown (1.5x)</option>
                <option value="SEVERE">Severe Gridlock (2.3x)</option>
                <option value="CLOSED">Road Closed (Full Detour)</option>
              </select>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                Broadcast Alert &amp; Recalculate Route
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
