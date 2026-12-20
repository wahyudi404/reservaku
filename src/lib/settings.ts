import { prisma } from "./db";
import { hashPassword } from "./auth";

/**
 * Clean-install defaults: one admin account, the default business profile,
 * and opening hours. No services, staff, or bookings are seeded.
 * Runs lazily so a fresh database works on first open; `npm run db:seed`
 * does the same thing explicitly.
 */
// Concurrent first requests (e.g. getSettings + getOpeningHours in parallel
// on a fresh database) share one in-flight run instead of racing to create
// the same default rows. The writes below are also idempotent, so parallel
// runs in separate processes cannot fail on unique constraints either.
let ensureInFlight: Promise<void> | null = null;

export function ensureDefaults(): Promise<void> {
  ensureInFlight ??= createDefaults().finally(() => {
    ensureInFlight = null;
  });
  return ensureInFlight;
}

async function createDefaults() {
  const [adminCount, hourCount] = await Promise.all([
    prisma.adminUser.count(),
    prisma.openingHour.count(),
  ]);

  await prisma.businessSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  if (adminCount === 0) {
    await prisma.adminUser.upsert({
      where: { username: "admin" },
      update: {},
      create: { username: "admin", passwordHash: await hashPassword("admin") },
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
      skipDuplicates: true,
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
