import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import { BENGALURU_DEPOT } from "@/lib/routing/bengaluru-graph";
import { generateParetoPlans } from "@/lib/routing/vrp";
import { optimizeRequestSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const startedAt = performance.now();
  const user = await getSessionUser();
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = optimizeRequestSchema.safeParse(body);
    if (!parsed.success) {
      metric("routes.optimize", 1, { outcome: "validation_error" });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid optimization payload" },
        { status: 400 }
      );
    }

    const allVehicles = repository.listVehicles();
    const selectedVehicles = allVehicles.filter((v) =>
      parsed.data.vehicleIds.includes(v.id)
    );
    if (selectedVehicles.length === 0) {
      return NextResponse.json(
        { error: "Selected vehicles not found" },
        { status: 400 }
      );
    }

    const activeDisruptions = repository.listDisruptions().filter((d) => d.active);
    const pareto = generateParetoPlans({
      depot: BENGALURU_DEPOT,
      stops: parsed.data.stops,
      vehicles: selectedVehicles,
      disruptions: activeDisruptions,
      customWeights: parsed.data.customWeights,
    });

    metric("routes.optimize", 1, { outcome: "success" });
    return NextResponse.json({
      pareto,
      activeDisruptions,
      depot: BENGALURU_DEPOT,
    });
  } catch {
    metric("routes.optimize", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Route optimization failed" },
      { status: 500 }
    );
  } finally {
    metric("routes.optimize_duration_ms", performance.now() - startedAt);
  }
}
