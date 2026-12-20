import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import {
  cancelMyBooking,
  createBooking,
  findMyBooking,
  rescheduleBooking,
} from "@/lib/booking";
import { ensureDefaults, getSettings } from "@/lib/settings";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { addDaysKey, todayKey } from "@/lib/format";

// Integration tests need a real PostgreSQL database (the double-booking
// exclusion constraint lives there). CI provides one; locally run with
// RUN_DB_TESTS=1 and DATABASE_URL pointing at a throwaway database.
const runDbTests = process.env.RUN_DB_TESTS === "1";

describe.skipIf(!runDbTests)("booking integration", () => {
  const date = addDaysKey(todayKey(), 2);
  let serviceId: number;
  let staffId: number;

  beforeAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.staffDayOff.deleteMany();
    await prisma.staffHour.deleteMany();
    await prisma.staff.deleteMany();
    await prisma.service.deleteMany();
    await ensureDefaults();
    // Open every day so the test date always has slots.
    await prisma.openingHour.updateMany({
      data: { closed: false, openMin: 8 * 60, closeMin: 21 * 60 },
    });
    await prisma.businessSettings.update({
      where: { id: 1 },
      data: { minLeadMin: 0, bufferMin: 10, slotIntervalMin: 30 },
    });
    const service = await prisma.service.create({
      data: { name: "Haircut", price: 50000, durationMin: 45 },
    });
    const member = await prisma.staff.create({
      data: { name: "Rizky", role: "Barber" },
    });
    serviceId = service.id;
    staffId = member.id;
    await prisma.staffHour.createMany({
      data: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
        staffId,
        dayOfWeek,
        startMin: 8 * 60,
        endMin: 21 * 60,
        off: false,
      })),
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("seeds a clean install: admin + default settings only", async () => {
    const settings = await getSettings();
    expect(settings.businessName).toBeTruthy();
    const admin = await prisma.adminUser.findUnique({
      where: { username: "admin" },
    });
    expect(admin).not.toBeNull();
    expect(await verifyPassword("admin", admin!.passwordHash)).toBe(true);
    expect(await verifyPassword("wrong", admin!.passwordHash)).toBe(false);
    const hashed = await hashPassword("secret1");
    expect(await verifyPassword("secret1", hashed)).toBe(true);
  });

  it("reflects a business name change from settings", async () => {
    await prisma.businessSettings.update({
      where: { id: 1 },
      data: { businessName: "Barber Keren" },
    });
    expect((await getSettings()).businessName).toBe("Barber Keren");
    await prisma.businessSettings.update({
      where: { id: 1 },
      data: { businessName: "Reservaku" },
    });
  });

  it("creates a booking and prevents double booking the same slot", async () => {
    const booking = await createBooking({
      serviceId,
      staffId,
      date,
      startMin: 12 * 60,
      customerName: "Andi",
      whatsapp: "0812-3456-7890",
    });
    expect(booking.code).toMatch(/^RSV-/);
    expect(booking.status).toBe("PENDING");

    await expect(
      createBooking({
        serviceId,
        staffId,
        date,
        startMin: 12 * 60,
        customerName: "Budi",
        whatsapp: "0813-0000-1111",
      }),
    ).rejects.toThrow(/taken|not available/i);
  });

  it("looks up, reschedules, and cancels by code + WhatsApp", async () => {
    const created = await createBooking({
      serviceId,
      staffId,
      date,
      startMin: 14 * 60,
      customerName: "Citra",
      whatsapp: "0857-2222-3333",
    });

    const found = await findMyBooking(created.code, "085722223333");
    expect(found?.id).toBe(created.id);
    expect(await findMyBooking(created.code, "080000000000")).toBeNull();

    const moved = await rescheduleBooking(created.id, date, 15 * 60);
    expect(moved.startsAt.getUTCHours()).toBe(15);

    const cancelled = await cancelMyBooking(created.code, "0857-2222-3333");
    expect(cancelled.status).toBe("CANCELLED");

    // The freed slot can be booked again.
    const rebooked = await createBooking({
      serviceId,
      staffId,
      date,
      startMin: 15 * 60,
      customerName: "Dedi",
      whatsapp: "0819-4444-5555",
    });
    expect(rebooked.id).not.toBe(created.id);
  });
});
