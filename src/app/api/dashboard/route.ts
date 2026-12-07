import { NextResponse } from "next/server";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";

export async function GET() {
  const user = await getSessionUser();
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({
    kpis: repository.getDashboardKPIs(),
    batches: repository.listBatches(),
    vehicles: repository.listVehicles(),
    disruptions: repository.listDisruptions(),
    auditEvents: repository.listAuditEvents().slice(0, 12),
  });
}
