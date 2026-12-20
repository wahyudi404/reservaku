"use client";

import { useCallback, useEffect, useState } from "react";
import type { BookingDto, SettingsDto } from "@/lib/types";
import {
  DateStrip,
  SlotPicker,
  StatusBadge,
  api,
  type SlotDto,
} from "@/components/ui";
import {
  CalendarDaysIcon,
  MessageCircleIcon,
  SearchIcon,
} from "@/components/icons";
import {
  formatDateLong,
  formatRupiah,
  formatTime,
  todayKey,
  whatsappLink,
} from "@/lib/format";

export function MyBookingsClient({ settings }: { settings: SettingsDto }) {
  const [code, setCode] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [booking, setBooking] = useState<BookingDto | null>(null);
  const [allowCancel, setAllowCancel] = useState(true);
  const [maxAdvanceDays, setMaxAdvanceDays] = useState(30);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [date, setDate] = useState(todayKey());
  const [startMin, setStartMin] = useState<number | null>(null);
  const [slots, setSlots] = useState<SlotDto[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  useEffect(() => {
    try {
      const last = localStorage.getItem("reservaku-last-booking");
      if (last) {
        const parsed = JSON.parse(last) as { code: string; whatsapp: string };
        // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with browser/server state
        setCode(parsed.code ?? "");
        setWhatsapp(parsed.whatsapp ?? "");
      }
    } catch {}
  }, []);

  async function lookup(event?: React.FormEvent) {
    event?.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const data = await api<{
        booking: BookingDto;
        allowCancel: boolean;
        maxAdvanceDays: number;
      }>("/api/my-booking", {
        method: "POST",
        body: JSON.stringify({ action: "lookup", code, whatsapp }),
      });
      setBooking(data.booking);
      setAllowCancel(data.allowCancel);
      setMaxAdvanceDays(data.maxAdvanceDays);
      setConfirmingCancel(false);
      setRescheduling(false);
    } catch (err) {
      setBooking(null);
      setError(err instanceof Error ? err.message : "Booking not found.");
    } finally {
      setLoading(false);
    }
  }

  const loadSlots = useCallback(async () => {
    if (!booking) return;
    setSlotsLoading(true);
    try {
      const data = await api<{ slots: SlotDto[] }>(
        `/api/slots?serviceId=${booking.serviceId}&staffId=${booking.staffId}&date=${date}&excludeBookingId=${booking.id}`,
      );
      setSlots(data.slots);
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  }, [booking, date]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with browser/server state
    if (rescheduling) void loadSlots();
  }, [rescheduling, loadSlots]);

  async function cancel() {
    setLoading(true);
    setError("");
    try {
      const data = await api<{ booking: BookingDto }>("/api/my-booking", {
        method: "POST",
        body: JSON.stringify({ action: "cancel", code, whatsapp }),
      });
      setBooking(data.booking);
      setConfirmingCancel(false);
      setMessage("Your booking has been cancelled.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancel failed.");
    } finally {
      setLoading(false);
    }
  }

  async function saveReschedule() {
    if (startMin === null) return;
    setLoading(true);
    setError("");
    try {
      const data = await api<{ booking: BookingDto }>("/api/my-booking", {
        method: "POST",
        body: JSON.stringify({
          action: "reschedule",
          code,
          whatsapp,
          date,
          startMin,
        }),
      });
      setBooking(data.booking);
      setRescheduling(false);
      setStartMin(null);
      setMessage("Your booking has been moved to the new time.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reschedule failed.");
    } finally {
      setLoading(false);
    }
  }

  const upcoming =
    booking !== null &&
    (booking.status === "PENDING" || booking.status === "CONFIRMED") &&
    booking.date >= todayKey();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-extrabold md:text-3xl">My Bookings</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
        Enter your booking code and WhatsApp number to view, move, or cancel
        your booking.
      </p>

      <form
        onSubmit={lookup}
        className="card mt-5 grid gap-3 p-5 md:grid-cols-[1fr_1fr_auto]"
      >
        <input
          className="field uppercase"
          placeholder="Booking code, e.g. RSV-ABC123"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          aria-label="Booking code"
          required
        />
        <input
          className="field"
          placeholder="WhatsApp number"
          value={whatsapp}
          onChange={(event) => setWhatsapp(event.target.value)}
          inputMode="tel"
          aria-label="WhatsApp number"
          required
        />
        <button type="submit" className="btn-primary" disabled={loading}>
          <SearchIcon size={18} />
          {loading ? "Searching…" : "Find Booking"}
        </button>
      </form>

      {message ? (
        <p
          className="mt-4 rounded-2xl px-4 py-3 text-sm font-semibold"
          style={{ background: "var(--ok-bg)", color: "var(--ok-text)" }}
        >
          {message}
        </p>
      ) : null}
      {error ? (
        <p
          className="mt-4 rounded-2xl px-4 py-3 text-sm font-semibold"
          style={{ background: "var(--bad-bg)", color: "var(--bad-text)" }}
        >
          {error}
        </p>
      ) : null}

      {booking ? (
        <div className="card mt-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p
                className="text-xl font-extrabold tracking-widest"
                style={{ color: "var(--accent-strong)" }}
              >
                {booking.code}
              </p>
              <p className="text-lg font-extrabold">{booking.service.name}</p>
            </div>
            <StatusBadge status={booking.status} />
          </div>
          <dl className="mt-4 flex flex-col gap-2 text-sm">
            <Row label="Staff" value={booking.staff.name} />
            <Row
              label="Schedule"
              value={`${formatDateLong(booking.date)}, ${formatTime(booking.startMin)} to ${formatTime(booking.endMin)}`}
            />
            <Row label="Name" value={booking.customerName} />
            <Row
              label="Pay at venue"
              value={formatRupiah(booking.price)}
              accent
            />
            {booking.notes ? <Row label="Notes" value={booking.notes} /> : null}
          </dl>

          {upcoming && !rescheduling && !confirmingCancel ? (
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setRescheduling(true);
                  setDate(booking.date >= todayKey() ? booking.date : todayKey());
                }}
              >
                <CalendarDaysIcon size={18} />
                Reschedule
              </button>
              {allowCancel ? (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setConfirmingCancel(true)}
                >
                  Cancel Booking
                </button>
              ) : settings.whatsapp ? (
                <a
                  href={whatsappLink(
                    settings.whatsapp,
                    `Hello, I want to cancel booking ${booking.code}.`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost"
                >
                  <MessageCircleIcon size={18} />
                  Cancel via WhatsApp
                </a>
              ) : null}
            </div>
          ) : null}

          {confirmingCancel ? (
            <div
              className="mt-5 rounded-3xl p-4"
              style={{ background: "var(--bad-bg)", color: "var(--bad-text)" }}
            >
              <p className="font-bold">Cancel this booking?</p>
              <p className="mt-1 text-sm">
                The time slot will be released for other customers.
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="btn-primary"
                  style={{ background: "var(--danger)" }}
                  disabled={loading}
                  onClick={cancel}
                >
                  Yes, Cancel
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setConfirmingCancel(false)}
                >
                  Keep Booking
                </button>
              </div>
            </div>
          ) : null}

          {rescheduling ? (
            <div
              className="mt-5 border-t pt-5"
              style={{ borderColor: "var(--border)" }}
            >
              <p className="font-extrabold">Pick a new time</p>
              <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
                With {booking.staff.name}, same service.
              </p>
              <div className="mt-3">
                <DateStrip
                  value={date}
                  maxAdvanceDays={maxAdvanceDays}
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
                  loading={slotsLoading}
                  value={startMin}
                  onChange={setStartMin}
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="btn-primary"
                  disabled={startMin === null || loading}
                  onClick={saveReschedule}
                >
                  Save New Time
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setRescheduling(false)}
                >
                  Back
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Row({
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
