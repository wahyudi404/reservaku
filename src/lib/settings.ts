import { prisma } from "./db";
import { hashPassword } from "./auth";

/**
 * Clean-install defaults: one admin account, the default business profile,
 * and opening hours. No services, staff, or bookings are seeded.
 * Runs lazily so a fresh database works on first open; `npm run db:seed`
 * does the same thing explicitly.
 */
export async function ensureDefaults() {
  const [settings, adminCount, hourCount] = await Promise.all([
    prisma.businessSettings.findUnique({ where: { id: 1 } }),
    prisma.adminUser.count(),
    prisma.openingHour.count(),
  ]);

  if (!settings) {
    await prisma.businessSettings.create({ data: { id: 1 } });
  }
  if (adminCount === 0) {
    await prisma.adminUser.create({
      data: { username: "admin", passwordHash: await hashPassword("admin") },
    });
  }
  if (hourCount === 0) {
    await prisma.openingHour.createMany({
      data: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
        dayOfWeek,
        openMin: 9 * 60,
        closeMin: 20 * 60,
        closed: dayOfWeek === 0,
      })),
    });
  }
}

export async function getSettings() {
  await ensureDefaults();
  const settings = await prisma.businessSettings.findUniqueOrThrow({
    where: { id: 1 },
  });
  return settings;
}

export async function getOpeningHours() {
  await ensureDefaults();
  const hours = await prisma.openingHour.findMany({
    orderBy: { dayOfWeek: "asc" },
  });
  return hours;
}
