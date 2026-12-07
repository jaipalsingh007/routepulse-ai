import { describe, expect, it } from "vitest";
import { findShortestRoadPath } from "@/lib/routing/astar";
import { estimateFuelAndEmissions } from "@/lib/routing/fuel";
import { generateParetoPlans } from "@/lib/routing/vrp";
import {
  BENGALURU_DEPOT,
  BENGALURU_NODES,
} from "@/lib/routing/bengaluru-graph";
import {
  createSeedDisruptions,
  createSeedVehicles,
  INITIAL_STOP_INPUTS,
} from "@/lib/data/bengaluru-seed";
import {
  hasRequiredRole,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth/session";

describe("RoutePulse AI Core Algorithms & Security", () => {
  const vehicles = createSeedVehicles();

  it("computes A* shortest path and dynamically detours around closed segments", () => {
    const hsr = BENGALURU_NODES.find((n) => n.id === "n-hsr")!;
    const bellandur = BENGALURU_NODES.find((n) => n.id === "n-bellandur")!;

    const baseline = findShortestRoadPath(
      hsr.lat,
      hsr.lng,
      bellandur.lat,
      bellandur.lng,
      vehicles[1],
      [],
      { timeWeight: 1, fuelWeight: 0.1, riskWeight: 0.4 }
    );

    const closed = findShortestRoadPath(
      hsr.lat,
      hsr.lng,
      bellandur.lat,
      bellandur.lng,
      vehicles[1],
      [
        {
          id: "d-1",
          segmentId: "seg-hsr-bellandur",
          label: "Outer Ring Rd Bellandur Waterlogging Closure",
          severity: "CLOSED",
          multiplier: 99,
          active: true,
          reportedBy: "Test",
          createdAt: new Date().toISOString(),
        },
      ],
      { timeWeight: 1, fuelWeight: 0.1, riskWeight: 0.4 }
    );

    expect(baseline.reachable).toBe(true);
    expect(closed.reachable).toBe(true);
    expect(closed.avoidedClosures).toContain(
      "Outer Ring Rd Bellandur Waterlogging Closure"
    );
    expect(closed.distanceKm).toBeGreaterThan(baseline.distanceKm);
  });

  it("generates 3 distinct Pareto VRP plans in well under 10 seconds", () => {
    const disruptions = createSeedDisruptions();
    const pareto = generateParetoPlans({
      depot: BENGALURU_DEPOT,
      stops: INITIAL_STOP_INPUTS,
      vehicles: vehicles.slice(0, 3),
      disruptions,
    });

    expect(pareto.fastest.computeTimeMs).toBeLessThan(1000);
    expect(pareto.eco.totalFuelCostInr).toBeLessThanOrEqual(
      pareto.fastest.totalFuelCostInr + 50
    );
    expect(pareto.priority.urgentSlaScore).toBeGreaterThanOrEqual(75);
    expect(pareto.eco.vehicleRoutes.length).toBeGreaterThan(0);

    // Ensure every route obeys vehicle capacity
    for (const r of pareto.eco.vehicleRoutes) {
      const veh = vehicles.find((v) => v.id === r.vehicleId)!;
      expect(r.totalLoadKg).toBeLessThanOrEqual(veh.capacityKg);
    }
  });

  it("calculates EV vs Diesel fuel costs accurately under traffic", () => {
    const ev = vehicles.find((v) => v.fuelType === "ELECTRIC")!;
    const truck = vehicles.find((v) => v.type === "LIGHT_TRUCK")!;

    const evCost = estimateFuelAndEmissions(ev, 50, 1.4);
    const truckCost = estimateFuelAndEmissions(truck, 50, 1.4);

    expect(evCost.unitLabel).toBe("kWh");
    expect(truckCost.unitLabel).toBe("L");
    expect(evCost.fuelCostInr).toBeLessThan(truckCost.fuelCostInr);
    expect(evCost.co2Kg).toBeLessThan(truckCost.co2Kg);
  });

  it("signs, verifies JWT sessions, and enforces RBAC roles", async () => {
    const driver = {
      id: "usr-driver-1",
      name: "Karthik Gowda",
      email: "driver.karthik@routepulse.in",
      role: "DRIVER" as const,
      phone: "+91-98801-31001",
      avatarColor: "#06b6d4",
    };

    const token = await signSessionToken(driver);
    const verified = await verifySessionToken(token);

    expect(verified?.email).toBe(driver.email);
    expect(verified?.role).toBe("DRIVER");
    expect(hasRequiredRole(verified, ["ADMIN", "FLEET_MANAGER"])).toBe(false);
    expect(hasRequiredRole(verified, ["DRIVER"])).toBe(true);
    expect(await verifySessionToken("tampered.token.value")).toBeNull();
  });
});
