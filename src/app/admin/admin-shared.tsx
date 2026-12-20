"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  BookingDto,
  BookingStatus,
  ServiceDto,
  SettingsDto,
  StaffDto,
} from "@/lib/types";
import { STATUS_LABELS } from "@/lib/types";
import {
  DateStrip,
  Modal,
  SlotPicker,
  StatusBadge,
  api,
  type SlotDto,
} from "@/components/ui";
import { MessageCircleIcon } from "@/components/icons";
import {
  formatDateLong,
  formatDateShort,
  formatDuration,
  formatRupiah,
  formatTime,
  todayKey,
  whatsappLink,
} from "@/lib/format";

export function useResource<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api<T>(url));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load.");
    } finally {
      setLoading(false);
    }
  }, [url]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void reload();
  }, [reload]);
  return { data, error, loading, reload, setData };
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold md:text-3xl">{title}</h1>
        {subtitle ? (
          <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
            {subtitle}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function BookingRow({
  booking,
  onChanged,
}: {
  booking: BookingDto;
  onChanged: () => void;
}) {
  const [rescheduling, setRescheduling] = useState(false);
  const canMove =
    booking.status === "PENDING" || booking.status === "CONFIRMED";

  async function changeStatus(status: BookingStatus) {
    await api("/api/admin", {
      method: "POST",
      body: JSON.stringify({ action: "booking-status", id: booking.id, status }),
    });
    onChanged();
  }

  return (
    <div className="card flex flex-wrap items-center gap-4 p-4">
      <div
        className="rounded-2xl px-3 py-2 text-center"
        style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
      >
        <p className="text-base leading-tight font-extrabold">
          {formatTime(booking.startMin)}
        </p>
        <p className="text-[11px]">to {formatTime(booking.endMin)}</p>
      </div>
      <div className="min-w-44 flex-1">
        <p className="font-extrabold">{booking.customerName}</p>
        <p className="text-sm" style={{ color: "var(--dim)" }}>
          {booking.service.name} · {booking.staff.name}
        </p>
        <p className="text-sm" style={{ color: "var(--dim)" }}>
          {formatDateShort(booking.date)} · {booking.code} ·{" "}
          {booking.source === "manual" ? "Manual" : "Online"} ·{" "}
          {formatRupiah(booking.price)}
        </p>
        {booking.notes ? (
          <p className="text-sm italic" style={{ color: "var(--dim)" }}>
            {booking.notes}
          </p>
        ) : null}
      </div>
      <StatusBadge status={booking.status} />
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="field"
          style={{ width: "auto", minHeight: 40, padding: "0.45rem 1rem" }}
          value={booking.status}
          onChange={(event) => void changeStatus(event.target.value as BookingStatus)}
          aria-label="Change status"
        >
          {(Object.keys(STATUS_LABELS) as BookingStatus[]).map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
        {canMove ? (
          <button
            type="button"
            className="btn-ghost"
            style={{ minHeight: 40 }}
            onClick={() => setRescheduling(true)}
          >
            Reschedule
          </button>
        ) : null}
        <a
          href={whatsappLink(
            booking.whatsapp,
            `Hello ${booking.customerName}, about your booking ${booking.code} at ${formatTime(booking.startMin)}.`,
          )}
          target="_blank"
          rel="noreferrer"
          className="btn-ghost"
          style={{ minHeight: 40 }}
        >
          <MessageCircleIcon size={16} />
          WhatsApp
        </a>
      </div>
      {rescheduling ? (
        <RescheduleModal
          booking={booking}
          onClose={() => setRescheduling(false)}
          onSaved={() => {
            setRescheduling(false);
            onChanged();
          }}
        />
      ) : null}
    </div>
  );
}

export function RescheduleModal({
  booking,
  onClose,
  onSaved,
}: {
  booking: BookingDto;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [date, setDate] = useState(
    booking.date >= todayKey() ? booking.date : todayKey(),
  );
  const [startMin, setStartMin] = useState<number | null>(null);
  const [slots, setSlots] = useState<SlotDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with browser/server state
    setLoading(true);
    api<{ slots: SlotDto[] }>(
      `/api/slots?serviceId=${booking.serviceId}&staffId=${booking.staffId}&date=${date}&excludeBookingId=${booking.id}`,
    )
      .then((data) => setSlots(data.slots))
      .catch(() => setSlots([]))
      .finally(() => setLoading(false));
  }, [booking, date]);

  async function save() {
    if (startMin === null) return;
    setSaving(true);
    setError("");
    try {
      await api("/api/admin", {
        method: "POST",
        body: JSON.stringify({
          action: "booking-reschedule",
          id: booking.id,
          date,
          startMin,
        }),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reschedule failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Reschedule Booking" wide onClose={onClose}>
      <p className="text-sm" style={{ color: "var(--dim)" }}>
        {booking.customerName} · {booking.service.name} · {booking.staff.name}
      </p>
      {error ? (
        <p
          className="mt-3 rounded-2xl px-4 py-3 text-sm font-semibold"
          style={{ background: "var(--bad-bg)", color: "var(--bad-text)" }}
        >
          {error}
        </p>
      ) : null}
      <div className="mt-4">
        <DateStrip
          value={date}
          maxAdvanceDays={30}
          onChange={(next) => {
            setDate(next);
            setStartMin(null);
          }}
        />
      </div>
      <p className="mt-3 font-bold">{formatDateLong(date)}</p>
      <div className="mt-2">
        <SlotPicker
          slots={slots}
          loading={loading}
          value={startMin}
          onChange={setStartMin}
        />
      </div>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className="btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={startMin === null || saving}
          onClick={save}
        >
          {saving ? "Saving…" : "Save New Time"}
        </button>
      </div>
    </Modal>
  );
}

export function ManualBookingModal({
  settings,
  services,
  staff,
  onClose,
  onSaved,
}: {
  settings: SettingsDto;
  services: ServiceDto[];
  staff: StaffDto[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [serviceId, setServiceId] = useState(services[0]?.id ?? 0);
  const [staffId, setStaffId] = useState<number | null>(null);
  const [date, setDate] = useState(todayKey());
  const [startMin, setStartMin] = useState<number | null>(null);
  const [slots, setSlots] = useState<SlotDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!serviceId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with browser/server state
    setLoading(true);
    api<{ slots: SlotDto[] }>(
      `/api/slots?serviceId=${serviceId}&staffId=${staffId ?? "any"}&date=${date}`,
    )
      .then((data) => setSlots(data.slots))
      .catch(() => setSlots([]))
      .finally(() => setLoading(false));
  }, [serviceId, staffId, date]);

  async function save() {
    if (startMin === null) return;
    setSaving(true);
    setError("");
    try {
      await api("/api/admin", {
        method: "POST",
        body: JSON.stringify({
          action: "booking-manual",
          serviceId,
          staffId,
          date,
          startMin,
          customerName: name,
          whatsapp,
          notes,
        }),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Manual Booking" wide onClose={onClose}>
      {error ? (
        <p
          className="mb-4 rounded-2xl px-4 py-3 text-sm font-semibold"
          style={{ background: "var(--bad-bg)", color: "var(--bad-text)" }}
        >
          {error}
        </p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Service
          <select
            className="field"
            value={serviceId}
            onChange={(event) => {
              setServiceId(Number(event.target.value));
              setStartMin(null);
            }}
          >
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} · {formatDuration(service.durationMin)} ·{" "}
                {formatRupiah(service.price)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Staff
          <select
            className="field"
            value={staffId ?? ""}
            onChange={(event) => {
              setStaffId(event.target.value ? Number(event.target.value) : null);
              setStartMin(null);
            }}
          >
            <option value="">Anyone</option>
            {staff
              .filter((member) => member.active)
              .map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
          </select>
        </label>
      </div>
      <p className="mt-4 text-sm font-semibold">Date</p>
      <DateStrip
        value={date}
        maxAdvanceDays={settings.maxAdvanceDays}
        onChange={(next) => {
          setDate(next);
          setStartMin(null);
        }}
      />
      <p className="mt-3 text-sm font-semibold">
        Time · {formatDateLong(date)}
      </p>
      <div className="mt-2">
        <SlotPicker
          slots={slots}
          loading={loading}
          value={startMin}
          onChange={setStartMin}
        />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Customer name
          <input
            className="field"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Customer name"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          WhatsApp number
          <input
            className="field"
            value={whatsapp}
            onChange={(event) => setWhatsapp(event.target.value)}
            placeholder="08xx-xxxx-xxxx"
            inputMode="tel"
          />
        </label>
      </div>
      <label className="mt-4 flex flex-col gap-1.5 text-sm font-semibold">
        Notes (optional)
        <textarea
          className="field field-rect"
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className="btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={startMin === null || !name.trim() || !whatsapp.trim() || saving}
          onClick={save}
        >
          {saving ? "Saving…" : "Save Booking"}
        </button>
      </div>
    </Modal>
  );
}
