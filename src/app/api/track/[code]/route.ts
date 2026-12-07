import { NextResponse } from "next/server";
import { repository } from "@/lib/data/repository";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const tracking = repository.getTrackingByCode(code);
  if (!tracking) {
    return NextResponse.json(
      { error: `No active shipment found for tracking code "${code}"` },
      { status: 404 }
    );
  }
  return NextResponse.json({ tracking });
}
