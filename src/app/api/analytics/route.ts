import { NextResponse } from "next/server";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";

export async function GET() {
  const user = await getSessionUser();
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(repository.getAnalyticsSummary());
}
