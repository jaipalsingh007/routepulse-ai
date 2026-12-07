import type {
  DeliveryStopInput,
  OptimizationMode,
  ParetoPlanSummary,
  RoadDisruptionRecord,
  RouteSegmentDetail,
  VehicleRecord,
  VehicleRoutePlan,
} from "@/lib/types";
import { BENGALURU_DEPOT } from "./bengaluru-graph";
import {
  findShortestRoadPath,
  haversineKm,
  type RoutingWeights,
} from "./astar";
import { estimateFuelAndEmissions } from "./fuel";

export interface OptimizeBatchInput {
  depot?: { name: string; lat: number; lng: number };
  stops: DeliveryStopInput[];
  vehicles: VehicleRecord[];
  disruptions: RoadDisruptionRecord[];
  customWeights?: {
    speedWeight: number; // 0..100
    fuelWeight: number; // 0..100
    priorityWeight: number; // 0..100
  };
}

function parseWindowMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => Number.parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 12 * 60;
  return h * 60 + m;
}

function weightsForMode(
  mode: OptimizationMode,
  custom?: OptimizeBatchInput["customWeights"]
): { routing: RoutingWeights; priorityBias: number } {
  if (mode === "FASTEST") {
    return {
      routing: { timeWeight: 1.0, fuelWeight: 0.08, riskWeight: 0.45 },
      priorityBias: 0.35,
    };
  }
  if (mode === "ECO_FUEL") {
    return {
      routing: { timeWeight: 0.2, fuelWeight: 1.25, riskWeight: 0.25 },
      priorityBias: 0.15,
    };
  }
  if (mode === "PRIORITY_SLA") {
    return {
      routing: { timeWeight: 0.85, fuelWeight: 0.1, riskWeight: 0.9 },
      priorityBias: 2.2,
    };
  }
  const s = (custom?.speedWeight ?? 50) / 50;
  const f = (custom?.fuelWeight ?? 50) / 50;
  const p = (custom?.priorityWeight ?? 50) / 50;
  return {
    routing: {
      timeWeight: Math.max(0.1, s),
      fuelWeight: Math.max(0.05, f * 0.9),
      riskWeight: 0.4 + p * 0.4,
    },
    priorityBias: 0.2 + p * 1.4,
  };
}

function scoreVehicleSuitability(
  vehicle: VehicleRecord,
  mode: OptimizationMode,
  stopWeightKg: number
): number {
  if (mode === "ECO_FUEL") {
    // Strongly favor EV vans and bikes for eco mode
    const ecoBonus =
      vehicle.fuelType === "ELECTRIC"
        ? 0.45
        : vehicle.type === "BIKE"
        ? 0.65
        : 1.2;
    return ecoBonus * (1 + vehicle.costPerUnitInr / Math.max(1, vehicle.mileageKmPerUnit) / 15);
  }
  if (mode === "FASTEST") {
    return vehicle.type === "BIKE" && stopWeightKg <= 15 ? 0.78 : 1.0;
  }
  if (mode === "PRIORITY_SLA") {
    return vehicle.type === "BIKE" ? 0.82 : 1.0;
  }
  return 1.0;
}

function twoOptImprove(
  stops: DeliveryStopInput[],
  depotLat: number,
  depotLng: number,
  priorityBias: number
): DeliveryStopInput[] {
  if (stops.length < 3) return stops;

  const sequenceCost = (seq: DeliveryStopInput[]): number => {
    let dist = 0;
    let prevLat = depotLat;
    let prevLng = depotLng;
    let penalty = 0;
    for (let i = 0; i < seq.length; i++) {
      const stop = seq[i];
      dist += haversineKm(prevLat, prevLng, stop.lat, stop.lng);
      if (stop.priority === "URGENT") {
        penalty += i * 2.5 * priorityBias;
      }
      penalty += (parseWindowMinutes(stop.timeWindowEnd) / 600) * i * 0.15 * priorityBias;
      prevLat = stop.lat;
      prevLng = stop.lng;
    }
    return dist + penalty;
  };

  let best = [...stops];
  let bestCost = sequenceCost(best);
  let improved = true;
  let guard = 0;

  while (improved && guard < 25) {
    improved = false;
    guard++;
    for (let i = 0; i < best.length - 1; i++) {
      for (let k = i + 1; k < best.length; k++) {
        const candidate = [
          ...best.slice(0, i),
          ...best.slice(i, k + 1).reverse(),
          ...best.slice(k + 1),
        ];
        const candidateCost = sequenceCost(candidate);
        if (candidateCost + 0.01 < bestCost) {
          best = candidate;
          bestCost = candidateCost;
          improved = true;
        }
      }
    }
  }
  return best;
}

export function solveSingleModeVRP(
  input: OptimizeBatchInput,
  mode: OptimizationMode
): ParetoPlanSummary {
  const startedAt = performance.now();
  const depot = input.depot ?? BENGALURU_DEPOT;
  const activeVehicles = input.vehicles.filter((v) => v.status !== "MAINTENANCE");
  const { routing, priorityBias } = weightsForMode(mode, input.customWeights);

  // Order stops by priority + time window first for greedy capacitated clustering
  const sortedStops = [...input.stops].sort((a, b) => {
    const pDiff = (a.priority === "URGENT" ? 0 : 1) - (b.priority === "URGENT" ? 0 : 1);
    if (pDiff !== 0) return pDiff * (priorityBias > 0.5 ? 1 : 0);
    return parseWindowMinutes(a.timeWindowEnd) - parseWindowMinutes(b.timeWindowEnd);
  });

  const buckets = new Map<
    string,
    { vehicle: VehicleRecord; stops: DeliveryStopInput[]; loadKg: number; lastLat: number; lastLng: number }
  >();
  for (const vehicle of activeVehicles) {
    buckets.set(vehicle.id, {
      vehicle,
      stops: [],
      loadKg: 0,
      lastLat: depot.lat,
      lastLng: depot.lng,
    });
  }

  const unassignedStops: string[] = [];

  for (const stop of sortedStops) {
    let bestVehicleId: string | null = null;
    let bestScore = Infinity;

    for (const bucket of buckets.values()) {
      if (bucket.loadKg + stop.weightKg > bucket.vehicle.capacityKg) continue;

      const dist = haversineKm(bucket.lastLat, bucket.lastLng, stop.lat, stop.lng);
      const suitability = scoreVehicleSuitability(bucket.vehicle, mode, stop.weightKg);
      // Balance load across fleet when multiple vehicles are available
      const loadBalanceFactor = 1 + bucket.stops.length * 0.14;
      const score = (dist + 1.2) * suitability * loadBalanceFactor;

      if (score < bestScore) {
        bestScore = score;
        bestVehicleId = bucket.vehicle.id;
      }
    }

    if (!bestVehicleId) {
      unassignedStops.push(stop.customerName);
      continue;
    }

    const chosen = buckets.get(bestVehicleId)!;
    chosen.stops.push(stop);
    chosen.loadKg = Number((chosen.loadKg + stop.weightKg).toFixed(2));
    chosen.lastLat = stop.lat;
    chosen.lastLng = stop.lng;
  }

  const vehicleRoutes: VehicleRoutePlan[] = [];
  let totalDistanceKm = 0;
  let totalDurationMin = 0;
  let totalFuelCostInr = 0;
  let totalCo2Kg = 0;
  let trafficWeightSum = 0;
  let urgentOnTimeCount = 0;
  let urgentTotalCount = 0;

  for (const bucket of buckets.values()) {
    if (bucket.stops.length === 0) continue;

    // Sequence each vehicle's stops using 2-opt local search
    const orderedStops = twoOptImprove(bucket.stops, depot.lat, depot.lng, priorityBias);

    let cursorLat = depot.lat;
    let cursorLng = depot.lng;
    let routeDistKm = 0;
    let routeDurMin = 0;
    let weightedTraffic = 0;
    const geometry: [number, number][] = [];
    const segmentDetails: RouteSegmentDetail[] = [];
    const avoidedClosures = new Set<string>();
    const stopPlans: VehicleRoutePlan["stops"] = [];

    for (let idx = 0; idx < orderedStops.length; idx++) {
      const s = orderedStops[idx];
      const leg = findShortestRoadPath(
        cursorLat,
        cursorLng,
        s.lat,
        s.lng,
        bucket.vehicle,
        input.disruptions,
        routing
      );

      routeDistKm += leg.distanceKm;
      // Add 6 min avg service/drop-off dwell time per stop after first leg
      routeDurMin += leg.durationMin + (idx > 0 ? 6 : 0);
      weightedTraffic += leg.trafficFactor * leg.distanceKm;

      for (const c of leg.coordinates) {
        const last = geometry[geometry.length - 1];
        if (!last || last[0] !== c[0] || last[1] !== c[1]) {
          geometry.push(c);
        }
      }
      segmentDetails.push(...leg.segmentDetails);
      for (const av of leg.avoidedClosures) avoidedClosures.add(av);

      if (s.priority === "URGENT") {
        urgentTotalCount++;
        // Baseline dispatch starts 08:45 -> check ETA vs window
        if (8 * 60 + 45 + routeDurMin <= parseWindowMinutes(s.timeWindowEnd)) {
          urgentOnTimeCount++;
        }
      }

      stopPlans.push({
        stopId: s.id ?? `stop-${mode}-${bucket.vehicle.id}-${idx + 1}`,
        trackingCode: s.trackingCode ?? `RP-${1001 + idx}`,
        customerName: s.customerName,
        area: s.area,
        address: s.address,
        lat: s.lat,
        lng: s.lng,
        priority: s.priority,
        weightKg: s.weightKg,
        timeWindowStart: s.timeWindowStart,
        timeWindowEnd: s.timeWindowEnd,
        sequenceOrder: idx + 1,
        etaMinutes: Math.round(routeDurMin),
        legDistanceKm: leg.distanceKm,
        legDurationMin: leg.durationMin,
        status: "ASSIGNED",
      });

      cursorLat = s.lat;
      cursorLng = s.lng;
    }

    const avgTraffic = Number(
      (weightedTraffic / Math.max(0.1, routeDistKm)).toFixed(2)
    );
    const fuel = estimateFuelAndEmissions(bucket.vehicle, routeDistKm, avgTraffic);
    const capUtil = Math.min(
      100,
      Math.round((bucket.loadKg / Math.max(1, bucket.vehicle.capacityKg)) * 100)
    );
    const efficiencyScore = Math.min(
      99,
      Math.max(
        62,
        Math.round(96 - (avgTraffic - 1) * 14 + capUtil * 0.08 - (avoidedClosures.size > 0 ? 2 : 0))
      )
    );

    totalDistanceKm += routeDistKm;
    totalDurationMin += routeDurMin;
    totalFuelCostInr += fuel.fuelCostInr;
    totalCo2Kg += fuel.co2Kg;
    trafficWeightSum += avgTraffic * routeDistKm;

    vehicleRoutes.push({
      id: `route-${mode.toLowerCase()}-${bucket.vehicle.id}`,
      vehicleId: bucket.vehicle.id,
      vehicleCode: bucket.vehicle.code,
      vehicleName: bucket.vehicle.name,
      vehicleType: bucket.vehicle.type,
      fuelType: bucket.vehicle.fuelType,
      driverId: bucket.vehicle.driverId,
      driverName: bucket.vehicle.driverName ?? "Unassigned",
      mode,
      stops: stopPlans,
      totalLoadKg: bucket.loadKg,
      capacityUtilizationPct: capUtil,
      totalDistanceKm: Number(routeDistKm.toFixed(2)),
      totalDurationMin: Math.round(routeDurMin),
      estimatedFuelUnits: fuel.fuelUnits,
      fuelUnitLabel: fuel.unitLabel,
      estimatedFuelCostInr: fuel.fuelCostInr,
      estimatedCo2Kg: fuel.co2Kg,
      trafficFactor: avgTraffic,
      efficiencyScore,
      geometry,
      segmentDetails,
      avoidedClosures: Array.from(avoidedClosures),
    });
  }

  const avgTrafficFactor = Number(
    (trafficWeightSum / Math.max(0.1, totalDistanceKm)).toFixed(2)
  );
  const urgentSlaScore =
    urgentTotalCount > 0 ? Math.round((urgentOnTimeCount / urgentTotalCount) * 100) : 100;
  const overallEfficiency =
    vehicleRoutes.length > 0
      ? Math.round(
          vehicleRoutes.reduce((sum, r) => sum + r.efficiencyScore, 0) /
            vehicleRoutes.length
        )
      : 0;

  const meta: Record<OptimizationMode, { label: string; tagline: string }> = {
    FASTEST: {
      label: "Fastest Time",
      tagline: "Minimizes total transit duration & arterial congestion delays",
    },
    ECO_FUEL: {
      label: "Eco & Lowest Fuel",
      tagline: "Prioritizes EV/Bikes & fuel-optimal corridors to cut INR & CO2",
    },
    PRIORITY_SLA: {
      label: "Priority SLA Shield",
      tagline: "Locks urgent delivery windows first & buffers disruption risk",
    },
    CUSTOM: {
      label: "Custom Weighted",
      tagline: "Balanced dynamically using your Speed / Fuel / SLA sliders",
    },
  };

  return {
    mode,
    label: meta[mode].label,
    tagline: meta[mode].tagline,
    computeTimeMs: Math.max(1, Math.round(performance.now() - startedAt)),
    totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
    totalDurationMin: Math.round(totalDurationMin),
    totalFuelCostInr: Number(totalFuelCostInr.toFixed(2)),
    totalCo2Kg: Number(totalCo2Kg.toFixed(2)),
    avgTrafficFactor,
    urgentSlaScore,
    efficiencyScore: overallEfficiency,
    unassignedStops,
    vehicleRoutes,
  };
}

export function generateParetoPlans(
  input: OptimizeBatchInput
): {
  fastest: ParetoPlanSummary;
  eco: ParetoPlanSummary;
  priority: ParetoPlanSummary;
  custom?: ParetoPlanSummary;
} {
  const fastest = solveSingleModeVRP(input, "FASTEST");
  const eco = solveSingleModeVRP(input, "ECO_FUEL");
  const priority = solveSingleModeVRP(input, "PRIORITY_SLA");
  const custom = input.customWeights
    ? solveSingleModeVRP(input, "CUSTOM")
    : undefined;

  return { fastest, eco, priority, custom };
}
