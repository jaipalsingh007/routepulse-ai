import bcrypt from "bcryptjs";
import type {
  AuditEventRecord,
  DashboardKPIs,
  DeliveryBatchRecord,
  DeliveryStatus,
  DeliveryStopInput,
  DeliveryStopRecord,
  DisruptionSeverity,
  OptimizationMode,
  RoadDisruptionRecord,
  SessionUser,
  UserRecord,
  UserRole,
  VehicleRecord,
} from "@/lib/types";
import { BENGALURU_DEPOT } from "@/lib/routing/bengaluru-graph";
import { solveSingleModeVRP } from "@/lib/routing/vrp";
import {
  createSeedAuditEvents,
  createSeedBatch,
  createSeedDisruptions,
  createSeedUsers,
  createSeedVehicles,
} from "./bengaluru-seed";

interface RoutePulseStore {
  users: UserRecord[];
  vehicles: VehicleRecord[];
  disruptions: RoadDisruptionRecord[];
  batches: DeliveryBatchRecord[];
  auditEvents: AuditEventRecord[];
  trackingCounter: number;
}

const globalForStore = globalThis as unknown as {
  __routePulseStore?: RoutePulseStore;
};

function getStore(): RoutePulseStore {
  if (!globalForStore.__routePulseStore) {
    const users = createSeedUsers();
    const vehicles = createSeedVehicles();
    const disruptions = createSeedDisruptions();
    const initialBatch = createSeedBatch(vehicles, disruptions);
    const auditEvents = createSeedAuditEvents();

    globalForStore.__routePulseStore = {
      users,
      vehicles,
      disruptions,
      batches: [initialBatch],
      auditEvents,
      trackingCounter: 1020,
    };
  }
  return globalForStore.__routePulseStore;
}

function addAudit(
  store: RoutePulseStore,
  actor: Pick<SessionUser, "id" | "name" | "role"> | null,
  action: string,
  summary: string,
  metadata: Record<string, unknown> = {}
) {
  store.auditEvents.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorId: actor?.id ?? null,
    actorName: actor?.name ?? "System",
    actorRole: actor?.role ?? "SYSTEM",
    action,
    summary,
    metadata,
    createdAt: new Date().toISOString(),
  });
  if (store.auditEvents.length > 80) {
    store.auditEvents.length = 80;
  }
}

export const repository = {
  isDatabaseConfigured(): boolean {
    return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
  },

  findUserByEmail(email: string): UserRecord | undefined {
    const store = getStore();
    return store.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
  },

  findUserById(id: string): UserRecord | undefined {
    return getStore().users.find((u) => u.id === id);
  },

  listUsers(): Omit<UserRecord, "passwordHash">[] {
    return getStore().users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      phone: u.phone,
      avatarColor: u.avatarColor,
      active: u.active,
      createdAt: u.createdAt,
    }));
  },

  createUser(
    input: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
      phone: string;
    },
    actor: SessionUser
  ): Omit<UserRecord, "passwordHash"> {
    const store = getStore();
    const existing = this.findUserByEmail(input.email);
    if (existing) {
      throw new Error("A user with this email already exists");
    }
    const palette = ["#10b981", "#06b6d4", "#f59e0b", "#6366f1", "#ec4899"];
    const user: UserRecord = {
      id: `usr-${Date.now()}`,
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash: bcrypt.hashSync(input.password, 8),
      role: input.role,
      phone: input.phone,
      avatarColor: palette[store.users.length % palette.length],
      active: true,
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    addAudit(
      store,
      actor,
      "USER_CREATED",
      `Created ${input.role} account for ${input.name} (${input.email}).`
    );
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      avatarColor: user.avatarColor,
      active: user.active,
      createdAt: user.createdAt,
    };
  },

  toggleUserActive(userId: string, actor: SessionUser) {
    const store = getStore();
    const target = store.users.find((u) => u.id === userId);
    if (!target) throw new Error("User not found");
    target.active = !target.active;
    addAudit(
      store,
      actor,
      "USER_STATUS_CHANGED",
      `${target.active ? "Activated" : "Suspended"} user ${target.name}.`
    );
    return { id: target.id, active: target.active };
  },

  listVehicles(): VehicleRecord[] {
    const store = getStore();
    return store.vehicles.map((v) => {
      const driver = v.driverId
        ? store.users.find((u) => u.id === v.driverId)
        : null;
      return {
        ...v,
        driverName: driver ? driver.name : null,
      };
    });
  },

  createVehicle(
    input: Omit<VehicleRecord, "id" | "status" | "driverName">,
    actor: SessionUser
  ): VehicleRecord {
    const store = getStore();
    const driver = input.driverId
      ? store.users.find((u) => u.id === input.driverId)
      : null;
    const vehicle: VehicleRecord = {
      ...input,
      id: `veh-${Date.now()}`,
      status: "AVAILABLE",
      driverId: input.driverId ?? null,
      driverName: driver?.name ?? null,
    };
    store.vehicles.push(vehicle);
    addAudit(
      store,
      actor,
      "VEHICLE_ADDED",
      `Added vehicle ${vehicle.code} (${vehicle.name}, ${vehicle.capacityKg} kg).`
    );
    return vehicle;
  },

  updateVehicle(
    input: {
      id: string;
      mileageKmPerUnit?: number;
      capacityKg?: number;
      costPerUnitInr?: number;
      status?: "AVAILABLE" | "ON_ROUTE" | "MAINTENANCE";
      driverId?: string | null;
    },
    actor: SessionUser
  ): VehicleRecord {
    const store = getStore();
    const vehicle = store.vehicles.find((v) => v.id === input.id);
    if (!vehicle) throw new Error("Vehicle not found");

    if (input.mileageKmPerUnit !== undefined)
      vehicle.mileageKmPerUnit = input.mileageKmPerUnit;
    if (input.capacityKg !== undefined) vehicle.capacityKg = input.capacityKg;
    if (input.costPerUnitInr !== undefined)
      vehicle.costPerUnitInr = input.costPerUnitInr;
    if (input.status !== undefined) vehicle.status = input.status;
    if (input.driverId !== undefined) {
      vehicle.driverId = input.driverId;
      const driver = input.driverId
        ? store.users.find((u) => u.id === input.driverId)
        : null;
      vehicle.driverName = driver?.name ?? null;
    }

    addAudit(
      store,
      actor,
      "VEHICLE_UPDATED",
      `Updated vehicle ${vehicle.code} (${vehicle.status}, driver: ${
        vehicle.driverName ?? "Unassigned"
      }).`
    );
    return { ...vehicle };
  },

  listDisruptions(): RoadDisruptionRecord[] {
    return [...getStore().disruptions];
  },

  /**
   * Injects, updates, or clears a road disruption and immediately recalculates active routes
   * using A* shortest-path avoidance so dispatchers & drivers see live rerouting.
   */
  upsertDisruption(
    input: {
      segmentId: string;
      label: string;
      severity: DisruptionSeverity;
      multiplier: number;
      active?: boolean;
    },
    actor: Pick<SessionUser, "id" | "name" | "role"> | null
  ): {
    disruptions: RoadDisruptionRecord[];
    reroutedBatchesCount: number;
  } {
    const store = getStore();
    const existing = store.disruptions.find(
      (d) => d.segmentId === input.segmentId
    );
    const shouldBeActive = input.active ?? true;

    if (existing) {
      existing.label = input.label;
      existing.severity = input.severity;
      existing.multiplier = input.multiplier;
      existing.active = shouldBeActive;
      existing.reportedBy = actor?.name ?? "System";
    } else if (shouldBeActive) {
      store.disruptions.unshift({
        id: `dis-${Date.now()}`,
        segmentId: input.segmentId,
        label: input.label,
        severity: input.severity,
        multiplier: input.multiplier,
        active: true,
        reportedBy: actor?.name ?? "Traffic Control",
        createdAt: new Date().toISOString(),
      });
    }

    const reroutedBatchesCount = this.recalculateActiveBatches();
    addAudit(
      store,
      actor,
      shouldBeActive ? "DISRUPTION_INJECTED" : "DISRUPTION_CLEARED",
      `${shouldBeActive ? "Activated" : "Cleared"} ${input.severity} disruption on "${
        input.label
      }"; A* dynamically recalculated ${reroutedBatchesCount} active batch(es).`,
      { segmentId: input.segmentId, severity: input.severity }
    );

    return {
      disruptions: this.listDisruptions(),
      reroutedBatchesCount,
    };
  },

  recalculateActiveBatches(): number {
    const store = getStore();
    let count = 0;
    const vehicles = this.listVehicles();

    for (const batch of store.batches) {
      if (batch.status === "COMPLETED") continue;
      const batchVehicleIds = new Set(batch.routes.map((r) => r.vehicleId));
      const selectedVehicles = vehicles.filter((v) => batchVehicleIds.has(v.id));
      if (selectedVehicles.length === 0) continue;

      const stopInputs: DeliveryStopInput[] = batch.stops.map((s) => ({
        id: s.id,
        trackingCode: s.trackingCode,
        customerName: s.customerName,
        customerPhone: s.customerPhone,
        address: s.address,
        area: s.area,
        lat: s.lat,
        lng: s.lng,
        priority: s.priority,
        timeWindowStart: s.timeWindowStart,
        timeWindowEnd: s.timeWindowEnd,
        weightKg: s.weightKg,
      }));

      const replanned = solveSingleModeVRP(
        {
          depot: {
            name: batch.depotName,
            lat: batch.depotLat,
            lng: batch.depotLng,
          },
          stops: stopInputs,
          vehicles: selectedVehicles,
          disruptions: store.disruptions,
        },
        batch.optimizationMode
      );

      // Preserve existing stop completion states while updating ETAs & route geometry
      const oldStopMap = new Map(batch.stops.map((s) => [s.id, s]));
      for (const route of replanned.vehicleRoutes) {
        for (const rs of route.stops) {
          const prev = oldStopMap.get(rs.stopId);
          if (prev) {
            rs.status = prev.status;
            prev.etaMinutes = rs.etaMinutes;
            prev.sequenceOrder = rs.sequenceOrder;
            prev.assignedRouteId = route.id;
          }
        }
      }

      batch.routes = replanned.vehicleRoutes;
      batch.plannedDistanceKm = replanned.totalDistanceKm;
      batch.plannedFuelCostInr = replanned.totalFuelCostInr;
      batch.estimatedCo2Kg = replanned.totalCo2Kg;
      batch.efficiencyScore = replanned.efficiencyScore;
      count++;
    }

    return count;
  },

  listBatches(): DeliveryBatchRecord[] {
    return getStore().batches;
  },

  dispatchNewBatch(
    input: {
      batchName: string;
      mode: OptimizationMode;
      stops: DeliveryStopInput[];
      vehicleIds: string[];
      customWeights?: {
        speedWeight: number;
        fuelWeight: number;
        priorityWeight: number;
      };
    },
    actor: SessionUser
  ): DeliveryBatchRecord {
    const store = getStore();
    const vehicles = this.listVehicles().filter((v) =>
      input.vehicleIds.includes(v.id)
    );
    if (vehicles.length === 0) {
      throw new Error("No valid vehicles selected for dispatch");
    }

    const enrichedStops: DeliveryStopInput[] = input.stops.map((s, idx) => {
      store.trackingCounter += 1;
      return {
        ...s,
        id: s.id ?? `stp-${Date.now()}-${idx}`,
        trackingCode: s.trackingCode ?? `RP-${store.trackingCounter}`,
      };
    });

    const plan = solveSingleModeVRP(
      {
        depot: BENGALURU_DEPOT,
        stops: enrichedStops,
        vehicles,
        disruptions: store.disruptions,
        customWeights: input.customWeights,
      },
      input.mode
    );

    const batchId = `batch-${Date.now()}`;
    const now = new Date().toISOString();
    const stopRecords: DeliveryStopRecord[] = [];

    for (const route of plan.vehicleRoutes) {
      const veh = store.vehicles.find((v) => v.id === route.vehicleId);
      if (veh) veh.status = "ON_ROUTE";

      for (const rs of route.stops) {
        const orig = enrichedStops.find((x) => x.id === rs.stopId)!;
        stopRecords.push({
          id: rs.stopId,
          batchId,
          trackingCode: rs.trackingCode,
          customerName: orig.customerName,
          customerPhone: orig.customerPhone,
          address: orig.address,
          area: orig.area,
          lat: orig.lat,
          lng: orig.lng,
          priority: orig.priority,
          timeWindowStart: orig.timeWindowStart,
          timeWindowEnd: orig.timeWindowEnd,
          weightKg: orig.weightKg,
          status: "ASSIGNED",
          sequenceOrder: rs.sequenceOrder,
          etaMinutes: rs.etaMinutes,
          actualMinutes: null,
          podNote: null,
          failureReason: null,
          assignedRouteId: route.id,
          updatedAt: now,
        });
      }
    }

    const batch: DeliveryBatchRecord = {
      id: batchId,
      name: input.batchName,
      depotName: BENGALURU_DEPOT.name,
      depotLat: BENGALURU_DEPOT.lat,
      depotLng: BENGALURU_DEPOT.lng,
      status: "DISPATCHED",
      optimizationMode: input.mode,
      plannedDistanceKm: plan.totalDistanceKm,
      actualDistanceKm: null,
      plannedFuelCostInr: plan.totalFuelCostInr,
      estimatedCo2Kg: plan.totalCo2Kg,
      efficiencyScore: plan.efficiencyScore,
      createdAt: now,
      routes: plan.vehicleRoutes,
      stops: stopRecords,
    };

    store.batches.unshift(batch);
    addAudit(
      store,
      actor,
      "BATCH_DISPATCHED",
      `Dispatched "${batch.name}" (${stopRecords.length} stops, ${plan.vehicleRoutes.length} vehicles) in ${input.mode} mode.`,
      { batchId, mode: input.mode, distanceKm: plan.totalDistanceKm }
    );

    return batch;
  },

  getDriverWorkspace(driverId: string) {
    const store = getStore();
    const vehicles = this.listVehicles();
    const assignedVehicle =
      vehicles.find((v) => v.driverId === driverId) ?? null;

    const activeRoutes = [];
    for (const batch of store.batches) {
      for (const route of batch.routes) {
        if (
          route.driverId === driverId ||
          (assignedVehicle && route.vehicleId === assignedVehicle.id)
        ) {
          const stopDetails = route.stops.map((rs) => {
            const fullStop = batch.stops.find((s) => s.id === rs.stopId);
            return {
              ...rs,
              status: fullStop?.status ?? rs.status,
              customerPhone: fullStop?.customerPhone ?? "",
              podNote: fullStop?.podNote ?? null,
              failureReason: fullStop?.failureReason ?? null,
            };
          });
          activeRoutes.push({
            batchId: batch.id,
            batchName: batch.name,
            route: { ...route, stops: stopDetails },
          });
        }
      }
    }

    return {
      vehicle: assignedVehicle,
      activeRoutes,
      disruptions: this.listDisruptions().filter((d) => d.active),
    };
  },

  updateStopStatus(
    stopId: string,
    actor: SessionUser,
    status: DeliveryStatus,
    podNote?: string,
    failureReason?: string
  ): DeliveryStopRecord {
    const store = getStore();
    for (const batch of store.batches) {
      const stop = batch.stops.find((s) => s.id === stopId);
      if (!stop) continue;

      if (actor.role === "DRIVER") {
        const assignedRoute = batch.routes.find(
          (r) => r.id === stop.assignedRouteId
        );
        if (assignedRoute && assignedRoute.driverId !== actor.id) {
          throw new Error("You can only update deliveries assigned to your route");
        }
      }

      stop.status = status;
      stop.updatedAt = new Date().toISOString();
      if (podNote) stop.podNote = podNote;
      if (failureReason) stop.failureReason = failureReason;
      if (status === "COMPLETED" && stop.actualMinutes === null) {
        stop.actualMinutes = Math.max(5, stop.etaMinutes - 1);
      }

      for (const r of batch.routes) {
        const rs = r.stops.find((x) => x.stopId === stopId);
        if (rs) rs.status = status;
      }

      const allDone = batch.stops.every(
        (s) => s.status === "COMPLETED" || s.status === "FAILED"
      );
      if (allDone) {
        batch.status = "COMPLETED";
        batch.actualDistanceKm = Number(
          (batch.plannedDistanceKm * 0.98).toFixed(2)
        );
      } else {
        batch.status = "IN_PROGRESS";
      }

      addAudit(
        store,
        actor,
        `DELIVERY_${status}`,
        `${actor.name} marked ${stop.trackingCode} (${stop.area}) as ${status}${
          podNote ? ` — "${podNote}"` : failureReason ? ` — "${failureReason}"` : ""
        }.`
      );
      return { ...stop };
    }
    throw new Error("Delivery stop not found");
  },

  getTrackingByCode(code: string) {
    const store = getStore();
    const clean = code.trim().toUpperCase();
    for (const batch of store.batches) {
      const stop = batch.stops.find(
        (s) => s.trackingCode.toUpperCase() === clean
      );
      if (!stop) continue;
      const route = batch.routes.find((r) => r.id === stop.assignedRouteId);
      const activeDisruptions = store.disruptions.filter((d) => d.active);
      return {
        trackingCode: stop.trackingCode,
        customerName: stop.customerName,
        area: stop.area,
        address: stop.address,
        priority: stop.priority,
        status: stop.status,
        timeWindow: `${stop.timeWindowStart} – ${stop.timeWindowEnd}`,
        etaMinutes: stop.etaMinutes,
        actualMinutes: stop.actualMinutes,
        podNote: stop.podNote,
        failureReason: stop.failureReason,
        batchName: batch.name,
        vehicleName: route?.vehicleName ?? "Assigned Courier",
        vehicleCode: route?.vehicleCode ?? "BLR-FLEET",
        driverName: route?.driverName ?? "RoutePulse Driver",
        avoidedClosures: route?.avoidedClosures ?? [],
        activeTrafficAlerts: activeDisruptions.map((d) => d.label),
        updatedAt: stop.updatedAt,
      };
    }
    return null;
  },

  getDashboardKPIs(): DashboardKPIs {
    const store = getStore();
    const vehicles = store.vehicles;
    const allStops = store.batches.flatMap((b) => b.stops);
    const completed = allStops.filter((s) => s.status === "COMPLETED");
    const closedOrFailed = allStops.filter(
      (s) => s.status === "COMPLETED" || s.status === "FAILED"
    );

    const avgTime =
      completed.length > 0
        ? Math.round(
            completed.reduce(
              (sum, s) => sum + (s.actualMinutes ?? s.etaMinutes),
              0
            ) / completed.length
          )
        : 24;

    const onTimeCount = completed.filter(
      (s) => (s.actualMinutes ?? s.etaMinutes) <= s.etaMinutes + 5
    ).length;

    const onTimeRate =
      completed.length > 0 ? Math.round((onTimeCount / completed.length) * 100) : 96;

    const totalFuelCost = store.batches.reduce(
      (sum, b) => sum + b.plannedFuelCostInr,
      0
    );
    const fuelPerDelivery =
      allStops.length > 0
        ? Number((totalFuelCost / allStops.length).toFixed(2))
        : 0;

    const avgEfficiency =
      store.batches.length > 0
        ? Math.round(
            store.batches.reduce((sum, b) => sum + b.efficiencyScore, 0) /
              store.batches.length
          )
        : 91;

    const activeVehicles = vehicles.filter((v) => v.status === "ON_ROUTE").length;
    const vehicleUtilPct =
      vehicles.length > 0
        ? Math.round((activeVehicles / vehicles.length) * 100)
        : 0;

    const completionRate =
      allStops.length > 0
        ? Math.round((completed.length / Math.max(1, closedOrFailed.length || allStops.length)) * 100)
        : 0;

    // Estimate CO2 saved vs unoptimized diesel baseline (~0.24 kg/km)
    const totalKm = store.batches.reduce((sum, b) => sum + b.plannedDistanceKm, 0);
    const baselineCo2 = totalKm * 0.24;
    const actualCo2 = store.batches.reduce((sum, b) => sum + b.estimatedCo2Kg, 0);
    const co2SavedKg = Number(Math.max(1.8, baselineCo2 - actualCo2).toFixed(2));

    return {
      averageDeliveryTimeMin: avgTime,
      onTimeDeliveryRatePct: onTimeRate,
      fuelCostPerDeliveryInr: fuelPerDelivery,
      routeEfficiencyScore: avgEfficiency,
      vehicleUtilizationPct: vehicleUtilPct,
      deliveryCompletionRatePct: completionRate,
      co2SavedKg,
      activeDisruptionsCount: store.disruptions.filter((d) => d.active).length,
      totalDeliveriesCount: allStops.length,
      completedDeliveriesCount: completed.length,
    };
  },

  getAnalyticsSummary() {
    const store = getStore();
    const kpis = this.getDashboardKPIs();

    const batchComparison = store.batches.map((b) => ({
      name: b.name.replace("BLR ", ""),
      plannedKm: b.plannedDistanceKm,
      actualKm: b.actualDistanceKm ?? Number((b.plannedDistanceKm * 0.97).toFixed(2)),
      fuelCostInr: b.plannedFuelCostInr,
      co2Kg: b.estimatedCo2Kg,
      efficiencyScore: b.efficiencyScore,
    }));

    const vehicleBreakdown = store.vehicles.map((v) => {
      const assignedRoutes = store.batches
        .flatMap((b) => b.routes)
        .filter((r) => r.vehicleId === v.id);
      const totalKm = Number(
        assignedRoutes.reduce((s, r) => s + r.totalDistanceKm, 0).toFixed(2)
      );
      const totalFuelInr = Number(
        assignedRoutes.reduce((s, r) => s + r.estimatedFuelCostInr, 0).toFixed(2)
      );
      const totalCo2 = Number(
        assignedRoutes.reduce((s, r) => s + r.estimatedCo2Kg, 0).toFixed(2)
      );
      const stopsServed = assignedRoutes.reduce(
        (s, r) => s + r.stops.length,
        0
      );
      const utilization =
        assignedRoutes.length > 0
          ? Math.round(
              assignedRoutes.reduce((s, r) => s + r.capacityUtilizationPct, 0) /
                assignedRoutes.length
            )
          : 0;

      return {
        vehicleCode: v.code,
        vehicleName: v.name,
        fuelType: v.fuelType,
        totalKm,
        totalFuelInr,
        totalCo2,
        stopsServed,
        utilizationPct: utilization,
      };
    });

    const weeklyTrend = [
      { day: "Mon", onTimePct: 91, fuelPerStopInr: 49, baselineFuelInr: 68 },
      { day: "Tue", onTimePct: 93, fuelPerStopInr: 46, baselineFuelInr: 66 },
      { day: "Wed", onTimePct: 94, fuelPerStopInr: 44, baselineFuelInr: 67 },
      { day: "Thu", onTimePct: 95, fuelPerStopInr: 41, baselineFuelInr: 65 },
      { day: "Fri", onTimePct: 96, fuelPerStopInr: 39, baselineFuelInr: 69 },
      {
        day: "Today",
        onTimePct: kpis.onTimeDeliveryRatePct,
        fuelPerStopInr: Math.max(22, kpis.fuelCostPerDeliveryInr),
        baselineFuelInr: 68,
      },
    ];

    return {
      kpis,
      batchComparison,
      vehicleBreakdown,
      weeklyTrend,
    };
  },

  listAuditEvents(): AuditEventRecord[] {
    return [...getStore().auditEvents];
  },
};
