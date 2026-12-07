import { NextResponse } from "next/server";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import {
  createVehicleSchema,
  vehicleUpdateSchema,
} from "@/lib/validation/schemas";

export async function GET() {
  const user = await getSessionUser();
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const drivers = repository
    .listUsers()
    .filter((u) => u.role === "DRIVER" && u.active);

  return NextResponse.json({
    vehicles: repository.listVehicles(),
    drivers,
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createVehicleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid vehicle payload" },
        { status: 400 }
      );
    }
    const vehicle = repository.createVehicle(
      {
        ...parsed.data,
        driverId: parsed.data.driverId ?? null,
      },
      user
    );
    return NextResponse.json({ vehicle }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create vehicle" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = vehicleUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
        { status: 400 }
      );
    }
    const vehicle = repository.updateVehicle(parsed.data, user);
    return NextResponse.json({ vehicle });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update vehicle" },
      { status: 400 }
    );
  }
}
