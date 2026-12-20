"use client";

import { useEffect, useState } from "react";
import { MoonIcon, SunIcon, XIcon } from "./icons";
import { STATUS_LABELS, type BookingStatus } from "@/lib/types";
import { addDaysKey, formatTime, parseDateKey, todayKey } from "@/lib/format";

export function useDarkMode() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with browser/server state
    setDark(document.documentElement.dataset.theme === "dark");
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("reservaku-dark", next ? "1" : "0");
    } catch {}
  };
  return { dark, toggle };
}

export function ThemeToggle() {
  const { dark, toggle } = useDarkMode();
  return (
    <button
      type="button"
      className="icon-btn"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      {dark ? <SunIcon size={20} /> : <MoonIcon size={20} />}
    </button>
  );
}

const STATUS_STYLES: Record<BookingStatus, { bg: string; text: string }> = {
  PENDING: { bg: "var(--warn-bg)", text: "var(--warn-text)" },
  CONFIRMED: { bg: "var(--ok-bg)", text: "var(--ok-text)" },
  COMPLETED: { bg: "var(--neutral-bg)", text: "var(--neutral-text)" },
  CANCELLED: { bg: "var(--bad-bg)", text: "var(--bad-text)" },
  NO_SHOW: { bg: "var(--accent-soft)", text: "var(--accent-strong)" },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap"
      style={{ background: style.bg, color: style.text }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: style.text }}
      />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function Avatar({
  name,
  size = 44,
}: {
  name: string;
  size?: number;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return (
    <span
      className="inline-flex flex-none items-center justify-center rounded-full font-extrabold"
      style={{
        width: size,
        height: size,
        background: "var(--accent-soft)",
        color: "var(--accent-strong)",
        fontSize: Math.round(size * 0.36),
      }}
      aria-hidden="true"
    >
      {initials || "?"}
    </span>
  );
}

export function Modal({
  title,
  wide,
  onClose,
  children,
}: {
  title: string;
  wide?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center"
      style={{ background: "rgba(16,12,10,0.55)" }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="card max-h-[92vh] w-full overflow-y-auto p-5 sm:p-6"
        style={{ maxWidth: wide ? 672 : 512 }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <XIcon size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between">
      <span className="text-sm" style={{ color: "var(--dim)" }}>
        Page {page} of {totalPages}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn-ghost"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn-ghost"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="card p-10 text-center">
      <p style={{ color: "var(--dim)" }}>{message}</p>
    </div>
  );
}

export function DateStrip({
  value,
  maxAdvanceDays,
  onChange,
}: {
  value: string;
  maxAdvanceDays: number;
  onChange: (date: string) => void;
}) {
  const today = todayKey();
  const days = Array.from({ length: Math.min(maxAdvanceDays, 30) + 1 }, (_, i) =>
    addDaysKey(today, i),
  );
  return (
    <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
      {days.map((day) => {
        const date = parseDateKey(day);
        const selected = day === value;
        return (
          <button
            key={day}
            type="button"
            onClick={() => onChange(day)}
            className="w-16 flex-none rounded-2xl border py-2.5 text-center"
            style={{
              borderColor: selected ? "var(--btn-bg)" : "var(--border)",
              background: selected ? "var(--btn-bg)" : "var(--surface)",
              color: selected ? "var(--btn-text)" : "var(--text)",
            }}
          >
            <span className="block text-xs font-semibold">
              {day === today
                ? "Today"
                : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
                    date.getUTCDay()
                  ]}
            </span>
            <span className="block text-lg font-extrabold leading-tight">
              {date.getUTCDate()}
            </span>
            <span className="block text-[11px]">
              {
                [
                  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
                ][date.getUTCMonth()]
              }
            </span>
          </button>
        );
      })}
    </div>
  );
}

export interface SlotDto {
  startMin: number;
  endMin: number;
  available: boolean;
}

export function SlotPicker({
  slots,
  loading,
  value,
  onChange,
}: {
  slots: SlotDto[];
  loading: boolean;
  value: number | null;
  onChange: (startMin: number) => void;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-4 gap-2 md:grid-cols-6">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="h-11 animate-pulse rounded-full"
            style={{ background: "var(--neutral-bg)" }}
          />
        ))}
      </div>
    );
  }
  if (slots.length === 0) {
    return (
      <div
        className="rounded-2xl p-5 text-center text-sm"
        style={{ background: "var(--surface-2)", color: "var(--dim)" }}
      >
        Closed on this day, or no times available. Please pick another date.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-4 gap-2 md:grid-cols-6">
      {slots.map((slot) => (
        <button
          key={slot.startMin}
          type="button"
          className={`slot-pill${value === slot.startMin ? " selected" : ""}`}
          disabled={!slot.available}
          onClick={() => onChange(slot.startMin)}
        >
          {formatTime(slot.startMin)}
        </button>
      ))}
    </div>
  );
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await response.json().catch(() => ({}))) as T & {
    error?: string;
  };
  if (!response.ok) {
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data;
}
