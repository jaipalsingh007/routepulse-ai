import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Valid email address required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const stopInputSchema = z.object({
  id: z.string().optional(),
  trackingCode: z.string().optional(),
  customerName: z.string().min(2).max(100),
  customerPhone: z.string().min(6).max(30),
  address: z.string().min(3).max(200),
  area: z.string().min(2).max(80),
  lat: z.number().min(12.5).max(13.4),
  lng: z.number().min(77.2).max(78.0),
  priority: z.enum(["URGENT", "STANDARD"]),
  timeWindowStart: z.string().regex(/^\d{2}:\d{2}$/),
  timeWindowEnd: z.string().regex(/^\d{2}:\d{2}$/),
  weightKg: z.number().positive().max(2500),
});

export const optimizeRequestSchema = z.object({
  stops: z.array(stopInputSchema).min(1, "At least 1 delivery stop is required").max(60),
  vehicleIds: z.array(z.string()).min(1, "Select at least 1 vehicle"),
  customWeights: z
    .object({
      speedWeight: z.number().min(0).max(100),
      fuelWeight: z.number().min(0).max(100),
      priorityWeight: z.number().min(0).max(100),
    })
    .optional(),
});

export const dispatchRequestSchema = z.object({
  batchName: z.string().min(3).max(120),
  mode: z.enum(["FASTEST", "ECO_FUEL", "PRIORITY_SLA", "CUSTOM"]),
  stops: z.array(stopInputSchema).min(1),
  vehicleIds: z.array(z.string()).min(1),
  customWeights: z
    .object({
      speedWeight: z.number().min(0).max(100),
      fuelWeight: z.number().min(0).max(100),
      priorityWeight: z.number().min(0).max(100),
    })
    .optional(),
});

export const disruptionRequestSchema = z.object({
  segmentId: z.string().min(2),
  label: z.string().min(3).max(140),
  severity: z.enum(["MODERATE", "SEVERE", "CLOSED"]),
  multiplier: z.number().min(1).max(100),
  active: z.boolean().optional(),
});

export const driverStopUpdateSchema = z.object({
  stopId: z.string().min(2),
  status: z.enum(["PENDING", "ASSIGNED", "IN_TRANSIT", "COMPLETED", "FAILED"]),
  podNote: z.string().max(300).optional(),
  failureReason: z.string().max(300).optional(),
});

export const driverIncidentSchema = z.object({
  segmentId: z.string().min(2),
  label: z.string().min(3).max(140),
  severity: z.enum(["MODERATE", "SEVERE", "CLOSED"]),
});

export const vehicleUpdateSchema = z.object({
  id: z.string().min(2),
  mileageKmPerUnit: z.number().positive().max(150).optional(),
  capacityKg: z.number().positive().max(10000).optional(),
  costPerUnitInr: z.number().positive().max(500).optional(),
  status: z.enum(["AVAILABLE", "ON_ROUTE", "MAINTENANCE"]).optional(),
  driverId: z.string().nullable().optional(),
});

export const createVehicleSchema = z.object({
  code: z.string().min(4).max(30),
  name: z.string().min(2).max(80),
  type: z.enum(["BIKE", "EV_VAN", "PICKUP_VAN", "LIGHT_TRUCK"]),
  fuelType: z.enum(["PETROL", "DIESEL", "ELECTRIC", "CNG"]),
  mileageKmPerUnit: z.number().positive().max(150),
  capacityKg: z.number().positive().max(10000),
  costPerUnitInr: z.number().positive().max(500),
  co2KgPerUnit: z.number().min(0).max(10),
  driverId: z.string().nullable().optional(),
});

export const createUserSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(80),
  role: z.enum(["ADMIN", "FLEET_MANAGER", "DRIVER"]),
  phone: z.string().min(6).max(30),
});
