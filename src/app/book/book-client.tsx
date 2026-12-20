"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type {
  BookingDto,
  ServiceDto,
  SettingsDto,
  StaffDto,
} from "@/lib/types";
import {
  Avatar,
  DateStrip,
  SlotPicker,
  api,
  type SlotDto,
} from "@/components/ui";
import {
  CalendarCheckIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  MessageCircleIcon,
  ScissorsIcon,
  TicketIcon,
  UsersIcon,
} from "@/components/icons";
import {
  formatDateLong,
  formatDuration,
  formatRupiah,
  formatTime,
  todayKey,
  whatsappLink,
} from "@/lib/format";

const STEPS = ["Service", "Staff", "Date and Time", "Your Details"];

export function BookClient({
  settings,
  services,
  staff,
}: {
  settings: SettingsDto;
  services: ServiceDto[];
  staff: StaffDto[];
}) {
  const searchParams = useSearchParams();
  const preselected = Number(searchParams.get("service"));
  const [step, setStep] = useState(
    services.some((s) => s.id === preselected) ? 1 : 0,
  );
  const [serviceId, setServiceId] = useState<number | null>(
    services.some((s) => s.id === preselected) ? preselected : null,
  );
  const [staffId, setStaffId] = useState<number | null>(null);
  const [anyone, setAnyone] = useState(true);
  const [date, setDate] = useState(todayKey());
  const [startMin, setStartMin] = useState<number | null>(null);
  const [slots, setSlots] = useState<SlotDto[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<BookingDto | null>(null);

  const service = services.find((s) => s.id === serviceId) ?? null;
  const member = staff.find((s) => s.id === staffId) ?? null;

  const loadSlots = useCallback(async () => {
    if (!serviceId) return;
    setSlotsLoading(true);
    try {
      const data = await api<{ slots: SlotDto[] }>(
        `/api/slots?serviceId=${serviceId}&staffId=${anyone ? "any" : staffId}&date=${date}`,
      );
      setSlots(data.slots);
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  }, [serviceId, staffId, anyone, date]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with browser/server state
    if (step === 2) void loadSlots();
  }, [step, loadSlots]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with browser/server state
    setStartMin(null);
  }, [date, serviceId, staffId, anyone]);

  async function submit() {
    if (!serviceId || startMin === null) return;
    setSubmitting(true);
    setError("");
    try {
      const data = await api<{ booking: BookingDto }>("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          serviceId,
          staffId: anyone ? null : staffId,
          date,
          startMin,
          customerName: name,
          whatsapp,
          notes,
        }),
      });
      setConfirmed(data.booking);
      try {
        localStorage.setItem(
          "reservaku-last-booking",
          JSON.stringify({ code: data.booking.code, whatsapp }),
        );
      } catch {}
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmed) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="card p-6 text-center sm:p-8">
          <span
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
            style={{ background: "var(--ok-bg)", color: "var(--ok-text)" }}
          >
            <CheckCircleIcon size={34} />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold">Booking received</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
            Save your booking code. The business will confirm your booking
            shortly.
          </p>
          <p
            className="mx-auto mt-4 w-fit rounded-2xl px-6 py-3 text-2xl font-extrabold tracking-widest"
            style={{
              background: "var(--accent-soft)",
              color: "var(--accent-strong)",
            }}
          >
            {confirmed.code}
          </p>
          <dl
            className="mt-5 flex flex-col gap-2 rounded-3xl p-4 text-left text-sm"
            style={{ background: "var(--surface-2)" }}
          >
            <Row label="Service" value={confirmed.service.name} />
            <Row label="Staff" value={confirmed.staff.name} />
            <Row
              label="Schedule"
              value={`${formatDateLong(confirmed.date)} at ${formatTime(confirmed.startMin)}`}
            />
            <Row label="Name" value={confirmed.customerName} />
            <Row
              label="Pay at venue"
              value={formatRupiah(confirmed.price)}
              accent
            />
          </dl>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/my-bookings" className="btn-primary">
              <TicketIcon size={18} />
              View My Booking
            </Link>
            {settings.whatsapp ? (
              <a
                href={whatsappLink(
                  settings.whatsapp,
                  `Hello, I just booked with code ${confirmed.code}.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="btn-ghost"
              >
                <MessageCircleIcon size={18} />
                Chat on WhatsApp
              </a>
            ) : null}
            <Link href="/" className="btn-ghost">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const canContinue =
    (step === 0 && serviceId !== null) ||
    step === 1 ||
    (step === 2 && startMin !== null) ||
    (step === 3 && name.trim() !== "" && whatsapp.trim() !== "");

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/" className="btn-ghost" style={{ minHeight: 40 }}>
        <ChevronLeftIcon size={16} />
        Back
      </Link>
      <h1 className="mt-4 text-2xl font-extrabold md:text-3xl">
        Book at {settings.businessName}
      </h1>

      <ol className="mt-4 flex flex-wrap gap-2">
        {STEPS.map((label, index) => {
          const state =
            index === step ? "active" : index < step ? "done" : "todo";
          return (
            <li
              key={label}
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-bold"
              style={{
                borderColor:
                  state === "todo" ? "var(--border)" : "var(--accent)",
                background:
                  state === "active" ? "var(--accent-soft)" : "var(--surface)",
                color:
                  state === "todo" ? "var(--dim)" : "var(--accent-strong)",
              }}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full text-[11px]"
                style={{
                  background:
                    state === "todo" ? "var(--neutral-bg)" : "var(--btn-bg)",
                  color:
                    state === "todo" ? "var(--dim)" : "var(--btn-text)",
                }}
              >
                {index + 1}
              </span>
              {label}
            </li>
          );
        })}
      </ol>

      <div className="card mt-5 p-5 sm:p-6">
        {error ? (
          <p
            className="mb-4 rounded-2xl px-4 py-3 text-sm font-semibold"
            style={{ background: "var(--bad-bg)", color: "var(--bad-text)" }}
          >
            {error}
          </p>
        ) : null}

        {step === 0 && (
          <>
            <h2 className="text-lg font-extrabold">Choose a service</h2>
            {services.length === 0 ? (
              <p className="mt-3 text-sm" style={{ color: "var(--dim)" }}>
                No services available yet.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {services.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setServiceId(item.id)}
                    className="flex items-center gap-3 rounded-3xl border p-3 text-left"
                    style={{
                      borderColor:
                        serviceId === item.id
                          ? "var(--accent)"
                          : "var(--border)",
                      background:
                        serviceId === item.id
                          ? "var(--accent-soft)"
                          : "var(--surface)",
                    }}
                  >
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt=""
                        className="h-16 w-16 flex-none rounded-2xl object-cover"
                      />
                    ) : (
                      <span
                        className="flex h-16 w-16 flex-none items-center justify-center rounded-2xl"
                        style={{
                          background: "var(--accent-soft)",
                          color: "var(--accent-strong)",
                        }}
                      >
                        <ScissorsIcon size={24} />
                      </span>
                    )}
                    <span>
                      <span className="block font-extrabold">{item.name}</span>
                      <span
                        className="block text-sm"
                        style={{ color: "var(--dim)" }}
                      >
                        {formatDuration(item.durationMin)} ·{" "}
                        {formatRupiah(item.price)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="text-lg font-extrabold">Choose staff</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
              Pick a person, or let us assign anyone available.
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setAnyone(true);
                  setStaffId(null);
                }}
                className="flex items-center gap-3 rounded-3xl border p-4 text-left"
                style={{
                  borderColor: anyone ? "var(--accent)" : "var(--border)",
                  background: anyone ? "var(--accent-soft)" : "var(--surface)",
                }}
              >
                <span
                  className="flex h-11 w-11 flex-none items-center justify-center rounded-full"
                  style={{
                    background: "var(--accent-soft)",
                    color: "var(--accent-strong)",
                  }}
                >
                  <UsersIcon size={22} />
                </span>
                <span>
                  <span className="block font-extrabold">Anyone</span>
                  <span className="block text-sm" style={{ color: "var(--dim)" }}>
                    First available staff member
                  </span>
                </span>
              </button>
              {staff.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAnyone(false);
                    setStaffId(item.id);
                  }}
                  className="flex items-center gap-3 rounded-3xl border p-4 text-left"
                  style={{
                    borderColor:
                      !anyone && staffId === item.id
                        ? "var(--accent)"
                        : "var(--border)",
                    background:
                      !anyone && staffId === item.id
                        ? "var(--accent-soft)"
                        : "var(--surface)",
                  }}
                >
                  <Avatar name={item.name} size={44} />
                  <span>
                    <span className="block font-extrabold">{item.name}</span>
                    {item.role ? (
                      <span
                        className="block text-sm"
                        style={{ color: "var(--dim)" }}
                      >
                        {item.role}
                      </span>
                    ) : null}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 2 && service && (
          <>
            <h2 className="text-lg font-extrabold">Pick a date and time</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
              {service.name} · {anyone ? "Anyone" : member?.name} ·{" "}
              {formatDuration(service.durationMin)}
            </p>
            <div className="mt-4">
              <DateStrip
                value={date}
                maxAdvanceDays={settings.maxAdvanceDays}
                onChange={setDate}
              />
            </div>
            <p className="mt-4 font-bold">{formatDateLong(date)}</p>
            <div className="mt-3">
              <SlotPicker
                slots={slots}
                loading={slotsLoading}
                value={startMin}
                onChange={setStartMin}
              />
            </div>
          </>
        )}

        {step === 3 && service && startMin !== null && (
          <>
            <h2 className="text-lg font-extrabold">Your details</h2>
            <div
              className="mt-4 rounded-3xl p-4 text-sm"
              style={{ background: "var(--surface-2)" }}
            >
              <p className="font-extrabold">
                {service.name} · {anyone ? "Anyone" : member?.name}
              </p>
              <p style={{ color: "var(--dim)" }}>
                {formatDateLong(date)} at {formatTime(startMin)} ·{" "}
                {formatDuration(service.durationMin)}
              </p>
              <p
                className="mt-1 font-extrabold"
                style={{ color: "var(--accent-strong)" }}
              >
                {formatRupiah(service.price)} · pay at the venue
              </p>
            </div>
            <div className="mt-4 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5 text-sm font-semibold">
                Full name
                <input
                  className="field"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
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
                  autoComplete="tel"
                />
                <span className="font-normal" style={{ color: "var(--dim)" }}>
                  Used with your booking code to view, move, or cancel this
                  booking.
                </span>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">
                Notes (optional)
                <textarea
                  className="field field-rect"
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Anything we should know?"
                />
              </label>
            </div>
          </>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            className="btn-ghost"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
          >
            Back
          </button>
          {step < 3 ? (
            <button
              type="button"
              className="btn-primary"
              disabled={!canContinue}
              onClick={() => setStep(step + 1)}
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              disabled={!canContinue || submitting}
              onClick={submit}
            >
              <CalendarCheckIcon size={18} />
              {submitting ? "Booking…" : "Confirm Booking"}
            </button>
          )}
        </div>
      </div>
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
