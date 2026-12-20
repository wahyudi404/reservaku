import { prisma } from "@/lib/db";
import { hashPassword, requireAdmin, verifyPassword } from "@/lib/auth";
import { getOpeningHours, getSettings } from "@/lib/settings";
import {
  BookingError,
  createBooking,
  rescheduleBooking,
  serializeBooking,
} from "@/lib/booking";
import { errorResponse, json } from "@/lib/http";
import {
  addDaysKey,
  dateKey,
  normalizeWhatsapp,
  parseDateKey,
  todayKey,
} from "@/lib/format";
import type { BookingStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

function dayRange(date: string) {
  const start = parseDateKey(date);
  return { gte: start, lt: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

async function dashboard() {
  const today = todayKey();
  const monthStart = `${today.slice(0, 8)}01`;
  const [todayBookings, upcoming, monthBookings, services] = await Promise.all([
    prisma.booking.findMany({
      where: { startsAt: dayRange(today) },
      include: { service: true, staff: true },
      orderBy: { startsAt: "asc" },
    }),
    prisma.booking.findMany({
      where: {
        startsAt: { gt: new Date() },
        status: { in: ["PENDING", "CONFIRMED"] },
      },
      include: { service: true, staff: true },
      orderBy: { startsAt: "asc" },
      take: 10,
    }),
    prisma.booking.findMany({
      where: {
        startsAt: { gte: parseDateKey(monthStart) },
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
      select: { price: true },
    }),
    prisma.booking.groupBy({
      by: ["serviceId"],
      where: {
        startsAt: { gte: parseDateKey(addDaysKey(today, -30)) },
        status: { not: "CANCELLED" },
      },
      _count: { _all: true },
      orderBy: { _count: { serviceId: "desc" } },
      take: 1,
    }),
  ]);
  const topService = services[0]
    ? await prisma.service.findUnique({ where: { id: services[0].serviceId } })
    : null;
  const revenueToday = todayBookings
    .filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED")
    .reduce((sum, b) => sum + b.price, 0);
  return {
    stats: {
      todayCount: todayBookings.filter((b) => b.status !== "CANCELLED").length,
      pendingCount: todayBookings.filter((b) => b.status === "PENDING").length,
      completedToday: todayBookings.filter((b) => b.status === "COMPLETED")
        .length,
      revenueToday,
      revenueMonth: monthBookings.reduce((sum, b) => sum + b.price, 0),
      topService: topService
        ? { name: topService.name, count: services[0]._count._all }
        : null,
    },
    statusCounts: ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"].map(
      (status) => ({
        status,
        count: todayBookings.filter((b) => b.status === status).length,
      }),
    ),
    today: todayBookings.map(serializeBooking),
    upcoming: upcoming.map(serializeBooking),
  };
}

async function calendar(params: URLSearchParams) {
  const view = params.get("view") ?? "daily";
  const date = params.get("date") ?? todayKey();
  const staff = await prisma.staff.findMany({
    where: { active: true },
    orderBy: { id: "asc" },
  });
  if (view === "weekly") {
    const start = parseDateKey(date);
    const monday = addDaysKey(date, -((start.getUTCDay() + 6) % 7));
    const bookings = await prisma.booking.findMany({
      where: {
        startsAt: {
          gte: parseDateKey(monday),
          lt: parseDateKey(addDaysKey(monday, 7)),
        },
        status: { not: "CANCELLED" },
      },
      include: { service: true, staff: true },
      orderBy: { startsAt: "asc" },
    });
    return {
      view,
      weekStart: monday,
      days: Array.from({ length: 7 }, (_, i) => addDaysKey(monday, i)),
      bookings: bookings.map(serializeBooking),
      staff,
    };
  }
  const bookings = await prisma.booking.findMany({
    where: { startsAt: dayRange(date), status: { not: "CANCELLED" } },
    include: { service: true, staff: true },
    orderBy: { startsAt: "asc" },
  });
  return { view, date, bookings: bookings.map(serializeBooking), staff };
}

async function bookingsList(params: URLSearchParams) {
  const page = Math.max(1, Number(params.get("page") ?? 1));
  const search = (params.get("search") ?? "").trim();
  const date = params.get("date") ?? "";
  const status = params.get("status") ?? "";
  const staffId = params.get("staffId") ?? "";
  const where = {
    ...(date ? { startsAt: dayRange(date) } : {}),
    ...(status ? { status: status as BookingStatus } : {}),
    ...(staffId ? { staffId: Number(staffId) } : {}),
    ...(search
      ? {
          OR: [
            { customerName: { contains: search, mode: "insensitive" as const } },
            { code: { contains: search, mode: "insensitive" as const } },
            { whatsapp: { contains: normalizeWhatsapp(search) || search } },
          ],
        }
      : {}),
  };
  const [total, rows, staff, services] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      include: { service: true, staff: true },
      orderBy: { startsAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.staff.findMany({ orderBy: { id: "asc" } }),
    prisma.service.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
  ]);
  return {
    bookings: rows.map(serializeBooking),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    staff,
    services,
  };
}

async function customers(params: URLSearchParams) {
  const page = Math.max(1, Number(params.get("page") ?? 1));
  const search = (params.get("search") ?? "").trim().toLowerCase();
  const all = await prisma.booking.findMany({
    orderBy: { startsAt: "desc" },
    select: {
      customerName: true,
      whatsapp: true,
      price: true,
      status: true,
      startsAt: true,
    },
  });
  const byWhatsapp = new Map<
    string,
    {
      name: string;
      whatsapp: string;
      total: number;
      completed: number;
      spent: number;
      lastDate: string;
    }
  >();
  for (const booking of all) {
    const entry = byWhatsapp.get(booking.whatsapp) ?? {
      name: booking.customerName,
      whatsapp: booking.whatsapp,
      total: 0,
      completed: 0,
      spent: 0,
      lastDate: dateKey(booking.startsAt),
    };
    entry.total += 1;
    if (booking.status === "COMPLETED") {
      entry.completed += 1;
      entry.spent += booking.price;
    }
    byWhatsapp.set(booking.whatsapp, entry);
  }
  const filtered = [...byWhatsapp.values()].filter(
    (customer) =>
      !search ||
      customer.name.toLowerCase().includes(search) ||
      customer.whatsapp.includes(normalizeWhatsapp(search)),
  );
  return {
    customers: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: filtered.length,
    page,
    totalPages: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)),
  };
}

function reportRange(params: URLSearchParams) {
  const period = params.get("period") ?? "month";
  const today = todayKey();
  if (period === "today") return { from: today, to: today };
  if (period === "7days") return { from: addDaysKey(today, -6), to: today };
  if (period === "custom") {
    return {
      from: params.get("from") ?? today,
      to: params.get("to") ?? today,
    };
  }
  return { from: `${today.slice(0, 8)}01`, to: today };
}

async function reportData(params: URLSearchParams) {
  const { from, to } = reportRange(params);
  const bookings = await prisma.booking.findMany({
    where: {
      startsAt: {
        gte: parseDateKey(from),
        lt: parseDateKey(addDaysKey(to, 1)),
      },
    },
    include: { service: true, staff: true },
    orderBy: { startsAt: "asc" },
  });
  const revenue = bookings
    .filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED")
    .reduce((sum, b) => sum + b.price, 0);
  const perDay = new Map<string, number>();
  for (
    let day = from;
    day <= to;
    day = addDaysKey(day, 1)
  ) {
    perDay.set(day, 0);
  }
  for (const booking of bookings) {
    const key = dateKey(booking.startsAt);
    if (perDay.has(key)) perDay.set(key, (perDay.get(key) ?? 0) + 1);
  }
  const group = (keyOf: (b: (typeof bookings)[number]) => string) => {
    const map = new Map<string, { name: string; count: number; revenue: number }>();
    for (const booking of bookings) {
      if (booking.status === "CANCELLED") continue;
      const name = keyOf(booking);
      const entry = map.get(name) ?? { name, count: 0, revenue: 0 };
      entry.count += 1;
      if (booking.status === "CONFIRMED" || booking.status === "COMPLETED") {
        entry.revenue += booking.price;
      }
      map.set(name, entry);
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  };
  return {
    from,
    to,
    stats: {
      total: bookings.length,
      completed: bookings.filter((b) => b.status === "COMPLETED").length,
      cancelled: bookings.filter((b) => b.status === "CANCELLED").length,
      noShow: bookings.filter((b) => b.status === "NO_SHOW").length,
      revenue,
    },
    perDay: [...perDay.entries()].map(([date, count]) => ({ date, count })),
    perService: group((b) => b.service.name),
    perStaff: group((b) => b.staff.name),
    bookings: bookings.map(serializeBooking),
  };
}

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const params = new URL(request.url).searchParams;
    const resource = params.get("resource") ?? "dashboard";
    switch (resource) {
      case "dashboard":
        return json(await dashboard());
      case "calendar":
        return json(await calendar(params));
      case "bookings":
        return json(await bookingsList(params));
      case "services": {
        const [services, settings] = await Promise.all([
          prisma.service.findMany({
            orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
          }),
          getSettings(),
        ]);
        return json({ services, defaultBufferMin: settings.bufferMin });
      }
      case "staff": {
        const staff = await prisma.staff.findMany({
          orderBy: { id: "asc" },
          include: { hours: true, daysOff: true },
        });
        return json({
          staff: staff.map((member) => ({
            ...member,
            daysOff: member.daysOff.map((d) => dateKey(d.date)),
          })),
        });
      }
      case "customers":
        return json(await customers(params));
      case "reports":
        return json(await reportData(params));
      case "settings": {
        const [settings, hours, admin] = await Promise.all([
          getSettings(),
          getOpeningHours(),
          requireAdmin(),
        ]);
        return json({
          settings,
          hours,
          username: admin.username,
          usingDefaultPassword: await verifyPassword("admin", admin.passwordHash),
        });
      }
      default:
        return json({ error: "Unknown resource." }, 400);
    }
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const action = String(body.action ?? "");

    switch (action) {
      case "booking-status": {
        const booking = await prisma.booking.update({
          where: { id: Number(body.id) },
          data: { status: body.status as BookingStatus },
          include: { service: true, staff: true },
        });
        return json({ booking: serializeBooking(booking) });
      }
      case "booking-manual": {
        const booking = await createBooking({
          serviceId: Number(body.serviceId),
          staffId: body.staffId ? Number(body.staffId) : null,
          date: String(body.date ?? ""),
          startMin: Number(body.startMin),
          customerName: String(body.customerName ?? ""),
          whatsapp: String(body.whatsapp ?? ""),
          notes: String(body.notes ?? ""),
          manual: true,
        });
        const updated = await prisma.booking.update({
          where: { id: booking.id },
          data: { source: "manual" },
          include: { service: true, staff: true },
        });
        return json({ booking: serializeBooking(updated) }, 201);
      }
      case "booking-reschedule": {
        const booking = await rescheduleBooking(
          Number(body.id),
          String(body.date ?? ""),
          Number(body.startMin),
        );
        return json({ booking: serializeBooking(booking) });
      }
      case "service-save": {
        const data = {
          name: String(body.name ?? "").trim(),
          description: String(body.description ?? "").trim(),
          price: Math.max(0, Number(body.price ?? 0)),
          durationMin: Math.max(5, Number(body.durationMin ?? 30)),
          bufferMin:
            body.bufferMin === null || body.bufferMin === ""
              ? null
              : Math.max(0, Number(body.bufferMin)),
          imageUrl: String(body.imageUrl ?? "").trim(),
          active: Boolean(body.active),
        };
        if (!data.name) throw new BookingError("Service name is required.");
        const service = body.id
          ? await prisma.service.update({ where: { id: Number(body.id) }, data })
          : await prisma.service.create({ data });
        return json({ service });
      }
      case "service-delete": {
        const count = await prisma.booking.count({
          where: { serviceId: Number(body.id) },
        });
        if (count > 0) {
          await prisma.service.update({
            where: { id: Number(body.id) },
            data: { active: false },
          });
          return json({ ok: true, deactivated: true });
        }
        await prisma.service.delete({ where: { id: Number(body.id) } });
        return json({ ok: true });
      }
      case "staff-save": {
        const data = {
          name: String(body.name ?? "").trim(),
          role: String(body.role ?? "").trim(),
          active: Boolean(body.active),
        };
        if (!data.name) throw new BookingError("Staff name is required.");
        const member = body.id
          ? await prisma.staff.update({ where: { id: Number(body.id) }, data })
          : await prisma.staff.create({ data });
        const hours = Array.isArray(body.hours) ? body.hours : [];
        for (const hour of hours) {
          await prisma.staffHour.upsert({
            where: {
              staffId_dayOfWeek: {
                staffId: member.id,
                dayOfWeek: Number(hour.dayOfWeek),
              },
            },
            update: {
              startMin: Number(hour.startMin),
              endMin: Number(hour.endMin),
              off: Boolean(hour.off),
            },
            create: {
              staffId: member.id,
              dayOfWeek: Number(hour.dayOfWeek),
              startMin: Number(hour.startMin),
              endMin: Number(hour.endMin),
              off: Boolean(hour.off),
            },
          });
        }
        return json({ staff: member });
      }
      case "staff-delete": {
        const count = await prisma.booking.count({
          where: { staffId: Number(body.id) },
        });
        if (count > 0) {
          await prisma.staff.update({
            where: { id: Number(body.id) },
            data: { active: false },
          });
          return json({ ok: true, deactivated: true });
        }
        await prisma.staff.delete({ where: { id: Number(body.id) } });
        return json({ ok: true });
      }
      case "settings-save": {
        const settings = await prisma.businessSettings.update({
          where: { id: 1 },
          data: {
            businessName: String(body.businessName ?? "").trim() || "Reservaku",
            logoInitial: String(body.logoInitial ?? "").trim().slice(0, 2),
            description: String(body.description ?? "").trim(),
            address: String(body.address ?? "").trim(),
            whatsapp: String(body.whatsapp ?? "").trim(),
            coverImageUrl: String(body.coverImageUrl ?? "").trim(),
            slotIntervalMin: Math.max(5, Number(body.slotIntervalMin ?? 30)),
            bufferMin: Math.max(0, Number(body.bufferMin ?? 10)),
            minLeadMin: Math.max(0, Number(body.minLeadMin ?? 60)),
            maxAdvanceDays: Math.max(1, Number(body.maxAdvanceDays ?? 30)),
            allowCancel: Boolean(body.allowCancel),
          },
        });
        const hours = Array.isArray(body.hours) ? body.hours : [];
        for (const hour of hours) {
          await prisma.openingHour.upsert({
            where: { dayOfWeek: Number(hour.dayOfWeek) },
            update: {
              openMin: Number(hour.openMin),
              closeMin: Number(hour.closeMin),
              closed: Boolean(hour.closed),
            },
            create: {
              dayOfWeek: Number(hour.dayOfWeek),
              openMin: Number(hour.openMin),
              closeMin: Number(hour.closeMin),
              closed: Boolean(hour.closed),
            },
          });
        }
        return json({ settings });
      }
      case "password-change": {
        const current = String(body.currentPassword ?? "");
        const next = String(body.newPassword ?? "");
        if (!(await verifyPassword(current, admin.passwordHash))) {
          throw new BookingError("Current password is wrong.");
        }
        if (next.length < 6) {
          throw new BookingError("New password must be at least 6 characters.");
        }
        await prisma.adminUser.update({
          where: { id: admin.id },
          data: { passwordHash: await hashPassword(next) },
        });
        return json({ ok: true });
      }
      default:
        return json({ error: "Unknown action." }, 400);
    }
  } catch (error) {
    return errorResponse(error);
  }
}
