import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { PublicFooter, PublicShell } from "@/components/public-shell";
import { BookClient } from "./book-client";

export const dynamic = "force-dynamic";

export default async function BookPage() {
  const [settings, services, staff] = await Promise.all([
    getSettings(),
    prisma.service.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
    prisma.staff.findMany({
      where: { active: true },
      orderBy: { id: "asc" },
      select: { id: true, name: true, role: true, active: true },
    }),
  ]);
  return (
    <PublicShell settings={settings} active="booking">
      <Suspense>
        <BookClient settings={settings} services={services} staff={staff} />
      </Suspense>
      <PublicFooter settings={settings} />
    </PublicShell>
  );
}
