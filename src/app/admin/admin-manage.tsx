"use client";

import { useState } from "react";
import type {
  BookingDto,
  OpeningHourDto,
  ServiceDto,
  SettingsDto,
  StaffDto,
} from "@/lib/types";
import {
  Avatar,
  EmptyState,
  Modal,
  Pagination,
  ThemeToggle,
  api,
  useDarkMode,
} from "@/components/ui";
import {
  DownloadIcon,
  MessageCircleIcon,
  PencilIcon,
  PlusIcon,
  ScissorsIcon,
  SearchIcon,
  TrashIcon,
  TrendingUpIcon,
} from "@/components/icons";
import { SectionHeader, useResource } from "./admin-shared";
import {
  DAY_NAMES,
  formatDateShort,
  formatDuration,
  formatRupiah,
  formatTime,
  whatsappLink,
} from "@/lib/format";

const PHOTO_PRESETS = [
  { label: "No photo", value: "" },
  {
    label: "Haircut",
    value:
      "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80",
  },
  {
    label: "Barbershop",
    value:
      "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80",
  },
  {
    label: "Styling",
    value:
      "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=80",
  },
  {
    label: "Tools",
    value:
      "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=80",
  },
];

function timeToMin(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/* ---------------- Services ---------------- */

export function ServicesSection() {
  const { data, reload } = useResource<{
    services: ServiceDto[];
    defaultBufferMin: number;
  }>("/api/admin?resource=services");
  const [editing, setEditing] = useState<ServiceDto | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<ServiceDto | null>(null);

  return (
    <div>
      <SectionHeader
        title="Services"
        subtitle="Services customers can book on your website."
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => setAdding(true)}
          >
            <PlusIcon size={18} />
            Add Service
          </button>
        }
      />
      {!data || data.services.length === 0 ? (
        <EmptyState message="No services yet. Add your first service so customers can book." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.services.map((service) => (
            <div key={service.id} className="card flex gap-4 p-4">
              {service.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={service.imageUrl}
                  alt=""
                  className="h-24 w-24 flex-none rounded-3xl object-cover"
                />
              ) : (
                <span
                  className="flex h-24 w-24 flex-none items-center justify-center rounded-3xl"
                  style={{
                    background: "var(--accent-soft)",
                    color: "var(--accent-strong)",
                  }}
                >
                  <ScissorsIcon size={30} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-extrabold">
                  {service.name}
                  {!service.active ? (
                    <span
                      className="rounded-full px-2 py-0.5 text-xs font-bold"
                      style={{
                        background: "var(--neutral-bg)",
                        color: "var(--neutral-text)",
                      }}
                    >
                      Inactive
                    </span>
                  ) : null}
                </p>
                <p className="text-sm" style={{ color: "var(--dim)" }}>
                  {formatRupiah(service.price)} ·{" "}
                  {formatDuration(service.durationMin)} · buffer{" "}
                  {service.bufferMin ?? data.defaultBufferMin} min
                </p>
                {service.description ? (
                  <p
                    className="mt-1 line-clamp-2 text-sm"
                    style={{ color: "var(--dim)" }}
                  >
                    {service.description}
                  </p>
                ) : null}
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ minHeight: 40 }}
                    onClick={() => setEditing(service)}
                  >
                    <PencilIcon size={15} />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ minHeight: 40 }}
                    onClick={() => setDeleting(service)}
                  >
                    <TrashIcon size={15} />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {adding || editing ? (
        <ServiceModal
          service={editing}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
          onSaved={() => {
            setAdding(false);
            setEditing(null);
            void reload();
          }}
        />
      ) : null}
      {deleting ? (
        <Modal title="Delete Service" onClose={() => setDeleting(null)}>
          <p className="text-sm" style={{ color: "var(--dim)" }}>
            Delete {deleting.name}? Services with bookings are deactivated
            instead, so booking history stays intact.
          </p>
          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setDeleting(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              style={{ background: "var(--danger)" }}
              onClick={async () => {
                await api("/api/admin", {
                  method: "POST",
                  body: JSON.stringify({
                    action: "service-delete",
                    id: deleting.id,
                  }),
                });
                setDeleting(null);
                void reload();
              }}
            >
              Delete
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function ServiceModal({
  service,
  onClose,
  onSaved,
}: {
  service: ServiceDto | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(service?.name ?? "");
  const [description, setDescription] = useState(service?.description ?? "");
  const [price, setPrice] = useState(String(service?.price ?? 50000));
  const [durationMin, setDurationMin] = useState(
    String(service?.durationMin ?? 45),
  );
  const [bufferMin, setBufferMin] = useState(
    service?.bufferMin === null || service?.bufferMin === undefined
      ? ""
      : String(service.bufferMin),
  );
  const [imageUrl, setImageUrl] = useState(service?.imageUrl ?? "");
  const [active, setActive] = useState(service?.active ?? true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setError("");
    try {
      await api("/api/admin", {
        method: "POST",
        body: JSON.stringify({
          action: "service-save",
          id: service?.id,
          name,
          description,
          price: Number(price),
          durationMin: Number(durationMin),
          bufferMin: bufferMin === "" ? null : Number(bufferMin),
          imageUrl,
          active,
        }),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={service ? "Edit Service" : "Add Service"}
      wide
      onClose={onClose}
    >
      {error ? <ErrorBanner message={error} /> : null}
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Name
          <input
            className="field"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Haircut"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Description
          <textarea
            className="field field-rect"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <div className="grid gap-4 md:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Price (Rp)
            <input
              className="field"
              type="number"
              min={0}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Duration (minutes)
            <input
              className="field"
              type="number"
              min={5}
              step={5}
              value={durationMin}
              onChange={(event) => setDurationMin(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Buffer (minutes)
            <input
              className="field"
              type="number"
              min={0}
              value={bufferMin}
              onChange={(event) => setBufferMin(event.target.value)}
              placeholder="Default"
            />
            <span className="font-normal" style={{ color: "var(--dim)" }}>
              Gap kept after each booking. Empty uses the default.
            </span>
          </label>
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Photo
          <select
            className="field"
            value={PHOTO_PRESETS.some((p) => p.value === imageUrl) ? imageUrl : ""}
            onChange={(event) => setImageUrl(event.target.value)}
          >
            {PHOTO_PRESETS.map((preset) => (
              <option key={preset.label} value={preset.value}>
                {preset.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Photo URL
          <input
            className="field"
            value={imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
            placeholder="https://…"
          />
        </label>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Active</span>
          <button
            type="button"
            className={`switch${active ? " on" : ""}`}
            onClick={() => setActive(!active)}
            aria-label="Toggle active"
          />
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className="btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={!name.trim() || saving}
          onClick={save}
        >
          {saving ? "Saving…" : "Save Service"}
        </button>
      </div>
    </Modal>
  );
}

/* ---------------- Staff ---------------- */

export function StaffSection() {
  const { data, reload } = useResource<{ staff: StaffDto[] }>(
    "/api/admin?resource=staff",
  );
  const [editing, setEditing] = useState<StaffDto | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<StaffDto | null>(null);

  return (
    <div>
      <SectionHeader
        title="Staff"
        subtitle="Team members and their working hours."
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => setAdding(true)}
          >
            <PlusIcon size={18} />
            Add Staff
          </button>
        }
      />
      {!data || data.staff.length === 0 ? (
        <EmptyState message="No staff yet. Add your first team member so customers can book." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.staff.map((member) => {
            const offDays = (member.hours ?? [])
              .filter((hour) => hour.off)
              .map((hour) => DAY_NAMES[hour.dayOfWeek].slice(0, 3));
            return (
              <div key={member.id} className="card p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={member.name} size={52} />
                  <div>
                    <p className="font-extrabold">{member.name}</p>
                    {member.role ? (
                      <p className="text-sm" style={{ color: "var(--dim)" }}>
                        {member.role}
                      </p>
                    ) : null}
                  </div>
                </div>
                <p className="mt-3 text-sm" style={{ color: "var(--dim)" }}>
                  {!member.active
                    ? "Inactive"
                    : offDays.length > 0
                      ? `Off on ${offDays.join(", ")}`
                      : "Works every day"}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ minHeight: 40 }}
                    onClick={() => setEditing(member)}
                  >
                    <PencilIcon size={15} />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ minHeight: 40 }}
                    onClick={() => setDeleting(member)}
                  >
                    <TrashIcon size={15} />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {adding || editing ? (
        <StaffModal
          member={editing}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
          onSaved={() => {
            setAdding(false);
            setEditing(null);
            void reload();
          }}
        />
      ) : null}
      {deleting ? (
        <Modal title="Delete Staff" onClose={() => setDeleting(null)}>
          <p className="text-sm" style={{ color: "var(--dim)" }}>
            Delete {deleting.name}? Staff with bookings are deactivated
            instead, so booking history stays intact.
          </p>
          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setDeleting(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              style={{ background: "var(--danger)" }}
              onClick={async () => {
                await api("/api/admin", {
                  method: "POST",
                  body: JSON.stringify({
                    action: "staff-delete",
                    id: deleting.id,
                  }),
                });
                setDeleting(null);
                void reload();
              }}
            >
              Delete
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function StaffModal({
  member,
  onClose,
  onSaved,
}: {
  member: StaffDto | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(member?.name ?? "");
  const [role, setRole] = useState(member?.role ?? "");
  const [active, setActive] = useState(member?.active ?? true);
  const [hours, setHours] = useState(
    [1, 2, 3, 4, 5, 6, 0].map((dayOfWeek) => {
      const existing = member?.hours?.find((h) => h.dayOfWeek === dayOfWeek);
      return {
        dayOfWeek,
        startMin: existing?.startMin ?? 9 * 60,
        endMin: existing?.endMin ?? 20 * 60,
        off: existing?.off ?? dayOfWeek === 0,
      };
    }),
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setError("");
    try {
      await api("/api/admin", {
        method: "POST",
        body: JSON.stringify({
          action: "staff-save",
          id: member?.id,
          name,
          role,
          active,
          hours,
        }),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={member ? "Edit Staff" : "Add Staff"} wide onClose={onClose}>
      {error ? <ErrorBanner message={error} /> : null}
      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Name
          <input
            className="field"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Role
          <input
            className="field"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            placeholder="Senior Barber"
          />
        </label>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm font-semibold">Active</span>
        <button
          type="button"
          className={`switch${active ? " on" : ""}`}
          onClick={() => setActive(!active)}
          aria-label="Toggle active"
        />
      </div>
      <p className="mt-5 text-sm font-extrabold">Working hours</p>
      <div className="mt-2 flex flex-col gap-2">
        {hours.map((hour, index) => (
          <div
            key={hour.dayOfWeek}
            className="flex flex-wrap items-center gap-3 rounded-2xl px-3 py-2"
            style={{ background: "var(--surface-2)" }}
          >
            <span className="w-24 text-sm font-bold">
              {DAY_NAMES[hour.dayOfWeek]}
            </span>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={hour.off}
                onChange={(event) => {
                  const next = [...hours];
                  next[index] = { ...hour, off: event.target.checked };
                  setHours(next);
                }}
                className="h-[18px] w-[18px]"
              />
              Off
            </label>
            <input
              type="time"
              className="field"
              style={{ width: 130, minHeight: 40 }}
              value={formatTime(hour.startMin)}
              disabled={hour.off}
              onChange={(event) => {
                const next = [...hours];
                next[index] = { ...hour, startMin: timeToMin(event.target.value) };
                setHours(next);
              }}
              aria-label={`${DAY_NAMES[hour.dayOfWeek]} start`}
            />
            <span style={{ color: "var(--dim)" }}>to</span>
            <input
              type="time"
              className="field"
              style={{ width: 130, minHeight: 40 }}
              value={formatTime(hour.endMin)}
              disabled={hour.off}
              onChange={(event) => {
                const next = [...hours];
                next[index] = { ...hour, endMin: timeToMin(event.target.value) };
                setHours(next);
              }}
              aria-label={`${DAY_NAMES[hour.dayOfWeek]} end`}
            />
          </div>
        ))}
      </div>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className="btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={!name.trim() || saving}
          onClick={save}
        >
          {saving ? "Saving…" : "Save Staff"}
        </button>
      </div>
    </Modal>
  );
}

/* ---------------- Customers ---------------- */

interface CustomerRow {
  name: string;
  whatsapp: string;
  total: number;
  completed: number;
  spent: number;
  lastDate: string;
}

export function CustomersSection() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data } = useResource<{
    customers: CustomerRow[];
    totalPages: number;
  }>(
    `/api/admin?resource=customers&page=${page}&search=${encodeURIComponent(search)}`,
  );

  return (
    <div>
      <SectionHeader
        title="Customers"
        subtitle="Summarised from bookings, grouped by WhatsApp number."
      />
      <div className="relative mb-4 max-w-md">
        <span
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
          style={{ color: "var(--dim)" }}
        >
          <SearchIcon size={18} />
        </span>
        <input
          className="field"
          style={{ paddingLeft: 44 }}
          placeholder="Search name or number"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          aria-label="Search customers"
        />
      </div>
      {!data || data.customers.length === 0 ? (
        <EmptyState message="No customers yet. They appear here after the first booking." />
      ) : (
        <div className="flex flex-col gap-3">
          {data.customers.map((customer) => (
            <div
              key={customer.whatsapp}
              className="card flex flex-wrap items-center gap-4 p-4"
            >
              <Avatar name={customer.name} size={48} />
              <div className="min-w-40 flex-1">
                <p className="font-extrabold">{customer.name}</p>
                <p className="text-sm" style={{ color: "var(--dim)" }}>
                  {customer.whatsapp} · last {formatDateShort(customer.lastDate)}
                </p>
              </div>
              <div className="hidden text-right text-sm md:block">
                <p>
                  <strong>{customer.completed}</strong> completed ·{" "}
                  {customer.total} bookings
                </p>
                <p
                  className="font-extrabold"
                  style={{ color: "var(--accent-strong)" }}
                >
                  {formatRupiah(customer.spent)}
                </p>
              </div>
              <a
                href={whatsappLink(customer.whatsapp)}
                target="_blank"
                rel="noreferrer"
                className="btn-ghost"
                style={{ minHeight: 40 }}
              >
                <MessageCircleIcon size={16} />
                WhatsApp
              </a>
            </div>
          ))}
        </div>
      )}
      {data ? (
        <Pagination page={page} totalPages={data.totalPages} onPage={setPage} />
      ) : null}
    </div>
  );
}

/* ---------------- Reports ---------------- */

interface ReportData {
  from: string;
  to: string;
  stats: {
    total: number;
    completed: number;
    cancelled: number;
    noShow: number;
    revenue: number;
  };
  perDay: { date: string; count: number }[];
  perService: { name: string; count: number; revenue: number }[];
  perStaff: { name: string; count: number; revenue: number }[];
  bookings: BookingDto[];
}

export function ReportsSection() {
  const [period, setPeriod] = useState("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const query =
    period === "custom" && from && to
      ? `period=custom&from=${from}&to=${to}`
      : `period=${period}`;
  const { data } = useResource<ReportData>(
    `/api/admin?resource=reports&${query}`,
  );

  function downloadCsv() {
    if (!data) return;
    const header =
      "Code,Date,Time,Customer,WhatsApp,Service,Staff,Price,Status,Source,Notes";
    const escape = (value: string) =>
      `"${value.replace(/"/g, '""')}"`;
    const rows = data.bookings.map((booking) =>
      [
        booking.code,
        booking.date,
        formatTime(booking.startMin),
        escape(booking.customerName),
        booking.whatsapp,
        escape(booking.service.name),
        escape(booking.staff.name),
        String(booking.price),
        booking.status,
        booking.source,
        escape(booking.notes),
      ].join(","),
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reservaku-report-${data.from}-to-${data.to}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const periods = [
    { key: "today", label: "Today" },
    { key: "7days", label: "7 Days" },
    { key: "month", label: "This Month" },
    { key: "custom", label: "Pick Dates" },
  ];
  const maxCount = Math.max(1, ...(data?.perDay.map((d) => d.count) ?? [1]));

  return (
    <div>
      <SectionHeader
        title="Reports"
        subtitle="Bookings and revenue for the selected period."
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={downloadCsv}
            disabled={!data}
          >
            <DownloadIcon size={18} />
            Download CSV
          </button>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <div className="pill-nav">
          {periods.map((item) => (
            <button
              key={item.key}
              type="button"
              className={period === item.key ? "active" : undefined}
              onClick={() => setPeriod(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
        {period === "custom" ? (
          <>
            <input
              type="date"
              className="field"
              style={{ width: 170 }}
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              aria-label="From date"
            />
            <input
              type="date"
              className="field"
              style={{ width: 170 }}
              value={to}
              onChange={(event) => setTo(event.target.value)}
              aria-label="To date"
            />
          </>
        ) : null}
        {data ? (
          <span className="text-sm" style={{ color: "var(--dim)" }}>
            {formatDateShort(data.from)} to {formatDateShort(data.to)}
          </span>
        ) : null}
      </div>

      {data ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard label="Total bookings" value={String(data.stats.total)} />
            <StatCard label="Completed" value={String(data.stats.completed)} />
            <StatCard label="Cancelled" value={String(data.stats.cancelled)} />
            <StatCard label="No-show" value={String(data.stats.noShow)} />
            <StatCard
              label="Revenue"
              value={formatRupiah(data.stats.revenue)}
            />
          </div>

          <div className="card mt-5 p-5">
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <TrendingUpIcon size={20} />
              Bookings per Day
            </h2>
            <div className="no-scrollbar mt-4 flex items-end gap-1.5 overflow-x-auto pb-1">
              {data.perDay.map((day) => (
                <div
                  key={day.date}
                  className="flex min-w-8 flex-1 flex-col items-center gap-1"
                >
                  <span className="text-xs font-bold">{day.count}</span>
                  <div
                    className="w-full max-w-10 rounded-t-xl"
                    style={{
                      height: Math.max(6, (day.count / maxCount) * 120),
                      background: "var(--accent)",
                    }}
                  />
                  <span className="text-[10px]" style={{ color: "var(--dim)" }}>
                    {day.date.slice(8)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="text-lg font-extrabold">By Service</h2>
              <ReportRows rows={data.perService} />
            </div>
            <div className="card p-5">
              <h2 className="text-lg font-extrabold">By Staff</h2>
              <ReportRows rows={data.perStaff} withAvatar />
            </div>
          </div>
        </>
      ) : (
        <p className="mt-5 text-sm" style={{ color: "var(--dim)" }}>
          Loading report…
        </p>
      )}
    </div>
  );
}

function ReportRows({
  rows,
  withAvatar,
}: {
  rows: { name: string; count: number; revenue: number }[];
  withAvatar?: boolean;
}) {
  if (rows.length === 0) {
    return (
      <p className="mt-3 text-sm" style={{ color: "var(--dim)" }}>
        No bookings in this period.
      </p>
    );
  }
  return (
    <ul className="mt-3 flex flex-col gap-3">
      {rows.map((row) => (
        <li key={row.name} className="flex items-center gap-3">
          {withAvatar ? <Avatar name={row.name} size={36} /> : null}
          <div className="flex-1">
            <p className="font-bold">{row.name}</p>
            <p className="text-sm" style={{ color: "var(--dim)" }}>
              {row.count} booking{row.count === 1 ? "" : "s"}
            </p>
          </div>
          <span
            className="font-extrabold"
            style={{ color: "var(--accent-strong)" }}
          >
            {formatRupiah(row.revenue)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-5">
      <p className="text-sm" style={{ color: "var(--dim)" }}>
        {label}
      </p>
      <p className="mt-1 text-xl font-extrabold md:text-2xl">{value}</p>
    </div>
  );
}

/* ---------------- Settings ---------------- */

interface SettingsData {
  settings: SettingsDto;
  hours: OpeningHourDto[];
  username: string;
  usingDefaultPassword: boolean;
}

export function SettingsSection({
  onSettingsSaved,
}: {
  onSettingsSaved: (settings: SettingsDto) => void;
}) {
  const { data, reload } = useResource<SettingsData>(
    "/api/admin?resource=settings",
  );
  if (!data) {
    return (
      <p className="text-sm" style={{ color: "var(--dim)" }}>
        Loading settings…
      </p>
    );
  }
  return (
    <SettingsForm
      key={JSON.stringify(data.settings)}
      data={data}
      onSaved={(settings) => {
        onSettingsSaved(settings);
        void reload();
      }}
    />
  );
}

function SettingsForm({
  data,
  onSaved,
}: {
  data: SettingsData;
  onSaved: (settings: SettingsDto) => void;
}) {
  const [form, setForm] = useState<SettingsDto>(data.settings);
  const [hours, setHours] = useState<OpeningHourDto[]>(
    [1, 2, 3, 4, 5, 6, 0].map(
      (dayOfWeek) =>
        data.hours.find((h) => h.dayOfWeek === dayOfWeek) ?? {
          dayOfWeek,
          openMin: 540,
          closeMin: 1200,
          closed: dayOfWeek === 0,
        },
    ),
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const { dark, toggle } = useDarkMode();

  const set = <K extends keyof SettingsDto>(key: K, value: SettingsDto[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  async function save() {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = await api<{ settings: SettingsDto }>("/api/admin", {
        method: "POST",
        body: JSON.stringify({ action: "settings-save", ...form, hours }),
      });
      setMessage("Settings saved. The customer site is updated.");
      onSaved(result.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function changePassword() {
    setError("");
    setMessage("");
    try {
      await api("/api/admin", {
        method: "POST",
        body: JSON.stringify({
          action: "password-change",
          currentPassword,
          newPassword,
        }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Password changed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password change failed.");
    }
  }

  return (
    <div>
      <SectionHeader
        title="Settings"
        subtitle="Business profile shown on the customer site."
      />
      {message ? (
        <p
          className="mb-4 rounded-2xl px-4 py-3 text-sm font-semibold"
          style={{ background: "var(--ok-bg)", color: "var(--ok-text)" }}
        >
          {message}
        </p>
      ) : null}
      {error ? <ErrorBanner message={error} /> : null}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5 sm:p-6">
          <h2 className="text-lg font-extrabold">Business Profile</h2>
          <div className="mt-4 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Business name
              <input
                className="field"
                value={form.businessName}
                onChange={(event) => set("businessName", event.target.value)}
              />
              <span className="font-normal" style={{ color: "var(--dim)" }}>
                Shown in the header and hero of the customer site.
              </span>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Logo initials
              <input
                className="field"
                value={form.logoInitial}
                maxLength={2}
                onChange={(event) => set("logoInitial", event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Description
              <textarea
                className="field field-rect"
                rows={3}
                value={form.description}
                onChange={(event) => set("description", event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Address
              <input
                className="field"
                value={form.address}
                onChange={(event) => set("address", event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              WhatsApp number
              <input
                className="field"
                value={form.whatsapp}
                onChange={(event) => set("whatsapp", event.target.value)}
                placeholder="08xx-xxxx-xxxx"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Cover photo URL
              <input
                className="field"
                value={form.coverImageUrl}
                onChange={(event) => set("coverImageUrl", event.target.value)}
                placeholder="https://…"
              />
            </label>
          </div>

          <h3 className="mt-6 text-base font-extrabold">Opening Hours</h3>
          <div className="mt-2 flex flex-col gap-2">
            {hours.map((hour, index) => (
              <div
                key={hour.dayOfWeek}
                className="flex flex-wrap items-center gap-3 rounded-2xl px-3 py-2"
                style={{ background: "var(--surface-2)" }}
              >
                <span className="w-24 text-sm font-bold">
                  {DAY_NAMES[hour.dayOfWeek]}
                </span>
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={hour.closed}
                    onChange={(event) => {
                      const next = [...hours];
                      next[index] = { ...hour, closed: event.target.checked };
                      setHours(next);
                    }}
                    className="h-[18px] w-[18px]"
                  />
                  Closed
                </label>
                <input
                  type="time"
                  className="field"
                  style={{ width: 130, minHeight: 40 }}
                  value={formatTime(hour.openMin)}
                  disabled={hour.closed}
                  onChange={(event) => {
                    const next = [...hours];
                    next[index] = {
                      ...hour,
                      openMin: timeToMin(event.target.value),
                    };
                    setHours(next);
                  }}
                  aria-label={`${DAY_NAMES[hour.dayOfWeek]} open`}
                />
                <span style={{ color: "var(--dim)" }}>to</span>
                <input
                  type="time"
                  className="field"
                  style={{ width: 130, minHeight: 40 }}
                  value={formatTime(hour.closeMin)}
                  disabled={hour.closed}
                  onChange={(event) => {
                    const next = [...hours];
                    next[index] = {
                      ...hour,
                      closeMin: timeToMin(event.target.value),
                    };
                    setHours(next);
                  }}
                  aria-label={`${DAY_NAMES[hour.dayOfWeek]} close`}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="card p-5 sm:p-6">
            <h2 className="text-lg font-extrabold">Booking Rules</h2>
            <div className="mt-4 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5 text-sm font-semibold">
                Minimum notice (minutes)
                <input
                  className="field"
                  type="number"
                  min={0}
                  step={15}
                  value={form.minLeadMin}
                  onChange={(event) =>
                    set("minLeadMin", Number(event.target.value))
                  }
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">
                Bookings open up to (days ahead)
                <input
                  className="field"
                  type="number"
                  min={1}
                  max={90}
                  value={form.maxAdvanceDays}
                  onChange={(event) =>
                    set("maxAdvanceDays", Number(event.target.value))
                  }
                />
              </label>
              <div className="grid gap-4 md:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-semibold">
                  Default buffer (minutes)
                  <input
                    className="field"
                    type="number"
                    min={0}
                    value={form.bufferMin}
                    onChange={(event) =>
                      set("bufferMin", Number(event.target.value))
                    }
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">
                  Slot interval (minutes)
                  <input
                    className="field"
                    type="number"
                    min={5}
                    step={5}
                    value={form.slotIntervalMin}
                    onChange={(event) =>
                      set("slotIntervalMin", Number(event.target.value))
                    }
                  />
                </label>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">
                  Customers can cancel online
                </span>
                <button
                  type="button"
                  className={`switch${form.allowCancel ? " on" : ""}`}
                  onClick={() => set("allowCancel", !form.allowCancel)}
                  aria-label="Toggle online cancellation"
                />
              </div>
              <button
                type="button"
                className="btn-primary w-full"
                disabled={saving}
                onClick={save}
              >
                {saving ? "Saving…" : "Save Settings"}
              </button>
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <h2 className="text-lg font-extrabold">Appearance</h2>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm font-semibold">Dark mode</span>
              <span className="flex items-center gap-3">
                <button
                  type="button"
                  className={`switch${dark ? " on" : ""}`}
                  onClick={toggle}
                  aria-label="Toggle dark mode"
                />
                <ThemeToggle />
              </span>
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <h2 className="text-lg font-extrabold">Admin Account</h2>
            <p className="mt-2 text-sm" style={{ color: "var(--dim)" }}>
              Username: <strong>{data.username}</strong>
            </p>
            {data.usingDefaultPassword ? (
              <p
                className="mt-3 rounded-2xl px-4 py-3 text-sm font-semibold"
                style={{
                  background: "var(--warn-bg)",
                  color: "var(--warn-text)",
                }}
              >
                You are still using the default password. Change it below.
              </p>
            ) : null}
            <div className="mt-4 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5 text-sm font-semibold">
                Current password
                <input
                  className="field"
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  autoComplete="current-password"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">
                New password
                <input
                  className="field"
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                />
              </label>
              <button
                type="button"
                className="btn-ghost"
                disabled={!currentPassword || newPassword.length < 6}
                onClick={changePassword}
              >
                Change Password
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <p
      className="mb-4 rounded-2xl px-4 py-3 text-sm font-semibold"
      style={{ background: "var(--bad-bg)", color: "var(--bad-text)" }}
    >
      {message}
    </p>
  );
}
