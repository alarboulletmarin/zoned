import { describe, expect, test } from "bun:test";
import { buildComposeTimeline, visibleTimelineMonths } from "./todayComposeTimeline";
import { isoDateOnly } from "./planDates";
import type { TrainingPlan } from "@/types/plan";

function plan(id: string, startDate: string, totalWeeks = 2, isSingleWeek = false): TrainingPlan {
  return {
    id, name: id, nameEn: id, version: 2, totalWeeks, phases: [],
    config: { id, startDate, createdAt: startDate, daysPerWeek: 3, isSingleWeek },
    weeks: Array.from({ length: totalWeeks }, (_, i) => ({
      weekNumber: i + 1, phase: "base", isRecoveryWeek: false, volumePercent: 100,
      sessions: [{ dayOfWeek: 0, workoutId: "EF-001", sessionType: "easy", isKeySession: false, estimatedDurationMin: 30 }],
    })),
  };
}
const today = new Date(2026, 11, 3);

describe("compose timeline", () => {
  test("starts on the current Monday and includes the furthest unfollowed end", () => {
    const result = buildComposeTimeline([
      { plan: plan("a", "2026-11-23", 3), followed: true },
      { plan: plan("b", "2026-12-14", 4), followed: false },
    ], today);
    expect(isoDateOnly(result.start)).toBe("2026-11-30");
    expect(isoDateOnly(result.end)).toBe("2027-01-11");
    expect(result.intervals[0].left).toBe(0);
    expect(result.intervals[0].width).toBeCloseTo(100 * 14 / 42);
    expect(result.gaps.map(g => isoDateOnly(g.start))).toEqual([]);
    expect(result.months.map(m => isoDateOnly(m.date))).toEqual(["2026-11-30", "2026-12-01", "2027-01-01"]);
  });

  test("uses a placed week's Monday without hatching leading or trailing space", () => {
    const week = plan("week", "2026-10-01", 1, true);
    week.weeks[0].sessions = [];
    const result = buildComposeTimeline([{ plan: week, followed: true, monday: new Date(2026, 11, 7) }], today);
    expect(isoDateOnly(result.intervals[0].start)).toBe("2026-12-07");
    expect(isoDateOnly(result.intervals[0].end)).toBe("2026-12-14");
    expect(result.gaps).toHaveLength(0);
    expect(result.overlaps).toHaveLength(0);
  });

  test("only followed plans overlap, and touching boundaries do not", () => {
    const a = plan("a", "2026-11-30", 2);
    const b = plan("b", "2026-12-07", 2);
    const result = buildComposeTimeline([
      { plan: a, followed: true }, { plan: b, followed: true },
      { plan: plan("off", "2026-11-30"), followed: false },
      { plan: plan("week", "2026-12-07", 1, true), followed: true },
      { plan: plan("touch", "2026-12-21"), followed: true },
    ], today);
    expect(result.overlaps).toHaveLength(1);
    expect(result.overlaps[0].a.id).toBe("a");
    expect(result.overlaps[0].b.id).toBe("b");
    expect(isoDateOnly(result.overlaps[0].start)).toBe("2026-12-07");
    expect(isoDateOnly(result.overlaps[0].end)).toBe("2026-12-14");
  });

  test("hatches only holes between followed elements and merges adjoining empty weeks", () => {
    const result = buildComposeTimeline([
      { plan: plan("first", "2026-11-23", 2), followed: true },
      { plan: plan("ignored", "2026-12-07", 6), followed: false },
      { plan: plan("last", "2026-12-21", 1), followed: true },
    ], today);
    expect(result.gaps).toHaveLength(1);
    expect(isoDateOnly(result.gaps[0].start)).toBe("2026-12-07");
    expect(isoDateOnly(result.gaps[0].end)).toBe("2026-12-21");
    expect(result.gaps[0].width).toBeCloseTo(100 * 14 / 49);
  });

  test("groups homonymous plans in the figure while preserving list intervals and follow state", () => {
    const first = plan("first", "2026-12-07");
    const copy = { ...first, id: "copy" };
    const result = buildComposeTimeline([
      { plan: first, followed: false }, { plan: copy, followed: false },
      { plan: { ...first, id: "on" }, followed: true },
    ], today);
    expect(result.intervals).toHaveLength(3);
    expect(result.tracks).toHaveLength(2);
    expect(result.tracks.map(track => track.count)).toEqual([2, 1]);
    expect(result.tracks[0].width).toBe(result.intervals[0].width);
  });

  test("empty lists still show the current week", () => {
    const result = buildComposeTimeline([], today);
    expect(isoDateOnly(result.end)).toBe("2026-12-07");
    expect(result.gaps).toHaveLength(0);
    expect(result.intervals).toHaveLength(0);
  });

  test("calendar weeks stay equal across daylight saving and past bars are clipped", () => {
    const a = plan("dst", "2026-03-23", 2);
    a.weeks[1].sessions = [];
    const result = buildComposeTimeline([{ plan: a, followed: true }, { plan: plan("past", "2026-03-02", 1), followed: false }], new Date(2026, 2, 25));
    expect(result.intervals[0].width).toBe(100);
    expect(result.intervals[1].width).toBe(0);
    expect(result.gaps).toHaveLength(0);
    expect(isoDateOnly(result.end)).toBe("2026-04-06");
  });
});

describe("timeline month labels", () => {
  const months = [
    { date: new Date(2026, 10, 30), left: 0 },
    { date: new Date(2026, 11, 1), left: 1 },
    { date: new Date(2027, 0, 1), left: 27 },
    { date: new Date(2027, 1, 1), left: 54 },
    { date: new Date(2027, 2, 1), left: 98 },
  ];
  test("at phone width, skips the tiny initial month and keeps labels apart", () => {
    const labels = visibleTimelineMonths(months, 280);
    expect(labels.map(label => label.date.getMonth())).toEqual([11, 0, 1, 2]);
    for (let i = 1; i < labels.length; i++) {
      expect((labels[i].left - labels[i - 1].left) / 100 * 280).toBeGreaterThanOrEqual(48);
    }
    expect(labels.at(-1)!.left / 100 * 280 + 40).toBeLessThanOrEqual(280);
  });
  test("dense timelines omit intervening labels, and unmeasured charts stay empty", () => {
    expect(visibleTimelineMonths(months, 100)).toHaveLength(2);
    expect(visibleTimelineMonths(months, 0)).toEqual([]);
    expect(visibleTimelineMonths([], 280)).toEqual([]);
  });
});
