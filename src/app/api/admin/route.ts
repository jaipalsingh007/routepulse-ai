import { NextResponse } from "next/server";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import { createUserSchema } from "@/lib/validation/schemas";

export async function GET() {
  const user = await getSessionUser();
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({
    users: repository.listUsers(),
    batches: repository.listBatches(),
    disruptions: repository.listDisruptions(),
    auditEvents: repository.listAuditEvents(),
    databaseConfigured: repository.isDatabaseConfigured(),
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasRequiredRole(user, ["ADMIN"])) {
    return NextResponse.json(
      { error: "Only Admins can create user accounts" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid user payload" },
        { status: 400 }
      );
    }

    const created = repository.createUser(parsed.data, user);
    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create user" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !hasRequiredRole(user, ["ADMIN"])) {
    return NextResponse.json(
      { error: "Only Admins can modify account status" },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as { userId?: string };
    if (!body.userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }
    const result = repository.toggleUserActive(body.userId, user);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 400 }
    );
  }
}
