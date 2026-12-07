import { redirect } from "next/navigation";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import { AppShell } from "@/components/layout/AppShell";
import { FleetClient } from "@/components/fleet/FleetClient";

export default async function FleetPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    redirect("/driver");
  }

  const drivers = repository
    .listUsers()
    .filter((u) => u.role === "DRIVER" && u.active);

  return (
    <AppShell user={user}>
      <FleetClient
        initialVehicles={repository.listVehicles()}
        drivers={drivers}
      />
    </AppShell>
  );
}
