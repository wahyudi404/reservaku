import { Suspense } from "react";
import { currentAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AdminClient } from "./admin-client";
import { LoginClient } from "./login-client";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [admin, settings] = await Promise.all([currentAdmin(), getSettings()]);
  if (!admin) return <LoginClient settings={settings} />;
  return (
    <Suspense>
      <AdminClient settings={settings} username={admin.username} />
    </Suspense>
  );
}
