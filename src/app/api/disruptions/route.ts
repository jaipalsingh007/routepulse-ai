import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import { DISRUPTION_PRESETS } from "@/lib/routing/bengaluru-graph";
import { disruptionRequestSchema } from "@/lib/validation/schemas";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    disruptions: repository.listDisruptions(),
    presets: DISRUPTION_PRESETS,
  });
}

export async function POST(request: Request) {
  const startedAt = performance.now();
  const user = await getSessionUser();
  if (!user || !hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER", "DRIVER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = disruptionRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid disruption input" },
        { status: 400 }
      );
    }

    const result = repository.upsertDisruption(parsed.data, user);
    metric("routes.reroute", 1, {
      outcome: "success",
      severity: parsed.data.severity,
    });
    return NextResponse.json(result);
  } catch {
    metric("routes.reroute", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Failed to update road disruption" },
      { status: 500 }
    );
  } finally {
    metric("routes.reroute_duration_ms", performance.now() - startedAt);
  }
}
