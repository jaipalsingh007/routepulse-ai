import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import { dispatchRequestSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = dispatchRequestSchema.safeParse(body);
    if (!parsed.success) {
      metric("routes.dispatch", 1, { outcome: "validation_error" });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid dispatch payload" },
        { status: 400 }
      );
    }

    const batch = repository.dispatchNewBatch(parsed.data, user);
    metric("routes.dispatch", 1, { outcome: "success", mode: parsed.data.mode });
    return NextResponse.json({ batch }, { status: 201 });
  } catch (err) {
    metric("routes.dispatch", 1, { outcome: "error" });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Dispatch failed" },
      { status: 400 }
    );
  }
}
