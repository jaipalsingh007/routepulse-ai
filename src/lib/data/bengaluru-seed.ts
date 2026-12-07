import bcrypt from "bcryptjs";
import type {
  AuditEventRecord,
  DeliveryBatchRecord,
  DeliveryStopInput,
  DeliveryStopRecord,
  RoadDisruptionRecord,
  UserRecord,
  VehicleRecord,
} from "@/lib/types";
import { BENGALURU_DEPOT } from "@/lib/routing/bengaluru-graph";
import { solveSingleModeVRP } from "@/lib/routing/vrp";

// Pre-computed demo password hash for "RoutePulse@2026"
const DEMO_HASH = bcrypt.hashSync("RoutePulse@2026", 8);

export function createSeedUsers(): UserRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: "usr-admin-1",
      name: "Aarav Mehta",
      email: "admin@routepulse.in",
      passwordHash: DEMO_HASH,
      role: "ADMIN",
      phone: "+91-98450-10001",
      avatarColor: "#6366f1",
      active: true,
      createdAt: now,
    },
    {
      id: "usr-manager-1",
      name: "Neha Sharma",
      email: "dispatcher@routepulse.in",
      passwordHash: DEMO_HASH,
      role: "FLEET_MANAGER",
      phone: "+91-98450-10002",
      avatarColor: "#10b981",
      active: true,
      createdAt: now,
    },
    {
      id: "usr-driver-1",
      name: "Karthik Gowda",
      email: "driver.karthik@routepulse.in",
      passwordHash: DEMO_HASH,
      role: "DRIVER",
      phone: "+91-98801-31001",
      avatarColor: "#06b6d4",
      active: true,
      createdAt: now,
    },
    {
      id: "usr-driver-2",
      name: "Imran Pasha",
      email: "driver.imran@routepulse.in",
      passwordHash: DEMO_HASH,
      role: "DRIVER",
      phone: "+91-98801-31002",
      avatarColor: "#f59e0b",
      active: true,
      createdAt: now,
    },
    {
      id: "usr-driver-3",
      name: "Suresh Nair",
      email: "driver.suresh@routepulse.in",
      passwordHash: DEMO_HASH,
      role: "DRIVER",
      phone: "+91-98801-31003",
      avatarColor: "#ec4899",
      active: true,
      createdAt: now,
    },
  ];
}

export function createSeedVehicles(): VehicleRecord[] {
  return [
    {
      id: "veh-bike-1",
      code: "KA-01-RP-104",
      name: "TVS Cargo Express Bike",
      type: "BIKE",
      fuelType: "PETROL",
      mileageKmPerUnit: 45,
      capacityKg: 35,
      costPerUnitInr: 102.86,
      co2KgPerUnit: 2.31,
      status: "ON_ROUTE",
      driverId: "usr-driver-1",
      driverName: "Karthik Gowda",
    },
    {
      id: "veh-ev-1",
      code: "KA-01-RP-208",
      name: "Tata Ace EV",
      type: "EV_VAN",
      fuelType: "ELECTRIC",
      mileageKmPerUnit: 5.2,
      capacityKg: 600,
      costPerUnitInr: 8.5,
      co2KgPerUnit: 0.41, // grid intensity kg/kWh
      status: "ON_ROUTE",
      driverId: "usr-driver-2",
      driverName: "Imran Pasha",
    },
    {
      id: "veh-pickup-1",
      code: "KA-03-RP-312",
      name: "Mahindra Bolero Pik-Up",
      type: "PICKUP_VAN",
      fuelType: "DIESEL",
      mileageKmPerUnit: 13.5,
      capacityKg: 1250,
      costPerUnitInr: 88.94,
      co2KgPerUnit: 2.68,
      status: "ON_ROUTE",
      driverId: "usr-driver-3",
      driverName: "Suresh Nair",
    },
    {
      id: "veh-truck-1",
      code: "KA-05-RP-419",
      name: "Eicher Pro 2049",
      type: "LIGHT_TRUCK",
      fuelType: "DIESEL",
      mileageKmPerUnit: 9.2,
      capacityKg: 2400,
      costPerUnitInr: 88.94,
      co2KgPerUnit: 2.68,
      status: "AVAILABLE",
      driverId: null,
      driverName: null,
    },
  ];
}

export const INITIAL_STOP_INPUTS: DeliveryStopInput[] = [
  {
    id: "stp-1001",
    trackingCode: "RP-1001",
    customerName: "Ananya Rao",
    customerPhone: "+91-98451-22011",
    address: "12th Main, HAL 2nd Stage",
    area: "Indiranagar",
    lat: 12.9718,
    lng: 77.6412,
    priority: "URGENT",
    timeWindowStart: "09:00",
    timeWindowEnd: "10:30",
    weightKg: 8.5,
  },
  {
    id: "stp-1002",
    trackingCode: "RP-1002",
    customerName: "Kiran Deshmukh",
    customerPhone: "+91-98802-44190",
    address: "ITPL Main Road, Brookefield",
    area: "Whitefield",
    lat: 12.9762,
    lng: 77.7215,
    priority: "URGENT",
    timeWindowStart: "09:30",
    timeWindowEnd: "11:30",
    weightKg: 24.0,
  },
  {
    id: "stp-1003",
    trackingCode: "RP-1003",
    customerName: "Meera Krishnan",
    customerPhone: "+91-99001-78312",
    address: "27th Main, Sector 1",
    area: "HSR Layout",
    lat: 12.9126,
    lng: 77.6441,
    priority: "STANDARD",
    timeWindowStart: "10:00",
    timeWindowEnd: "13:00",
    weightKg: 14.2,
  },
  {
    id: "stp-1004",
    trackingCode: "RP-1004",
    customerName: "Vikram Shetty",
    customerPhone: "+91-97410-55821",
    address: "Infosys Gate 2, Hosur Rd",
    area: "Electronic City",
    lat: 12.8495,
    lng: 77.6634,
    priority: "URGENT",
    timeWindowStart: "10:00",
    timeWindowEnd: "12:00",
    weightKg: 45.0,
  },
  {
    id: "stp-1005",
    trackingCode: "RP-1005",
    customerName: "Priya Nair",
    customerPhone: "+91-98450-91024",
    address: "9th Main, 4th Block",
    area: "Jayanagar",
    lat: 12.9279,
    lng: 77.5832,
    priority: "STANDARD",
    timeWindowStart: "11:00",
    timeWindowEnd: "14:00",
    weightKg: 6.8,
  },
  {
    id: "stp-1006",
    trackingCode: "RP-1006",
    customerName: "Rohan Kulkarni",
    customerPhone: "+91-96112-33908",
    address: "Ecospace Business Park",
    area: "Bellandur",
    lat: 12.9261,
    lng: 77.6798,
    priority: "STANDARD",
    timeWindowStart: "10:30",
    timeWindowEnd: "13:30",
    weightKg: 18.5,
  },
  {
    id: "stp-1007",
    trackingCode: "RP-1007",
    customerName: "Sneha Iyer",
    customerPhone: "+91-98867-10294",
    address: "Church Street, Shanthala Nagar",
    area: "MG Road",
    lat: 12.9752,
    lng: 77.6048,
    priority: "URGENT",
    timeWindowStart: "09:15",
    timeWindowEnd: "11:00",
    weightKg: 4.2,
  },
  {
    id: "stp-1008",
    trackingCode: "RP-1008",
    customerName: "Arjun Gowda",
    customerPhone: "+91-99805-67213",
    address: "Manyata Tech Park Ring Rd",
    area: "Hebbal",
    lat: 13.0451,
    lng: 77.6203,
    priority: "STANDARD",
    timeWindowStart: "11:30",
    timeWindowEnd: "15:00",
    weightKg: 32.0,
  },
];

export function createSeedDisruptions(): RoadDisruptionRecord[] {
  return [
    {
      id: "dis-silkboard-1",
      segmentId: "seg-btm-silk",
      label: "Silk Board Flyover Gridlock",
      severity: "SEVERE",
      multiplier: 2.5,
      active: true,
      reportedBy: "Live Traffic Sensor #BLR-14",
      createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    },
  ];
}

export function createSeedBatch(
  vehicles: VehicleRecord[],
  disruptions: RoadDisruptionRecord[]
): DeliveryBatchRecord {
  const plan = solveSingleModeVRP(
    {
      depot: BENGALURU_DEPOT,
      stops: INITIAL_STOP_INPUTS,
      vehicles: vehicles.slice(0, 3),
      disruptions,
    },
    "ECO_FUEL"
  );

  const stops: DeliveryStopRecord[] = [];
  const now = new Date().toISOString();

  for (const route of plan.vehicleRoutes) {
    for (let i = 0; i < route.stops.length; i++) {
      const s = route.stops[i];
      const completed = i === 0;
      const inTransit = i === 1;
      const status = completed ? "COMPLETED" : inTransit ? "IN_TRANSIT" : "ASSIGNED";
      s.status = status;

      stops.push({
        id: s.stopId,
        batchId: "batch-blr-morning-01",
        trackingCode: s.trackingCode,
        customerName: s.customerName,
        customerPhone:
          INITIAL_STOP_INPUTS.find((x) => x.id === s.stopId)?.customerPhone ??
          "+91-98450-00000",
        address: s.address,
        area: s.area,
        lat: s.lat,
        lng: s.lng,
        priority: s.priority,
        timeWindowStart: s.timeWindowStart,
        timeWindowEnd: s.timeWindowEnd,
        weightKg: s.weightKg,
        status,
        sequenceOrder: s.sequenceOrder,
        etaMinutes: s.etaMinutes,
        actualMinutes: completed ? Math.max(8, s.etaMinutes - 2) : null,
        podNote: completed ? "Handed to front desk security; OTP verified." : null,
        failureReason: null,
        assignedRouteId: route.id,
        updatedAt: now,
      });
    }
  }

  return {
    id: "batch-blr-morning-01",
    name: "BLR Morning Express Wave #01",
    depotName: BENGALURU_DEPOT.name,
    depotLat: BENGALURU_DEPOT.lat,
    depotLng: BENGALURU_DEPOT.lng,
    status: "IN_PROGRESS",
    optimizationMode: "ECO_FUEL",
    plannedDistanceKm: plan.totalDistanceKm,
    actualDistanceKm: Number((plan.totalDistanceKm * 0.96).toFixed(2)),
    plannedFuelCostInr: plan.totalFuelCostInr,
    estimatedCo2Kg: plan.totalCo2Kg,
    efficiencyScore: plan.efficiencyScore,
    createdAt: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
    routes: plan.vehicleRoutes,
    stops,
  };
}

export function createSeedAuditEvents(): AuditEventRecord[] {
  return [
    {
      id: "aud-1",
      actorId: "usr-manager-1",
      actorName: "Neha Sharma",
      actorRole: "FLEET_MANAGER",
      action: "BATCH_DISPATCHED",
      summary:
        "Dispatched BLR Morning Express Wave #01 (8 stops across 3 vehicles) using Eco & Lowest Fuel Pareto mode.",
      metadata: { batchId: "batch-blr-morning-01", mode: "ECO_FUEL" },
      createdAt: new Date(Date.now() - 52 * 60 * 1000).toISOString(),
    },
    {
      id: "aud-2",
      actorId: null,
      actorName: "Traffic Telemetry",
      actorRole: "SYSTEM",
      action: "DISRUPTION_DETECTED",
      summary:
        "Silk Board Flyover Gridlock detected (2.5x congestion); A* engine adjusted Bellandur/HSR legs.",
      metadata: { segmentId: "seg-btm-silk", severity: "SEVERE" },
      createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    },
    {
      id: "aud-3",
      actorId: "usr-driver-2",
      actorName: "Imran Pasha",
      actorRole: "DRIVER",
      action: "DELIVERY_COMPLETED",
      summary: "Delivered RP-1001 (Ananya Rao, Indiranagar) 2 min ahead of ETA.",
      metadata: { trackingCode: "RP-1001" },
      createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    },
  ];
}
