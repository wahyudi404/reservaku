import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { PublicFooter, PublicShell } from "@/components/public-shell";
import { ServicesClient } from "./services-client";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const [settings, services] = await Promise.all([
    getSettings(),
    prisma.service.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
  ]);
  return (
    <PublicShell settings={settings} active="services">
      <ServicesClient services={services} businessName={settings.businessName} />
      <PublicFooter settings={settings} />
    </PublicShell>
  );
}
