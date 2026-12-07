import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { metric } from "@vercel/functions";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";

function buildDeterministicBriefing(prompt: string): string {
  const kpis = repository.getDashboardKPIs();
  const batches = repository.listBatches();
  const disruptions = repository.listDisruptions().filter((d) => d.active);
  const vehicles = repository.listVehicles();
  const latestBatch = batches[0];
  const q = prompt.toLowerCase();

  if (q.includes("fuel") || q.includes("eco") || q.includes("cost") || q.includes("ev")) {
    const ev = vehicles.find((v) => v.fuelType === "ELECTRIC");
    const truck = vehicles.find((v) => v.type === "LIGHT_TRUCK");
    return [
      `Fuel & Carbon Optimization Briefing:`,
      `• Current fuel cost per delivery is ₹${kpis.fuelCostPerDeliveryInr} with ${kpis.co2SavedKg} kg CO₂ saved versus an unoptimized diesel baseline.`,
      ev
        ? `• ${ev.name} (${ev.code}) runs at ₹${(ev.costPerUnitInr / ev.mileageKmPerUnit).toFixed(2)}/km — roughly 80% cheaper per km than ${truck?.name ?? "diesel trucks"} (₹${truck ? (truck.costPerUnitInr / truck.mileageKmPerUnit).toFixed(2) : "9.67"}/km).`
        : "",
      `• Recommendation: Switch short-radius (<15 km) Indiranagar/MG Road parcels onto Cargo Bikes & Tata Ace EV under Eco & Lowest Fuel Pareto mode.`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (q.includes("traffic") || q.includes("disruption") || q.includes("delay") || q.includes("reroute")) {
    return [
      `Live Traffic & Reroute Briefing:`,
      disruptions.length > 0
        ? `• Active Disruptions (${disruptions.length}): ${disruptions
            .map((d) => `${d.label} [${d.severity}, ${d.multiplier}x]`)
            .join("; ")}.`
        : `• All Bengaluru arterial corridors are currently running near baseline flow.`,
      latestBatch
        ? `• Active Batch "${latestBatch.name}" is maintaining ${kpis.onTimeDeliveryRatePct}% on-time SLA across ${latestBatch.routes.length} routes.`
        : "",
      `• Recommendation: Use the Route Planner Disruption Simulator to test Outer Ring Rd / Silk Board detours via Agara–HSR or NICE Peripheral bypass before peak 18:00 congestion.`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  return [
    `RoutePulse AI Fleet Dispatch Summary:`,
    `• On-Time Rate: ${kpis.onTimeDeliveryRatePct}% | Avg Delivery Time: ${kpis.averageDeliveryTimeMin} min | Efficiency Score: ${kpis.routeEfficiencyScore}/100.`,
    `• Active Fleet Utilization: ${kpis.vehicleUtilizationPct}% (${kpis.completedDeliveriesCount}/${kpis.totalDeliveriesCount} stops completed).`,
    disruptions.length > 0
      ? `• Alert: ${disruptions[0].label} (${disruptions[0].severity}) is actively factored into A* shortest-path calculations.`
      : `• Zero road closures blocking current routes.`,
    `• Actionable Insight: Assign Electronic City / Hebbal heavy drops (>40 kg) to Mahindra Bolero Pik-Up / Eicher Pro, and keep urgent inner-city drops on Bikes or Tata Ace EV.`,
  ].join("\n");
}

export async function POST(request: Request) {
  const startedAt = performance.now();
  const user = await getSessionUser();
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER", "DRIVER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as { prompt?: string };
    const prompt = (body.prompt ?? "").trim();
    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.trim().length > 0) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const kpis = repository.getDashboardKPIs();
        const disruptions = repository.listDisruptions().filter((d) => d.active);
        const context = JSON.stringify({ kpis, disruptions });

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: `You are RoutePulse AI Dispatch Co-Pilot for Bengaluru last-mile logistics. Answer concisely in 3-4 bullet points using exact numbers from this live telemetry: ${context}\n\nDispatcher question: ${prompt}`,
        });

        const text = response.text?.trim();
        if (text) {
          metric("copilot.query", 1, { provider: "gemini" });
          return NextResponse.json({ reply: text, provider: "gemini" });
        }
      } catch {
        // Fall back smoothly to deterministic logistics analyzer
      }
    }

    const reply = buildDeterministicBriefing(prompt);
    metric("copilot.query", 1, { provider: "heuristic" });
    return NextResponse.json({ reply, provider: "routepulse-engine" });
  } finally {
    metric("copilot.duration_ms", performance.now() - startedAt);
  }
}
