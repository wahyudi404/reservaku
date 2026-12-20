import { randomBytes } from "node:crypto";
import { prisma } from "./db";
import { getOpeningHours, getSettings } from "./settings";
import { generateSlots, overlapsBusy, type Slot } from "./slots";
import {
  addDaysKey,
  dateKey,
  minutesOf,
  normalizeWhatsapp,
  parseDateKey,
  todayKey,
} from "./format";

export class BookingError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function makeCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let code = "";
  for (const byte of bytes) code += alphabet[byte % alphabet.length];
  return `RSV-${code}`;
}

function earliestStartFor(date: string, minLeadMin: number): number | null {
  const today = todayKey();
  if (date < today) return 24 * 60; // whole day in the past
  if (date > today) return null;
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes() + minLeadMin;
}

async function staffWindow(staffId: number, date: string) {
  const dayOfWeek = parseDateKey(date).getUTCDay();
  const [hour, dayOff] = await Promise.all([
    prisma.staffHour.findUnique({
      where: { staffId_dayOfWeek: { staffId, dayOfWeek } },
    }),
    prisma.staffDayOff.findUnique({
      where: { staffId_date: { staffId, date: parseDateKey(date) } },
    }),
  ]);
  if (dayOff) return null;
  if (!hour) return { openMin: 0, closeMin: 24 * 60, closed: false };
  return { openMin: hour.startMin, closeMin: hour.endMin, closed: hour.off };
}

async function busyRanges(staffId: number, date: string, excludeId?: number) {
  const start = parseDateKey(date);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const bookings = await prisma.booking.findMany({
    where: {
      staffId,
      status: { not: "CANCELLED" },
      startsAt: { gte: start, lt: end },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { startsAt: true, endsAt: true },
  });
  return bookings.map((b) => ({
    startMin: minutesOf(b.startsAt),
    endMin: minutesOf(b.endsAt),
  }));
}

export async function slotsForStaff(
  serviceId: number,
  staffId: number,
  date: string,
  excludeBookingId?: number,
): Promise<Slot[]> {
  const [settings, hours, service] = await Promise.all([
    getSettings(),
    getOpeningHours(),
    prisma.service.findUnique({ where: { id: serviceId } }),
  ]);
  if (!service || !service.active) return [];
  const opening = hours.find((h) => h.dayOfWeek === parseDateKey(date).getUTCDay());
  if (!opening) return [];
  const [window, busy] = await Promise.all([
    staffWindow(staffId, date),
    busyRanges(staffId, date, excludeBookingId),
  ]);
  return generateSlots({
    opening,
    staffWindow: window,
    durationMin: service.durationMin,
    bufferMin: service.bufferMin ?? settings.bufferMin,
    intervalMin: settings.slotIntervalMin,
    busy,
    earliestStartMin: earliestStartFor(date, settings.minLeadMin),
  });
}

/** Merged availability across every active staff member ("Anyone"). */
export async function slotsForAnyone(
  serviceId: number,
  date: string,
): Promise<Slot[]> {
  const staff = await prisma.staff.findMany({ where: { active: true } });
  const perStaff = await Promise.all(
    staff.map((member) => slotsForStaff(serviceId, member.id, date)),
  );
  const merged = new Map<number, Slot>();
  for (const slots of perStaff) {
    for (const slot of slots) {
      const existing = merged.get(slot.startMin);
      if (!existing || (slot.available && !existing.available)) {
        merged.set(slot.startMin, slot);
      }
    }
  }
  return [...merged.values()].sort((a, b) => a.startMin - b.startMin);
}

export interface CreateBookingInput {
  serviceId: number;
  staffId: number | null; // null = anyone available
  date: string;
  startMin: number;
  customerName: string;
  whatsapp: string;
  notes?: string;
  /** Admin manual bookings may ignore lead time and past dates. */
  manual?: boolean;
}

export async function createBooking(input: CreateBookingInput) {
  const settings = await getSettings();
  const service = await prisma.service.findUnique({
    where: { id: input.serviceId },
  });
  if (!service || !service.active) {
    throw new BookingError("Service not found.", 404);
  }
  const name = input.customerName.trim();
  const whatsapp = normalizeWhatsapp(input.whatsapp);
  if (!name) throw new BookingError("Please enter your name.");
  if (whatsapp.length < 9) {
    throw new BookingError("Please enter a valid WhatsApp number.");
  }
  const today = todayKey();
  if (!input.manual) {
    if (input.date < today) throw new BookingError("That date has passed.");
    if (input.date > addDaysKey(today, settings.maxAdvanceDays)) {
      throw new BookingError(
        `Bookings open up to ${settings.maxAdvanceDays} days ahead.`,
      );
    }
  }

  const endMin = input.startMin + service.durationMin;
  const startsAt = new Date(
    parseDateKey(input.date).getTime() + input.startMin * 60_000,
  );
  const endsAt = new Date(
    parseDateKey(input.date).getTime() + endMin * 60_000,
  );

  const candidates =
    input.staffId !== null
      ? await prisma.staff.findMany({
          where: { id: input.staffId, active: true },
        })
      : await prisma.staff.findMany({
          where: { active: true },
          orderBy: { id: "asc" },
        });
  if (candidates.length === 0) {
    throw new BookingError("No staff available for this booking.", 404);
  }

  // Serializable transaction + overlap re-check inside it; the database
  // exclusion constraint on (staff, time range) is the final guard.
  return prisma.$transaction(
    async (tx) => {
      for (const member of candidates) {
        const slots = await slotsForStaff(service.id, member.id, input.date);
        const slot = slots.find((s) => s.startMin === input.startMin);
        const windowOk = input.manual
          ? slot !== undefined
          : slot?.available === true;
        if (!windowOk) continue;

        const dayStart = parseDateKey(input.date);
        const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
        const existing = await tx.booking.findMany({
          where: {
            staffId: member.id,
            status: { not: "CANCELLED" },
            startsAt: { gte: dayStart, lt: dayEnd },
          },
          select: { startsAt: true, endsAt: true },
        });
        const busy = existing.map((b) => ({
          startMin: minutesOf(b.startsAt),
          endMin: minutesOf(b.endsAt),
        }));
        if (overlapsBusy(input.startMin, endMin, service.bufferMin ?? settings.bufferMin, busy)) {
          continue;
        }

        for (let attempt = 0; attempt < 5; attempt++) {
          try {
            return await tx.booking.create({
              data: {
                code: makeCode(),
                serviceId: service.id,
                staffId: member.id,
                customerName: name,
                whatsapp,
                notes: input.notes?.trim() ?? "",
                startsAt,
                endsAt,
                price: service.price,
                status: input.manual ? "CONFIRMED" : "PENDING",
                source: input.manual ? "manual" : "online",
              },
              include: { service: true, staff: true },
            });
          } catch (error) {
            const code = (error as { code?: string }).code;
            if (code === "P2002" && attempt < 4) continue; // code collision
            throw error;
          }
        }
      }
      throw new BookingError(
        "That time was just taken. Please pick another time.",
        409,
      );
    },
    { isolationLevel: "Serializable" },
  );
}

export async function findMyBooking(code: string, whatsapp: string) {
  const booking = await prisma.booking.findUnique({
    where: { code: code.trim().toUpperCase() },
    include: { service: true, staff: true },
  });
  if (!booking || booking.whatsapp !== normalizeWhatsapp(whatsapp)) {
    return null;
  }
  return booking;
}

export async function cancelMyBooking(code: string, whatsapp: string) {
  const booking = await findMyBooking(code, whatsapp);
  if (!booking) throw new BookingError("Booking not found.", 404);
  if (booking.status === "CANCELLED") return booking;
  if (booking.status === "COMPLETED") {
    throw new BookingError("A completed booking cannot be cancelled.");
  }
  return prisma.booking.update({
    where: { id: booking.id },
    data: { status: "CANCELLED" },
    include: { service: true, staff: true },
  });
}

export async function rescheduleBooking(
  bookingId: number,
  date: string,
  startMin: number,
) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { service: true },
  });
  if (!booking) throw new BookingError("Booking not found.", 404);
  if (booking.status === "CANCELLED" || booking.status === "COMPLETED") {
    throw new BookingError("This booking can no longer be moved.");
  }
  const settings = await getSettings();
  const slots = await slotsForStaff(
    booking.serviceId,
    booking.staffId,
    date,
    booking.id,
  );
  const slot = slots.find((s) => s.startMin === startMin);
  if (!slot?.available) {
    throw new BookingError("That time is not available.", 409);
  }
  const endMin = startMin + booking.service.durationMin;
  const startsAt = new Date(parseDateKey(date).getTime() + startMin * 60_000);
  const endsAt = new Date(parseDateKey(date).getTime() + endMin * 60_000);
  return prisma.$transaction(
    async (tx) => {
      const dayStart = parseDateKey(date);
      const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
      const existing = await tx.booking.findMany({
        where: {
          staffId: booking.staffId,
          status: { not: "CANCELLED" },
          startsAt: { gte: dayStart, lt: dayEnd },
          id: { not: booking.id },
        },
        select: { startsAt: true, endsAt: true },
      });
      const busy = existing.map((b) => ({
        startMin: minutesOf(b.startsAt),
        endMin: minutesOf(b.endsAt),
      }));
      if (overlapsBusy(startMin, endMin, booking.service.bufferMin ?? settings.bufferMin, busy)) {
        throw new BookingError("That time was just taken.", 409);
      }
      return tx.booking.update({
        where: { id: booking.id },
        data: { startsAt, endsAt },
        include: { service: true, staff: true },
      });
    },
    { isolationLevel: "Serializable" },
  );
}

export function serializeBooking<T extends {
  startsAt: Date;
  endsAt: Date;
}>(booking: T) {
  return {
    ...booking,
    date: dateKey(booking.startsAt),
    startMin: minutesOf(booking.startsAt),
    endMin: minutesOf(booking.endsAt),
  };
}
