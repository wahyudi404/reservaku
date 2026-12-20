import { prisma } from "@/lib/db";
import { getOpeningHours, getSettings } from "@/lib/settings";
import { errorResponse, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [settings, hours, services, staff] = await Promise.all([
      getSettings(),
      getOpeningHours(),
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
    return json({ settings, hours, services, staff });
  } catch (error) {
    return errorResponse(error);
  }
}
