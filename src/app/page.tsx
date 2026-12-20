import Link from "next/link";
import { prisma } from "@/lib/db";
import { getOpeningHours, getSettings } from "@/lib/settings";
import { PublicFooter, PublicShell } from "@/components/public-shell";
import { ServiceCard } from "@/components/service-card";
import { Avatar } from "@/components/ui";
import {
  CalendarCheckIcon,
  ClockIcon,
  MapPinIcon,
  MessageCircleIcon,
  ScissorsIcon,
} from "@/components/icons";
import { DAY_NAMES, formatTime, whatsappLink } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, hours, services, staff] = await Promise.all([
    getSettings(),
    getOpeningHours(),
    prisma.service.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
    prisma.staff.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
  ]);

  const now = new Date();
  const todayHours = hours.find((h) => h.dayOfWeek === now.getDay());
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const openNow =
    todayHours &&
    !todayHours.closed &&
    nowMin >= todayHours.openMin &&
    nowMin < todayHours.closeMin;
  const orderedHours = [...hours].sort(
    (a, b) => ((a.dayOfWeek + 6) % 7) - ((b.dayOfWeek + 6) % 7),
  );

  return (
    <PublicShell settings={settings} active="home">
      <div className="flex flex-col gap-10">
        <section className="card overflow-hidden">
          {settings.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={settings.coverImageUrl}
              alt={settings.businessName}
              className="h-56 w-full object-cover md:h-80"
            />
          ) : (
            <div
              className="flex h-56 w-full items-center justify-center md:h-80"
              style={{
                background: "var(--accent-soft)",
                color: "var(--accent-strong)",
              }}
            >
              <ScissorsIcon size={56} />
            </div>
          )}
          <div className="card relative z-10 mx-3 -mt-14 mb-3 p-5 md:mx-6 md:p-6">
            <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: "var(--accent)" }}
              />
              <span
                style={{
                  color: openNow ? "var(--ok-text)" : "var(--bad-text)",
                }}
              >
                {openNow ? "Open now" : "Currently closed"}
              </span>
              {todayHours && !todayHours.closed ? (
                <span className="font-semibold" style={{ color: "var(--dim)" }}>
                  · Today {formatTime(todayHours.openMin)} to{" "}
                  {formatTime(todayHours.closeMin)}
                </span>
              ) : (
                <span className="font-semibold" style={{ color: "var(--dim)" }}>
                  · Closed today
                </span>
              )}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold md:text-4xl">
              {settings.businessName}
            </h1>
            {settings.description ? (
              <p className="mt-2 max-w-2xl" style={{ color: "var(--dim)" }}>
                {settings.description}
              </p>
            ) : null}
            <div className="mt-4 flex flex-col gap-2 text-sm font-semibold">
              {settings.address ? (
                <span className="inline-flex items-center gap-2">
                  <MapPinIcon size={16} />
                  {settings.address}
                </span>
              ) : null}
              {settings.whatsapp ? (
                <span className="inline-flex items-center gap-2">
                  <MessageCircleIcon size={16} />
                  {settings.whatsapp}
                </span>
              ) : null}
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/book" className="btn-primary">
                <CalendarCheckIcon size={18} />
                Book Now
              </Link>
              {settings.whatsapp ? (
                <a
                  href={whatsappLink(settings.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost"
                >
                  <MessageCircleIcon size={18} />
                  Chat on WhatsApp
                </a>
              ) : null}
            </div>
            <p className="mt-4 text-sm" style={{ color: "var(--dim)" }}>
              No account needed. Pay at the venue when you are done.
            </p>
          </div>
        </section>

        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold">Services</h2>
              <p className="text-sm" style={{ color: "var(--dim)" }}>
                {services.length} service{services.length === 1 ? "" : "s"}{" "}
                available
              </p>
            </div>
            <Link href="/services" className="btn-ghost">
              View All
            </Link>
          </div>
          {services.length === 0 ? (
            <div className="card p-10 text-center">
              <p style={{ color: "var(--dim)" }}>
                No services yet. The owner can add them in the admin area.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {services.slice(0, 4).map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          )}
        </section>

        {staff.length > 0 ? (
          <section>
            <h2 className="text-2xl font-extrabold">Our Staff</h2>
            <p className="mb-4 text-sm" style={{ color: "var(--dim)" }}>
              Pick your favourite when you book, or let us assign anyone
              available.
            </p>
            <div className="grid gap-5 md:grid-cols-3">
              {staff.map((member) => (
                <div key={member.id} className="card flex items-center gap-4 p-5">
                  <Avatar name={member.name} size={56} />
                  <div>
                    <p className="font-extrabold">{member.name}</p>
                    {member.role ? (
                      <p className="text-sm" style={{ color: "var(--dim)" }}>
                        {member.role}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className="grid gap-5 md:grid-cols-2">
          <div className="card p-5 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-extrabold">
              <ClockIcon size={20} />
              Opening Hours
            </h2>
            <ul className="mt-4 flex flex-col gap-1">
              {orderedHours.map((hour) => {
                const isToday = hour.dayOfWeek === now.getDay();
                return (
                  <li
                    key={hour.dayOfWeek}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-sm"
                    style={
                      isToday
                        ? {
                            background: "var(--accent-soft)",
                            color: "var(--accent-strong)",
                            fontWeight: 700,
                          }
                        : undefined
                    }
                  >
                    <span>
                      {DAY_NAMES[hour.dayOfWeek]}
                      {isToday ? " · today" : ""}
                    </span>
                    <span>
                      {hour.closed
                        ? "Closed"
                        : `${formatTime(hour.openMin)} to ${formatTime(hour.closeMin)}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="card p-5 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-extrabold">
              <MapPinIcon size={20} />
              Location and Contact
            </h2>
            {settings.address ? (
              <p className="mt-4 text-sm font-semibold">{settings.address}</p>
            ) : null}
            {settings.whatsapp ? (
              <a
                href={whatsappLink(settings.whatsapp)}
                target="_blank"
                rel="noreferrer"
                className="btn-ghost mt-4"
              >
                <MessageCircleIcon size={18} />
                {settings.whatsapp}
              </a>
            ) : null}
            <p className="mt-4 text-sm" style={{ color: "var(--dim)" }}>
              Please arrive 5 minutes before your booking time. Need to move
              or cancel? Use your booking code on the My Bookings page.
            </p>
          </div>
        </section>

        <PublicFooter settings={settings} />
      </div>
    </PublicShell>
  );
}
