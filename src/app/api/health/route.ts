import { NextResponse } from "next/server";
import { repository } from "@/lib/data/repository";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "RoutePulse AI",
    databaseConfigured: repository.isDatabaseConfigured(),
    mode: repository.isDatabaseConfigured() ? "postgresql" : "demo-in-memory",
    timestamp: new Date().toISOString(),
  });
}
