import { redirect } from "next/navigation";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import { BENGALURU_DEPOT } from "@/lib/routing/bengaluru-graph";
import { INITIAL_STOP_INPUTS } from "@/lib/data/bengaluru-seed";
import { generateParetoPlans } from "@/lib/routing/vrp";
import { AppShell } from "@/components/layout/AppShell";
import { PlannerClient } from "@/components/planner/PlannerClient";

export default async function PlannerPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    redirect("/driver");
  }

  const vehicles = repository.listVehicles();
  const disruptions = repository.listDisruptions();
  const pareto = generateParetoPlans({
    depot: BENGALURU_DEPOT,
    stops: INITIAL_STOP_INPUTS,
    vehicles: vehicles.slice(0, 3),
    disruptions: disruptions.filter((d) => d.active),
  });

  return (
    <AppShell user={user}>
      <PlannerClient
        initialVehicles={vehicles}
        initialStops={INITIAL_STOP_INPUTS}
        initialDisruptions={disruptions}
        initialPareto={{
          fastest: pareto.fastest,
          eco: pareto.eco,
          priority: pareto.priority,
        }}
      />
    </AppShell>
  );
}
