import { getCurrentUser } from "@/lib/auth";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const currentUser = await getCurrentUser();
  return (
    <DashboardClient
      key={currentUser?.id ?? "none"}
      currentUserId={currentUser?.id ?? null}
    />
  );
}
