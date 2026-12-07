import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { repository } from "@/lib/data/repository";

export default async function PublicTrackingPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const tracking = repository.getTrackingByCode(code);

  const steps = ["ASSIGNED", "IN_TRANSIT", "COMPLETED"] as const;
  const currentStepIdx = tracking
    ? tracking.status === "COMPLETED"
      ? 2
      : tracking.status === "IN_TRANSIT"
      ? 1
      : 0
    : -1;

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-emerald-400" />
            <span className="font-semibold text-base">
              RoutePulse <span className="text-emerald-400">Live Tracker</span>
            </span>
          </div>
          <Link
            href="/login"
            className="text-xs text-slate-300 hover:text-white flex items-center gap-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Operations Login
          </Link>
        </div>

        {/* Sample quick links */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400">Try live shipments:</span>
          {["RP-1001", "RP-1002", "RP-1003", "RP-1004"].map((sample) => (
            <Link
              key={sample}
              href={`/track/${sample}`}
              className={`px-2.5 py-1 rounded-lg border font-mono ${
                code.toUpperCase() === sample
                  ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                  : "bg-slate-900 border-slate-700 text-slate-300"
              }`}
            >
              {sample}
            </Link>
          ))}
        </div>

        {!tracking ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-8 text-center space-y-2">
            <h1 className="text-lg font-semibold text-white">
              Tracking ID &ldquo;{code}&rdquo; Not Found
            </h1>
            <p className="text-xs text-slate-400">
              Try one of the active Bengaluru shipment IDs above (e.g. RP-1001).
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-6 space-y-6 shadow-xl">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-cyan-400">
                  {tracking.trackingCode} · {tracking.priority}
                </div>
                <h1 className="text-xl font-bold text-white mt-1">
                  Delivering to {tracking.customerName}
                </h1>
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                  {tracking.address}, {tracking.area}, Bengaluru
                </p>
              </div>

              <span
                className={`px-3 py-1 rounded-xl text-xs font-semibold ${
                  tracking.status === "COMPLETED"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : tracking.status === "FAILED"
                    ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                    : "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40"
                }`}
              >
                {tracking.status}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="grid grid-cols-3 gap-2">
              {steps.map((step, i) => {
                const done = i <= currentStepIdx;
                return (
                  <div
                    key={step}
                    className={`rounded-xl border p-3 text-xs ${
                      done
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                        : "border-slate-800 bg-slate-900/60 text-slate-500"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {step.replace("_", " ")}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-1">
                <div className="text-slate-400 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-cyan-400" />
                  Estimated Arrival &amp; Window
                </div>
                <div className="text-sm font-semibold text-white">
                  {tracking.status === "COMPLETED"
                    ? `Delivered in ${tracking.actualMinutes ?? tracking.etaMinutes} min`
                    : `~${tracking.etaMinutes} min`}
                </div>
                <div className="text-slate-400">
                  Slot: {tracking.timeWindow}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-1">
                <div className="text-slate-400 flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-emerald-400" />
                  Assigned Vehicle &amp; Courier
                </div>
                <div className="text-sm font-semibold text-white">
                  {tracking.driverName}
                </div>
                <div className="text-slate-400">
                  {tracking.vehicleName} ({tracking.vehicleCode})
                </div>
              </div>
            </div>

            {tracking.avoidedClosures.length > 0 ||
            tracking.activeTrafficAlerts.length > 0 ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" />
                  Dynamic Traffic Protection Active
                </div>
                <div>
                  RoutePulse A* is actively routing around{" "}
                  {(tracking.avoidedClosures.length > 0
                    ? tracking.avoidedClosures
                    : tracking.activeTrafficAlerts
                  ).join(", ")}{" "}
                  to protect your delivery ETA.
                </div>
              </div>
            ) : null}

            {tracking.podNote ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                <span className="font-semibold">Proof of Delivery:</span>{" "}
                {tracking.podNote}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
