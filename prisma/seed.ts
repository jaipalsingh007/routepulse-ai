import { PrismaClient } from "@prisma/client";
import {
  createSeedDisruptions,
  createSeedUsers,
  createSeedVehicles,
} from "../src/lib/data/bengaluru-seed";

const prisma = new PrismaClient();

async function main() {
  const users = createSeedUsers();
  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        role: user.role,
        phone: user.phone,
        active: user.active,
      },
      create: {
        id: user.id,
        name: user.name,
        email: user.email,
        passwordHash: user.passwordHash,
        role: user.role,
        phone: user.phone,
        avatarColor: user.avatarColor,
        active: user.active,
      },
    });
  }

  const vehicles = createSeedVehicles();
  for (const v of vehicles) {
    await prisma.vehicle.upsert({
      where: { code: v.code },
      update: {
        name: v.name,
        mileageKmPerUnit: v.mileageKmPerUnit,
        capacityKg: v.capacityKg,
        costPerUnitInr: v.costPerUnitInr,
        driverId: v.driverId,
      },
      create: {
        id: v.id,
        code: v.code,
        name: v.name,
        type: v.type,
        fuelType: v.fuelType,
        mileageKmPerUnit: v.mileageKmPerUnit,
        capacityKg: v.capacityKg,
        costPerUnitInr: v.costPerUnitInr,
        co2KgPerUnit: v.co2KgPerUnit,
        status: v.status,
        driverId: v.driverId,
      },
    });
  }

  const disruptions = createSeedDisruptions();
  for (const d of disruptions) {
    await prisma.roadDisruption.upsert({
      where: { id: d.id },
      update: { active: d.active, multiplier: d.multiplier },
      create: {
        id: d.id,
        segmentId: d.segmentId,
        label: d.label,
        severity: d.severity,
        multiplier: d.multiplier,
        active: d.active,
        reportedBy: d.reportedBy,
      },
    });
  }

  console.log("Seeded RoutePulse AI PostgreSQL database successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
