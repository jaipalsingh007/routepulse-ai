import { redirect } from "next/navigation";
import { getSessionUser, hasRequiredRole } from "@/lib/auth/session";
import { repository } from "@/lib/data/repository";
import { AppShell } from "@/components/layout/AppShell";
import { AnalyticsClient } from "@/components/analytics/AnalyticsClient";

export default async function AnalyticsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasRequiredRole(user, ["ADMIN", "FLEET_MANAGER"])) {
    redirect("/driver");
  }

  return (
    <AppShell user={user}>
      <AnalyticsClient data={repository.getAnalyticsSummary()} />
    </AppShell>
  );
}
