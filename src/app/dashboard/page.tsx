import { redirect } from "next/navigation";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    redirect("/driver");
  }

  return (
    <AppShell user={user}>
      <DashboardClient
        initialKpis={repository.getDashboardKPIs()}
        initialBatches={repository.listBatches()}
        initialVehicles={repository.listVehicles()}
        initialDisruptions={repository.listDisruptions()}
        initialAuditEvents={repository.listAuditEvents().slice(0, 10)}
      />
    </AppShell>
  );
}
