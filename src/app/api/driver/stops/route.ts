import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import {
  driverIncidentSchema,
  driverStopUpdateSchema,
} from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER", "DRIVER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const requestedDriverId = searchParams.get("driverId");
  const targetDriverId =
    user.role === "DRIVER"
      ? user.id
      : requestedDriverId || "usr-driver-1";

  const workspace = repository.getDriverWorkspace(targetDriverId);
  const drivers =
    user.role === "DRIVER"
      ? []
      : repository.listUsers().filter((u) => u.role === "DRIVER");

  return NextResponse.json({
    ...workspace,
    selectedDriverId: targetDriverId,
    drivers,
  });
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER", "DRIVER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = driverStopUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid stop status update" },
        { status: 400 }
      );
    }

    const updated = repository.updateStopStatus(
      parsed.data.stopId,
      user,
      parsed.data.status,
      parsed.data.podNote,
      parsed.data.failureReason
    );
    metric("driver.stop_update", 1, { outcome: parsed.data.status });
    return NextResponse.json({ stop: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update stop" },
      { status: 400 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER", "DRIVER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = driverIncidentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid incident report" },
        { status: 400 }
      );
    }

    const multiplier =
      parsed.data.severity === "CLOSED"
        ? 99
        : parsed.data.severity === "SEVERE"
        ? 2.3
        : 1.5;

    const result = repository.upsertDisruption(
      {
        segmentId: parsed.data.segmentId,
        label: parsed.data.label,
        severity: parsed.data.severity,
        multiplier,
        active: true,
      },
      user
    );
    metric("driver.incident_report", 1, { severity: parsed.data.severity });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to report traffic incident" },
      { status: 500 }
    );
  }
}
