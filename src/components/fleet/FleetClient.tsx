"use client";

import React, { useMemo, useState } from "react";
import { Fuel, Leaf, Plus, Truck, Zap } from "lucide-react";
import type { FuelType, UserRecord, VehicleRecord, VehicleType } from "@/lib/types";
import { estimateFuelAndEmissions } from "@/lib/routing/fuel";

interface FleetClientProps {
  initialVehicles: VehicleRecord[];
  drivers: Array<Omit<UserRecord, "passwordHash">>;
}

export function FleetClient({ initialVehicles, drivers }: FleetClientProps) {
  const [vehicles, setVehicles] = useState<VehicleRecord[]>(initialVehicles);
  const [simDistanceKm, setSimDistanceKm] = useState(45);
  const [simTrafficFactor, setSimTrafficFactor] = useState(1.35);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // New vehicle form
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<VehicleType>("EV_VAN");
  const [fuelType, setFuelType] = useState<FuelType>("ELECTRIC");
  const [mileage, setMileage] = useState("5.5");
  const [capacity, setCapacity] = useState("550");
  const [tariff, setTariff] = useState("8.5");

  const fuelComparison = useMemo(() => {
    return vehicles.map((v) => {
      const est = estimateFuelAndEmissions(v, simDistanceKm, simTrafficFactor);
      return {
        vehicle: v,
        ...est,
        costPerKm: Number((est.fuelCostInr / Math.max(1, simDistanceKm)).toFixed(2)),
      };
    });
  }, [vehicles, simDistanceKm, simTrafficFactor]);

  async function updateVehicleField(
    id: string,
    patch: {
      driverId?: string | null;
      status?: "AVAILABLE" | "ON_ROUTE" | "MAINTENANCE";
      costPerUnitInr?: number;
    }
  ) {
    setSavingId(id);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/fleet", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = (await res.json()) as { vehicle?: VehicleRecord; error?: string };
      if (res.ok && data.vehicle) {
        setVehicles((prev) =>
          prev.map((v) => (v.id === id ? data.vehicle! : v))
        );
        setStatusMsg(`Updated ${data.vehicle.code} successfully.`);
      } else {
        setStatusMsg(data.error ?? "Update failed");
      }
    } finally {
      setSavingId(null);
    }
  }

  async function addVehicle(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    const co2 =
      fuelType === "ELECTRIC"
        ? 0.41
        : fuelType === "DIESEL"
        ? 2.68
        : fuelType === "CNG"
        ? 1.95
        : 2.31;

    const res = await fetch("/api/fleet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        type,
        fuelType,
        mileageKmPerUnit: Number.parseFloat(mileage) || 12,
        capacityKg: Number.parseFloat(capacity) || 500,
        costPerUnitInr: Number.parseFloat(tariff) || 90,
        co2KgPerUnit: co2,
        driverId: null,
      }),
    });
    const data = (await res.json()) as { vehicle?: VehicleRecord; error?: string };
    if (res.ok && data.vehicle) {
      setVehicles((prev) => [...prev, data.vehicle!]);
      setCode("");
      setName("");
      setStatusMsg(`Added vehicle ${data.vehicle.code} to fleet.`);
    } else {
      setStatusMsg(data.error ?? "Unable to add vehicle");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Fleet &amp; Fuel Cost Optimization Module
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Compare Bikes, EV Vans, Pickups, and Light Trucks on real INR fuel
          tariffs, traffic-adjusted burn, and CO₂ impact.
        </p>
      </div>

      {statusMsg ? (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          {statusMsg}
        </div>
      ) : null}

      {/* Interactive Distance vs Fuel Cost Comparator */}
      <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Fuel className="h-4 w-4 text-emerald-400" />
              Distance vs. Estimated Fuel Cost &amp; CO₂ Comparator
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Adjust route length and Bengaluru congestion factor to compare
              vehicle unit economics before dispatch.
            </p>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2">
              <span className="text-slate-300">Distance: {simDistanceKm} km</span>
              <input
                type="range"
                min={10}
                max={150}
                value={simDistanceKm}
                onChange={(e) => setSimDistanceKm(Number(e.target.value))}
                className="accent-emerald-400"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="text-slate-300">
                Traffic: {simTrafficFactor.toFixed(2)}x
              </span>
              <input
                type="range"
                min={100}
                max={240}
                value={Math.round(simTrafficFactor * 100)}
                onChange={(e) =>
                  setSimTrafficFactor(Number(e.target.value) / 100)
                }
                className="accent-amber-400"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {fuelComparison.map((item) => (
            <div
              key={item.vehicle.id}
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  {item.vehicle.name}
                </span>
                {item.vehicle.fuelType === "ELECTRIC" ? (
                  <Zap className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Truck className="h-4 w-4 text-cyan-400" />
                )}
              </div>
              <div className="text-xs font-mono text-slate-400">
                {item.vehicle.code} · {item.vehicle.fuelType}
              </div>
              <div className="pt-2 border-t border-slate-800 flex items-baseline justify-between">
                <span className="text-xl font-bold text-emerald-300">
                  ₹{item.fuelCostInr}
                </span>
                <span className="text-xs text-slate-400">
                  ₹{item.costPerKm}/km
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>
                  {item.fuelUnits} {item.unitLabel}
                </span>
                <span className="flex items-center gap-1 text-emerald-400">
                  <Leaf className="h-3 w-3" /> {item.co2Kg} kg CO₂
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fleet Inventory & Driver Assignment Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            Active Fleet Vehicles &amp; Driver Assignments
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-3">Vehicle</th>
                  <th className="py-2.5 pr-3">Type / Fuel</th>
                  <th className="py-2.5 pr-3">Mileage</th>
                  <th className="py-2.5 pr-3">Capacity</th>
                  <th className="py-2.5 pr-3">Assigned Driver</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {vehicles.map((v) => (
                  <tr key={v.id} className="text-slate-200">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-white">{v.name}</div>
                      <div className="font-mono text-slate-400">{v.code}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <div>{v.type}</div>
                      <div className="text-slate-400">
                        {v.fuelType} (₹{v.costPerUnitInr})
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      {v.mileageKmPerUnit} km/
                      {v.fuelType === "ELECTRIC" ? "kWh" : "L"}
                    </td>
                    <td className="py-3 pr-3">{v.capacityKg} kg</td>
                    <td className="py-3 pr-3">
                      <select
                        disabled={savingId === v.id}
                        value={v.driverId ?? ""}
                        onChange={(e) =>
                          void updateVehicleField(v.id, {
                            driverId: e.target.value || null,
                          })
                        }
                        className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white"
                      >
                        <option value="">Unassigned</option>
                        {drivers.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3">
                      <select
                        disabled={savingId === v.id}
                        value={v.status}
                        onChange={(e) =>
                          void updateVehicleField(v.id, {
                            status: e.target.value as VehicleRecord["status"],
                          })
                        }
                        className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white"
                      >
                        <option value="AVAILABLE">AVAILABLE</option>
                        <option value="ON_ROUTE">ON_ROUTE</option>
                        <option value="MAINTENANCE">MAINTENANCE</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Vehicle Form */}
        <form
          onSubmit={addVehicle}
          className="xl:col-span-4 rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Plus className="h-4 w-4 text-emerald-400" />
            Register New Vehicle
          </h3>

          <input
            type="text"
            required
            placeholder="Plate Code (e.g. KA-01-RP-550)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            required
            placeholder="Model Name (e.g. Euler HiLoad EV)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as VehicleType)}
              className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
            >
              <option value="BIKE">BIKE</option>
              <option value="EV_VAN">EV_VAN</option>
              <option value="PICKUP_VAN">PICKUP_VAN</option>
              <option value="LIGHT_TRUCK">LIGHT_TRUCK</option>
            </select>
            <select
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value as FuelType)}
              className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
            >
              <option value="ELECTRIC">ELECTRIC</option>
              <option value="PETROL">PETROL</option>
              <option value="DIESEL">DIESEL</option>
              <option value="CNG">CNG</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              step="0.1"
              value={mileage}
              onChange={(e) => setMileage(e.target.value)}
              placeholder="Mileage"
              className="rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-white"
            />
            <input
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="Cap kg"
              className="rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-white"
            />
            <input
              type="number"
              step="0.1"
              value={tariff}
              onChange={(e) => setTariff(e.target.value)}
              placeholder="INR/unit"
              className="rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            Add Vehicle to Fleet
          </button>
        </form>
      </div>
    </div>
  );
}
