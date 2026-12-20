/**
 * Pure slot-generation logic, shared by the API and the tests.
 * All times are minutes from midnight in the business's local time.
 */

export interface DayWindow {
  openMin: number;
  closeMin: number;
  closed: boolean;
}

export interface BusyRange {
  startMin: number;
  endMin: number;
}

export interface Slot {
  startMin: number;
  endMin: number;
  available: boolean;
}

export interface SlotInput {
  /** Business opening hours for the day. */
  opening: DayWindow;
  /** Staff working hours for the day; null when the staff member is off. */
  staffWindow: DayWindow | null;
  durationMin: number;
  bufferMin: number;
  intervalMin: number;
  /** Existing bookings for this staff member on the day. */
  busy: BusyRange[];
  /** Earliest start allowed (lead time / past times); null for no limit. */
  earliestStartMin: number | null;
}

export function generateSlots(input: SlotInput): Slot[] {
  const { opening, staffWindow, durationMin, bufferMin, intervalMin, busy } =
    input;
  if (opening.closed || !staffWindow || staffWindow.closed) return [];

  const windowStart = Math.max(opening.openMin, staffWindow.openMin);
  const windowEnd = Math.min(opening.closeMin, staffWindow.closeMin);
  const step = Math.max(5, intervalMin);
  const slots: Slot[] = [];

  for (
    let start = windowStart;
    start + durationMin <= windowEnd;
    start += step
  ) {
    const end = start + durationMin;
    const blockedByBooking = busy.some(
      (range) =>
        start < range.endMin + bufferMin && range.startMin < end + bufferMin,
    );
    const tooSoon =
      input.earliestStartMin !== null && start < input.earliestStartMin;
    slots.push({ startMin: start, endMin: end, available: !blockedByBooking && !tooSoon });
  }
  return slots;
}

/** True when [startMin, endMin) overlaps an existing booking (with buffer). */
export function overlapsBusy(
  startMin: number,
  endMin: number,
  bufferMin: number,
  busy: BusyRange[],
): boolean {
  return busy.some(
    (range) =>
      startMin < range.endMin + bufferMin && range.startMin < endMin + bufferMin,
  );
}
