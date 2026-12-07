export type UserRole = "ADMIN" | "FLEET_MANAGER" | "DRIVER";

export type VehicleType = "BIKE" | "EV_VAN" | "PICKUP_VAN" | "LIGHT_TRUCK";

export type FuelType = "PETROL" | "DIESEL" | "ELECTRIC" | "CNG";

export type PriorityLevel = "URGENT" | "STANDARD";

export type DeliveryStatus =
  | "PENDING"
  | "ASSIGNED"
  | "IN_TRANSIT"
  | "COMPLETED"
  | "FAILED";

export type OptimizationMode =
  | "FASTEST"
  | "ECO_FUEL"
  | "PRIORITY_SLA"
  | "CUSTOM";

export type DisruptionSeverity = "MODERATE" | "SEVERE" | "CLOSED";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  avatarColor: string;
}

export interface UserRecord extends SessionUser {
  passwordHash: string;
  active: boolean;
  createdAt: string;
}

export interface VehicleRecord {
  id: string;
  code: string;
  name: string;
  type: VehicleType;
  fuelType: FuelType;
  mileageKmPerUnit: number;
  capacityKg: number;
  costPerUnitInr: number;
  co2KgPerUnit: number;
  status: "AVAILABLE" | "ON_ROUTE" | "MAINTENANCE";
  driverId: string | null;
  driverName?: string | null;
}

export interface DeliveryStopInput {
  id?: string;
  trackingCode?: string;
  customerName: string;
  customerPhone: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  priority: PriorityLevel;
  timeWindowStart: string;
  timeWindowEnd: string;
  weightKg: number;
}

export interface DeliveryStopRecord extends DeliveryStopInput {
  id: string;
  batchId: string;
  trackingCode: string;
  status: DeliveryStatus;
  sequenceOrder: number;
  etaMinutes: number;
  actualMinutes: number | null;
  podNote: string | null;
  failureReason: string | null;
  assignedRouteId: string | null;
  updatedAt: string;
}

export interface RoadDisruptionRecord {
  id: string;
  segmentId: string;
  label: string;
  severity: DisruptionSeverity;
  multiplier: number;
  active: boolean;
  reportedBy: string;
  createdAt: string;
}

export interface RouteSegmentDetail {
  segmentId: string;
  name: string;
  fromNodeId: string;
  toNodeId: string;
  distanceKm: number;
  durationMin: number;
  trafficFactor: number;
  disrupted: boolean;
  closed: boolean;
  coordinates: [number, number][];
}

export interface VehicleRoutePlan {
  id: string;
  vehicleId: string;
  vehicleCode: string;
  vehicleName: string;
  vehicleType: VehicleType;
  fuelType: FuelType;
  driverId: string | null;
  driverName: string | null;
  mode: OptimizationMode;
  stops: Array<{
    stopId: string;
    trackingCode: string;
    customerName: string;
    area: string;
    address: string;
    lat: number;
    lng: number;
    priority: PriorityLevel;
    weightKg: number;
    timeWindowStart: string;
    timeWindowEnd: string;
    sequenceOrder: number;
    etaMinutes: number;
    legDistanceKm: number;
    legDurationMin: number;
    status: DeliveryStatus;
  }>;
  totalLoadKg: number;
  capacityUtilizationPct: number;
  totalDistanceKm: number;
  totalDurationMin: number;
  estimatedFuelUnits: number;
  fuelUnitLabel: "L" | "kWh" | "kg";
  estimatedFuelCostInr: number;
  estimatedCo2Kg: number;
  trafficFactor: number;
  efficiencyScore: number;
  geometry: [number, number][];
  segmentDetails: RouteSegmentDetail[];
  avoidedClosures: string[];
}

export interface ParetoPlanSummary {
  mode: OptimizationMode;
  label: string;
  tagline: string;
  computeTimeMs: number;
  totalDistanceKm: number;
  totalDurationMin: number;
  totalFuelCostInr: number;
  totalCo2Kg: number;
  avgTrafficFactor: number;
  urgentSlaScore: number;
  efficiencyScore: number;
  unassignedStops: string[];
  vehicleRoutes: VehicleRoutePlan[];
}

export interface DeliveryBatchRecord {
  id: string;
  name: string;
  depotName: string;
  depotLat: number;
  depotLng: number;
  status: "PLANNED" | "DISPATCHED" | "IN_PROGRESS" | "COMPLETED";
  optimizationMode: OptimizationMode;
  plannedDistanceKm: number;
  actualDistanceKm: number | null;
  plannedFuelCostInr: number;
  estimatedCo2Kg: number;
  efficiencyScore: number;
  createdAt: string;
  routes: VehicleRoutePlan[];
  stops: DeliveryStopRecord[];
}

export interface AuditEventRecord {
  id: string;
  actorId: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface DashboardKPIs {
  averageDeliveryTimeMin: number;
  onTimeDeliveryRatePct: number;
  fuelCostPerDeliveryInr: number;
  routeEfficiencyScore: number;
  vehicleUtilizationPct: number;
  deliveryCompletionRatePct: number;
  co2SavedKg: number;
  activeDisruptionsCount: number;
  totalDeliveriesCount: number;
  completedDeliveriesCount: number;
}
