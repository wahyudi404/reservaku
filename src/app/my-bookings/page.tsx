import { getSettings } from "@/lib/settings";
import { PublicFooter, PublicShell } from "@/components/public-shell";
import { MyBookingsClient } from "./my-bookings-client";

export const dynamic = "force-dynamic";

export default async function MyBookingsPage() {
  const settings = await getSettings();
  return (
    <PublicShell settings={settings} active="my-bookings">
      <MyBookingsClient settings={settings} />
      <PublicFooter settings={settings} />
    </PublicShell>
  );
}
