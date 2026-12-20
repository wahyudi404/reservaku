"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type {
  BookingDto,
  ServiceDto,
  SettingsDto,
  StaffDto,
} from "@/lib/types";
import { STATUS_LABELS, type BookingStatus } from "@/lib/types";
import {
  Avatar,
  EmptyState,
  Modal,
  Pagination,
  StatusBadge,
  ThemeToggle,
  api,
} from "@/components/ui";
import {
  CalendarDaysIcon,
  ChartIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DashboardIcon,
  ExternalLinkIcon,
  LogOutIcon,
  MessageCircleIcon,
  PlusIcon,
  ScissorsIcon,
  SearchIcon,
  SettingsIcon,
  TicketIcon,
  UserIcon,
  UsersIcon,
} from "@/components/icons";
import {
  BookingRow,
  ManualBookingModal,
  RescheduleModal,
  SectionHeader,
  useResource,
} from "./admin-shared";
import {
  CustomersSection,
  ReportsSection,
  ServicesSection,
  SettingsSection,
  StaffSection,
  StatCard,
} from "./admin-manage";
import {
  addDaysKey,
  formatDateLong,
  formatDateShort,
  formatRupiah,
  formatTime,
  todayKey,
  whatsappLink,
} from "@/lib/format";

const SECTIONS = [
  { key: "dashboard", label: "Dashboard", Icon: DashboardIcon },
  { key: "calendar", label: "Calendar", Icon: CalendarDaysIcon },
  { key: "bookings", label: "Bookings", Icon: TicketIcon },
  { key: "services", label: "Services", Icon: ScissorsIcon },
  { key: "staff", label: "Staff", Icon: UsersIcon },
  { key: "customers", label: "Customers", Icon: UserIcon },
  { key: "reports", label: "Reports", Icon: ChartIcon },
  { key: "settings", label: "Settings", Icon: SettingsIcon },
] as const;

type SectionKey = (typeof SECTIONS)[number]["key"];

export function AdminClient({
  settings: initialSettings,
  username,
}: {
  settings: SettingsDto;
  username: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [settings, setSettings] = useState(initialSettings);
  const sectionParam = searchParams.get("section");
  const section: SectionKey = SECTIONS.some((s) => s.key === sectionParam)
    ? (sectionParam as SectionKey)
    : "dashboard";

  async function logout() {
    await api("/api/auth", {
      method: "POST",
      body: JSON.stringify({ action: "logout" }),
    });
    router.refresh();
  }

  return (
    <div className="min-h-screen">
      <header
        className="sticky top-0 z-40 border-b"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div className="mx-auto max-w-7xl px-4 py-3 md:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-10 w-10 flex-none items-center justify-center rounded-2xl text-sm font-extrabold"
                style={{
                  background: "var(--btn-bg)",
                  color: "var(--btn-text)",
                }}
              >
                {settings.logoInitial || settings.businessName.slice(0, 2)}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-extrabold md:text-lg">
                  {settings.businessName}
                </span>
                <span
                  className="block truncate text-[11px]"
                  style={{ color: "var(--dim)" }}
                >
                  Reservaku Admin · {username}
                </span>
              </span>
            </div>
            <div className="flex flex-none items-center gap-2">
              <ThemeToggle />
              <Link href="/" className="btn-ghost hide-mobile">
                <ExternalLinkIcon size={16} />
                View Site
              </Link>
              <Link
                href="/"
                className="icon-btn hide-desktop"
                aria-label="View customer site"
                title="View Site"
              >
                <ExternalLinkIcon size={18} />
              </Link>
              <button
                type="button"
                className="icon-btn"
                onClick={logout}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOutIcon size={18} />
              </button>
            </div>
          </div>
          <nav
            className="no-scrollbar mt-3 overflow-x-auto"
            aria-label="Admin"
          >
            <div className="pill-nav">
              {SECTIONS.map(({ key, label, Icon }) => (
                <Link
                  key={key}
                  href={`/admin?section=${key}`}
                  className={section === key ? "active" : undefined}
                >
                  <Icon size={16} />
                  {label}
                </Link>
              ))}
            </div>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-6 pb-16 md:px-6 md:pt-8">
        {section === "dashboard" && <DashboardSection settings={settings} />}
        {section === "calendar" && <CalendarSection />}
        {section === "bookings" && <BookingsSection settings={settings} />}
        {section === "services" && <ServicesSection />}
        {section === "staff" && <StaffSection />}
        {section === "customers" && <CustomersSection />}
        {section === "reports" && <ReportsSection />}
        {section === "settings" && (
          <SettingsSection onSettingsSaved={setSettings} />
        )}
      </main>
    </div>
  );
}

interface DashboardData {
  stats: {
    todayCount: number;
    pendingCount: number;
    completedToday: number;
    revenueToday: number;
    revenueMonth: number;
    topService: { name: string; count: number } | null;
  };
  statusCounts: { status: BookingStatus; count: number }[];
  today: BookingDto[];
  upcoming: BookingDto[];
}

function DashboardSection({ settings }: { settings: SettingsDto }) {
  const { data, reload } = useResource<DashboardData>(
    "/api/admin?resource=dashboard",
  );
  const [manual, setManual] = useState(false);
  const catalog = useResource<{ services: ServiceDto[]; staff: StaffDto[] }>(
    "/api/admin?resource=bookings&page=1",
  );

  return (
    <div>
      <SectionHeader
        title="Dashboard"
        subtitle={formatDateLong(todayKey())}
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => setManual(true)}
          >
            <PlusIcon size={18} />
            Manual Booking
          </button>
        }
      />
      {data ? (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <StatCard
              label="Bookings today"
              value={String(data.stats.todayCount)}
            />
            <StatCard
              label="Waiting for confirmation"
              value={String(data.stats.pendingCount)}
            />
            <StatCard
              label="Completed today"
              value={String(data.stats.completedToday)}
            />
            <StatCard
              label="Revenue today"
              value={formatRupiah(data.stats.revenueToday)}
            />
            <StatCard
              label="Revenue this month"
              value={formatRupiah(data.stats.revenueMonth)}
            />
            <StatCard
              label="Top service (30 days)"
              value={
                data.stats.topService
                  ? `${data.stats.topService.name} · ${data.stats.topService.count}x`
                  : "—"
              }
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {data.statusCounts.map(({ status, count }) => (
              <span
                key={status}
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-bold"
                style={{ borderColor: "var(--border)", background: "var(--surface)" }}
              >
                <StatusBadge status={status} />
                {count}
              </span>
            ))}
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section>
              <h2 className="mb-3 text-xl font-extrabold">Today</h2>
              {data.today.length === 0 ? (
                <EmptyState message="No bookings today." />
              ) : (
                <div className="flex flex-col gap-3">
                  {data.today.map((booking) => (
                    <BookingRow
                      key={booking.id}
                      booking={booking}
                      onChanged={() => void reload()}
                    />
                  ))}
                </div>
              )}
            </section>
            <section>
              <h2 className="mb-3 text-xl font-extrabold">Coming Up</h2>
              {data.upcoming.length === 0 ? (
                <EmptyState message="No upcoming bookings." />
              ) : (
                <div className="flex flex-col gap-3">
                  {data.upcoming.map((booking) => (
                    <BookingRow
                      key={booking.id}
                      booking={booking}
                      onChanged={() => void reload()}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : (
        <p className="text-sm" style={{ color: "var(--dim)" }}>
          Loading dashboard…
        </p>
      )}
      {manual && catalog.data ? (
        <ManualBookingModal
          settings={settings}
          services={catalog.data.services}
          staff={catalog.data.staff}
          onClose={() => setManual(false)}
          onSaved={() => {
            setManual(false);
            void reload();
          }}
        />
      ) : null}
    </div>
  );
}

interface CalendarData {
  view: string;
  date?: string;
  weekStart?: string;
  days?: string[];
  bookings: BookingDto[];
  staff: StaffDto[];
}

function CalendarSection() {
  const [view, setView] = useState<"daily" | "weekly">("daily");
  const [date, setDate] = useState(todayKey());
  const { data, reload } = useResource<CalendarData>(
    `/api/admin?resource=calendar&view=${view}&date=${date}`,
  );
  const [selected, setSelected] = useState<BookingDto | null>(null);
  const [rescheduling, setRescheduling] = useState<BookingDto | null>(null);

  const step = view === "daily" ? 1 : 7;
  const periodLabel =
    view === "daily"
      ? formatDateLong(date)
      : data?.weekStart
        ? `${formatDateShort(data.weekStart)} to ${formatDateShort(addDaysKey(data.weekStart, 6))}`
        : "";

  return (
    <div>
      <SectionHeader
        title="Calendar"
        subtitle="Schedule per staff member."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="pill-nav">
              <button
                type="button"
                className={view === "daily" ? "active" : undefined}
                onClick={() => setView("daily")}
              >
                Daily
              </button>
              <button
                type="button"
                className={view === "weekly" ? "active" : undefined}
                onClick={() => setView("weekly")}
              >
                Weekly
              </button>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setDate(addDaysKey(date, -step))}
              aria-label="Previous"
            >
              <ChevronLeftIcon size={18} />
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setDate(todayKey())}
            >
              Today
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setDate(addDaysKey(date, step))}
              aria-label="Next"
            >
              <ChevronRightIcon size={18} />
            </button>
          </div>
        }
      />
      <p className="mb-4 font-bold">{periodLabel}</p>

      {data && view === "daily" ? (
        data.staff.length === 0 ? (
          <EmptyState message="No staff yet. Add staff first." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.staff.map((member) => {
              const bookings = data.bookings.filter(
                (b) => b.staffId === member.id,
              );
              return (
                <div key={member.id} className="card p-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={member.name} size={40} />
                    <div>
                      <p className="font-extrabold">{member.name}</p>
                      <p className="text-sm" style={{ color: "var(--dim)" }}>
                        {member.role ? `${member.role} · ` : ""}
                        {bookings.length} booking
                        {bookings.length === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-col gap-2">
                    {bookings.length === 0 ? (
                      <p
                        className="rounded-2xl p-4 text-center text-sm"
                        style={{
                          background: "var(--surface-2)",
                          color: "var(--dim)",
                        }}
                      >
                        No bookings
                      </p>
                    ) : (
                      bookings.map((booking) => (
                        <button
                          key={booking.id}
                          type="button"
                          onClick={() => setSelected(booking)}
                          className="rounded-2xl px-3 py-2.5 text-left"
                          style={statusBlockStyle(booking.status)}
                        >
                          <span className="block text-sm font-extrabold">
                            {formatTime(booking.startMin)} ·{" "}
                            {booking.customerName}
                          </span>
                          <span className="block text-xs">
                            {booking.service.name} ·{" "}
                            {STATUS_LABELS[booking.status]}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : null}

      {data && view === "weekly" && data.days ? (
        <div className="card overflow-x-auto p-4">
          <div className="grid min-w-[840px] grid-cols-7 gap-2">
            {data.days.map((day) => {
              const bookings = data.bookings.filter((b) => b.date === day);
              const isToday = day === todayKey();
              return (
                <div key={day}>
                  <p
                    className="rounded-2xl px-2 py-2 text-center text-sm font-extrabold"
                    style={
                      isToday
                        ? {
                            background: "var(--btn-bg)",
                            color: "var(--btn-text)",
                          }
                        : { background: "var(--surface-2)" }
                    }
                  >
                    {formatDateShort(day)}
                  </p>
                  <div className="mt-2 flex flex-col gap-2">
                    {bookings.length === 0 ? (
                      <p
                        className="text-center text-xs"
                        style={{ color: "var(--dim)" }}
                      >
                        Empty
                      </p>
                    ) : (
                      bookings.map((booking) => (
                        <button
                          key={booking.id}
                          type="button"
                          onClick={() => setSelected(booking)}
                          className="rounded-xl px-2 py-2 text-left"
                          style={statusBlockStyle(booking.status)}
                        >
                          <span className="block text-xs font-extrabold">
                            {formatTime(booking.startMin)}{" "}
                            {booking.customerName}
                          </span>
                          <span className="block text-[11px]">
                            {booking.service.name} ·{" "}
                            {booking.staff.name
                              .split(/\s+/)
                              .map((part) => part[0])
                              .join("")}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {selected ? (
        <Modal
          title={`Booking ${selected.code}`}
          onClose={() => setSelected(null)}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-lg font-extrabold">{selected.customerName}</p>
            <StatusBadge status={selected.status} />
          </div>
          <dl className="mt-4 flex flex-col gap-2 text-sm">
            <DetailRow
              label="Schedule"
              value={`${formatDateLong(selected.date)}, ${formatTime(selected.startMin)} to ${formatTime(selected.endMin)}`}
            />
            <DetailRow label="Service" value={selected.service.name} />
            <DetailRow label="Staff" value={selected.staff.name} />
            <DetailRow label="WhatsApp" value={selected.whatsapp} />
            <DetailRow
              label="Price"
              value={formatRupiah(selected.price)}
              accent
            />
            {selected.notes ? (
              <DetailRow label="Notes" value={selected.notes} />
            ) : null}
          </dl>
          <label className="mt-4 flex flex-col gap-1.5 text-sm font-semibold">
            Change status
            <select
              className="field"
              value={selected.status}
              onChange={async (event) => {
                await api("/api/admin", {
                  method: "POST",
                  body: JSON.stringify({
                    action: "booking-status",
                    id: selected.id,
                    status: event.target.value,
                  }),
                });
                setSelected(null);
                void reload();
              }}
            >
              {(Object.keys(STATUS_LABELS) as BookingStatus[]).map(
                (status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ),
              )}
            </select>
          </label>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setRescheduling(selected);
                setSelected(null);
              }}
            >
              Reschedule
            </button>
            <a
              href={whatsappLink(selected.whatsapp)}
              target="_blank"
              rel="noreferrer"
              className="btn-ghost"
            >
              <MessageCircleIcon size={16} />
              Chat on WhatsApp
            </a>
          </div>
        </Modal>
      ) : null}
      {rescheduling ? (
        <RescheduleModal
          booking={rescheduling}
          onClose={() => setRescheduling(null)}
          onSaved={() => {
            setRescheduling(null);
            void reload();
          }}
        />
      ) : null}
    </div>
  );
}

function statusBlockStyle(status: BookingStatus): React.CSSProperties {
  const map: Record<BookingStatus, { bg: string; text: string }> = {
    PENDING: { bg: "var(--warn-bg)", text: "var(--warn-text)" },
    CONFIRMED: { bg: "var(--ok-bg)", text: "var(--ok-text)" },
    COMPLETED: { bg: "var(--neutral-bg)", text: "var(--neutral-text)" },
    CANCELLED: { bg: "var(--bad-bg)", text: "var(--bad-text)" },
    NO_SHOW: { bg: "var(--accent-soft)", text: "var(--accent-strong)" },
  };
  return { background: map[status].bg, color: map[status].text };
}

function DetailRow({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt style={{ color: "var(--dim)" }}>{label}</dt>
      <dd
        className="text-right font-bold"
        style={accent ? { color: "var(--accent-strong)" } : undefined}
      >
        {value}
      </dd>
    </div>
  );
}

interface BookingsData {
  bookings: BookingDto[];
  totalPages: number;
  staff: StaffDto[];
  services: ServiceDto[];
}

function BookingsSection({ settings }: { settings: SettingsDto }) {
  const [search, setSearch] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("");
  const [staffId, setStaffId] = useState("");
  const [page, setPage] = useState(1);
  const [manual, setManual] = useState(false);
  const query = new URLSearchParams({
    resource: "bookings",
    page: String(page),
    search,
    date,
    status,
    staffId,
  }).toString();
  const { data, reload } = useResource<BookingsData>(`/api/admin?${query}`);

  return (
    <div>
      <SectionHeader
        title="Bookings"
        subtitle="All bookings, newest first."
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => setManual(true)}
          >
            <PlusIcon size={18} />
            Manual Booking
          </button>
        }
      />
      <div className="card mb-4 grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <span
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
            style={{ color: "var(--dim)" }}
          >
            <SearchIcon size={18} />
          </span>
          <input
            className="field"
            style={{ paddingLeft: 44 }}
            placeholder="Search name, code, number"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            aria-label="Search bookings"
          />
        </div>
        <input
          type="date"
          className="field"
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by date"
        />
        <select
          className="field"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {(Object.keys(STATUS_LABELS) as BookingStatus[]).map((key) => (
            <option key={key} value={key}>
              {STATUS_LABELS[key]}
            </option>
          ))}
        </select>
        <select
          className="field"
          value={staffId}
          onChange={(event) => {
            setStaffId(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by staff"
        >
          <option value="">All staff</option>
          {(data?.staff ?? []).map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </div>
      {!data || data.bookings.length === 0 ? (
        <EmptyState message="No bookings match these filters." />
      ) : (
        <div className="flex flex-col gap-3">
          {data.bookings.map((booking) => (
            <BookingRow
              key={booking.id}
              booking={booking}
              onChanged={() => void reload()}
            />
          ))}
        </div>
      )}
      {data ? (
        <Pagination page={page} totalPages={data.totalPages} onPage={setPage} />
      ) : null}
      {manual && data ? (
        <ManualBookingModal
          settings={settings}
          services={data.services}
          staff={data.staff}
          onClose={() => setManual(false)}
          onSaved={() => {
            setManual(false);
            void reload();
          }}
        />
      ) : null}
    </div>
  );
}
