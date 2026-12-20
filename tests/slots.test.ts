import { describe, expect, it } from "vitest";
import { generateSlots, overlapsBusy } from "@/lib/slots";

const opening = { openMin: 9 * 60, closeMin: 20 * 60, closed: false };
const staff = { openMin: 10 * 60, closeMin: 18 * 60, closed: false };

describe("generateSlots", () => {
  it("intersects opening hours with staff hours", () => {
    const slots = generateSlots({
      opening,
      staffWindow: staff,
      durationMin: 45,
      bufferMin: 10,
      intervalMin: 30,
      busy: [],
      earliestStartMin: null,
    });
    expect(slots[0].startMin).toBe(10 * 60);
    expect(slots[slots.length - 1].endMin).toBeLessThanOrEqual(18 * 60);
    expect(slots.every((slot) => slot.available)).toBe(true);
  });

  it("marks booked times and their buffer as unavailable", () => {
    const slots = generateSlots({
      opening,
      staffWindow: staff,
      durationMin: 45,
      bufferMin: 15,
      intervalMin: 30,
      busy: [{ startMin: 12 * 60, endMin: 12 * 60 + 45 }],
      earliestStartMin: null,
    });
    const at = (min: number) => slots.find((s) => s.startMin === min);
    expect(at(12 * 60)?.available).toBe(false);
    expect(at(11 * 60 + 30)?.available).toBe(false); // would run into buffer
    expect(at(13 * 60)?.available).toBe(true); // 13:00 is past 12:45 + 15
  });

  it("returns nothing when closed or staff is off", () => {
    expect(
      generateSlots({
        opening: { ...opening, closed: true },
        staffWindow: staff,
        durationMin: 30,
        bufferMin: 0,
        intervalMin: 30,
        busy: [],
        earliestStartMin: null,
      }),
    ).toEqual([]);
    expect(
      generateSlots({
        opening,
        staffWindow: null,
        durationMin: 30,
        bufferMin: 0,
        intervalMin: 30,
        busy: [],
        earliestStartMin: null,
      }),
    ).toEqual([]);
  });

  it("hides slots before the lead time", () => {
    const slots = generateSlots({
      opening,
      staffWindow: staff,
      durationMin: 30,
      bufferMin: 0,
      intervalMin: 30,
      busy: [],
      earliestStartMin: 13 * 60,
    });
    expect(
      slots.filter((s) => s.startMin < 13 * 60).every((s) => !s.available),
    ).toBe(true);
    expect(slots.find((s) => s.startMin === 13 * 60)?.available).toBe(true);
  });
});

describe("overlapsBusy", () => {
  it("detects overlap including buffer", () => {
    const busy = [{ startMin: 600, endMin: 645 }];
    expect(overlapsBusy(630, 675, 10, busy)).toBe(true);
    expect(overlapsBusy(655, 700, 10, busy)).toBe(false);
    expect(overlapsBusy(510, 555, 10, busy)).toBe(false);
    expect(overlapsBusy(525, 595, 10, busy)).toBe(true);
  });
});
