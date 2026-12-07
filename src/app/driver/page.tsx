import { redirect } from "next/navigation";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import { AppShell } from "@/components/layout/AppShell";
import { DriverClient } from "@/components/driver/DriverClient";

export default async function DriverPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER", "DRIVER"])) {
    redirect("/login");
  }

  const targetDriverId =
    user.role === "DRIVER" ? user.id : "usr-driver-1";
  const workspace = repository.getDriverWorkspace(targetDriverId);
  const drivers =
    user.role === "DRIVER"
      ? []
      : repository.listUsers().filter((u) => u.role === "DRIVER");

  return (
    <AppShell user={user}>
      <DriverClient
        user={user}
        initialDriverId={targetDriverId}
        drivers={drivers}
        initialVehicle={workspace.vehicle}
        initialActiveRoutes={workspace.activeRoutes}
        initialDisruptions={workspace.disruptions}
      />
    </AppShell>
  );
}
