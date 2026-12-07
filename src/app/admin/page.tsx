import { redirect } from "next/navigation";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import { AppShell } from "@/components/layout/AppShell";
import { AdminClient } from "@/components/admin/AdminClient";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    redirect("/driver");
  }

  return (
    <AppShell user={user}>
      <AdminClient
        currentUser={user}
        initialUsers={repository.listUsers()}
        initialBatches={repository.listBatches()}
        initialAuditEvents={repository.listAuditEvents()}
        databaseConfigured={repository.isDatabaseConfigured()}
      />
    </AppShell>
  );
}
