import type { FuelType, VehicleRecord } from "@/lib/types";

export function getFuelUnitLabel(fuelType: FuelType): "L" | "kWh" | "kg" {
  if (fuelType === "ELECTRIC") return "kWh";
  if (fuelType === "CNG") return "kg";
  return "L";
}

export interface FuelEstimateResult {
  fuelUnits: number;
  unitLabel: "L" | "kWh" | "kg";
  fuelCostInr: number;
  co2Kg: number;
}

/**
 * Estimates traffic-adjusted fuel/energy consumption, cost in INR, and CO2 output.
 * Stop-and-go congestion increases ICE burn significantly more than EV regenerative braking.
 */
export function estimateFuelAndEmissions(
  vehicle: Pick<
    VehicleRecord,
    "fuelType" | "mileageKmPerUnit" | "costPerUnitInr" | "co2KgPerUnit"
  >,
  distanceKm: number,
  trafficFactor: number
): FuelEstimateResult {
  const safeDistance = Math.max(0, distanceKm);
  const safeMileage = Math.max(0.5, vehicle.mileageKmPerUnit);

  // EVs suffer smaller efficiency penalties in congestion due to regenerative braking
  const trafficPenaltyWeight = vehicle.fuelType === "ELECTRIC" ? 0.12 : 0.28;
  const effectivePenalty = 1 + Math.max(0, trafficFactor - 1) * trafficPenaltyWeight;

  const fuelUnits = Number(((safeDistance / safeMileage) * effectivePenalty).toFixed(2));
  const fuelCostInr = Number((fuelUnits * vehicle.costPerUnitInr).toFixed(2));
  const co2Kg = Number((fuelUnits * vehicle.co2KgPerUnit).toFixed(2));

  return {
    fuelUnits,
    unitLabel: getFuelUnitLabel(vehicle.fuelType),
    fuelCostInr,
    co2Kg,
  };
}
