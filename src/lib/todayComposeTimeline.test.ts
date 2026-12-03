import { describe, expect, test } from "bun:test";
import { buildComposeTimeline, monthForColumn, openingRows, overlapWeeks, shortSourceName } from "./todayComposeTimeline";
import { EMPTY_COMPOSITION, layerFor, placeWeek, resolveTodaySources, toggleFollow, type TodayComposition } from "./todayComposition";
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
  test("empty weeks still have six columns and no followed end", () => {
    const result = buildComposeTimeline([], today);
    expect(isoDateOnly(result.start)).toBe("2026-11-30");
    expect(result.columns).toHaveLength(6);
    expect(result.columns.every(column => column.sources.length === 0)).toBe(true);
    expect(result.followedEnd).toBeNull();
    expect(result.cumulativeWeeks).toEqual([]);
  });

  test("extends to available sources with a minimum of six and maximum of twelve", () => {
    const short = buildComposeTimeline([{ plan: plan("short", "2026-11-30", 2), followed: true }], today);
    expect(short.columns).toHaveLength(6);
    const middle = buildComposeTimeline([{ plan: plan("available", "2026-11-30", 9), followed: false }], today);
    expect(middle.columns).toHaveLength(9);
    expect(middle.columns.every(column => !column.sources.length)).toBe(true);
    const long = buildComposeTimeline([{ plan: plan("long", "2026-11-30", 20), followed: false }], today);
    expect(long.columns).toHaveLength(12);
    expect(isoDateOnly(long.columns.at(-1)!.monday)).toBe("2027-02-15");
  });

  test("stacks followed plans and placed weeks, including weeks without sessions", () => {
    const week = plan("week", "2026-10-01", 1, true);
    week.weeks[0].sessions = [];
    const result = buildComposeTimeline([
      { plan: plan("plan", "2026-11-23", 3), followed: true },
      { plan: week, followed: true, monday: new Date(2026, 11, 7) },
      { plan: plan("off", "2026-11-30", 8), followed: false },
    ], today);
    expect(result.columns[0].sources.map(row => row.plan.id)).toEqual(["plan"]);
    expect(result.columns[1].sources.map(row => row.plan.id)).toEqual(["plan", "week"]);
    expect(result.columns[2].sources).toEqual([]);
    expect(result.cumulativeWeeks.map(row => isoDateOnly(row.monday))).toEqual(["2026-12-07"]);
    expect(isoDateOnly(result.followedEnd!)).toBe("2026-12-13");
    const toggled = buildComposeTimeline([{ plan: week, followed: false }], today);
    expect(toggled.columns[0].sources).toEqual([]);
  });

  test("overlap counts calendar weeks and excludes touching boundaries", () => {
    const result = buildComposeTimeline([
      { plan: plan("a", "2026-11-30", 6), followed: true },
      { plan: plan("b", "2026-12-07", 10), followed: false },
      { plan: plan("touch", "2027-01-11", 2), followed: false },
    ], today);
    expect(overlapWeeks(result.intervals[0], result.intervals[1])).toBe(5);
    expect(overlapWeeks(result.intervals[0], result.intervals[2])).toBe(0);
  });

  test("groups only available homonyms with the same race", () => {
    const first = plan("first", "2026-12-07");
    first.config.raceDate = "2027-03-21";
    first.config.raceName = "Same race";
    const result = buildComposeTimeline([
      { plan: first, followed: false },
      { plan: { ...first, id: "copy" }, followed: false },
      { plan: { ...first, id: "other", config: { ...first.config, raceDate: "2027-03-28" } }, followed: false },
      { plan: { ...first, id: "other-race", config: { ...first.config, raceName: "Other race" } }, followed: false },
      { plan: { ...first, id: "on" }, followed: true },
    ], today);
    expect(result.available.map(row => row.count)).toEqual([2, 1, 1]);
    expect(result.intervals).toHaveLength(5);
    expect(result.columns[1].sources.map(row => row.plan.id)).toEqual(["on"]);
  });

  test("calendar columns and overlap survive both daylight saving changes", () => {
    const previousTimezone = process.env.TZ;
    process.env.TZ = "Europe/Paris";
    try {
      for (const [month, date, start] of [[2, 25, "2026-03-23"], [9, 21, "2026-10-19"]] as const) {
        const result = buildComposeTimeline([
          { plan: plan("a", start, 2), followed: true },
          { plan: plan("b", start, 2), followed: true },
        ], new Date(2026, month, date));
        expect(overlapWeeks(result.intervals[0], result.intervals[1])).toBe(2);
        expect(result.columns.slice(0, 3).map(column => column.monday.getDay())).toEqual([1, 1, 1]);
        expect(result.columns.slice(0, 3).map(column => column.monday.getHours())).toEqual([0, 0, 0]);
        expect(result.cumulativeWeeks).toHaveLength(2);
        expect(result.columns[2].sources).toEqual([]);
      }
    } finally {
      if (previousTimezone === undefined) delete process.env.TZ;
      else process.env.TZ = previousTimezone;
    }
  });
});


describe("compose month labels", () => {
  test("assigns November 30 to December and skips the next December label", () => {
    expect(isoDateOnly(monthForColumn(new Date(2026, 10, 30))!)).toBe("2026-12-03");
    expect(monthForColumn(new Date(2026, 11, 7), new Date(2026, 10, 30))).toBeNull();
  });

  test("labels only the first Thursday in a new month, including the new year", () => {
    expect(isoDateOnly(monthForColumn(new Date(2027, 0, 4), new Date(2026, 11, 28))!)).toBe("2027-01-07");
    expect(monthForColumn(new Date(2027, 0, 11), new Date(2027, 0, 4))).toBeNull();
    expect(monthForColumn(new Date(2026, 11, 28), new Date(2026, 11, 21))).toBeNull();
    expect(isoDateOnly(monthForColumn(new Date(2026, 11, 28))!)).toBe("2026-12-31");
  });
});

describe("short source names", () => {
  const distanceName = (distance: string) => distance === "trail_short" ? "Trail court" : "Semi-marathon";
  test("uses the translated distance for a race plan regardless of its custom name", () => {
    const race = plan("trail", "2026-11-30");
    race.config.raceDistance = "trail_short";
    expect(shortSourceName(race, "Plan Trail court - Monaco Run", distanceName)).toBe("Trail court");
    race.config.raceDistance = "semi";
    expect(shortSourceName(race, "Plan Mon semi", distanceName)).toBe("Semi-marathon");
    expect(shortSourceName(race, "My half", () => "Half marathon")).toBe("Half marathon");
  });

  test("keeps a week's name even when it has a race distance", () => {
    const week = plan("week", "2026-11-30", 1, true);
    week.config.raceDistance = "trail_short";
    expect(shortSourceName(week, "Semaine tri", distanceName)).toBe("Semaine tri");
    expect(shortSourceName(week, "Plan de la semaine", distanceName)).toBe("Plan de la semaine");
  });

  test("falls back to the plan name without the Plan prefix when no distance exists", () => {
    expect(shortSourceName(plan("base", "2026-11-30"), "Plan Endurance", distanceName)).toBe("Endurance");
  });
});

describe("follow toggle", () => {
  const running = plan("running", "2026-11-30", 8);
  const week = plan("week", "2026-11-30", 1, true);
  const plans = [running, week];
  const looked = new Date(2026, 11, 14);
  const followed = (composition: TodayComposition) => resolveTodaySources(plans, composition, today).map(s => s.plan.id);

  function twice(start: TodayComposition, target: TrainingPlan) {
    const on = followed(start).includes(target.id);
    const once = toggleFollow(plans, start, target, !on, looked, today);
    expect(followed(once).includes(target.id)).toBe(!on);
    return toggleFollow(plans, once, target, on, looked, today, { layer: layerFor(start, target.id) });
  }

  test("twice gives a plan or an unplaced week its state back, without writing a layer", () => {
    expect(twice(EMPTY_COMPOSITION, running)).toEqual(EMPTY_COMPOSITION);
    expect(twice(EMPTY_COMPOSITION, week)).toEqual(EMPTY_COMPOSITION);
  });

  test("a week followed on another week than the one looked at comes back to it", () => {
    const placed = placeWeek(EMPTY_COMPOSITION, "week", new Date(2026, 11, 7));
    expect(twice(placed, week)).toEqual(placed);
  });

  test("a week followed for the first time lands on the week looked at", () => {
    expect(layerFor(toggleFollow(plans, EMPTY_COMPOSITION, week, true, looked, today), "week")?.anchor).toBe("2026-12-14");
  });

  test("a memory that no longer flips the state is ignored", () => {
    const next = toggleFollow(plans, EMPTY_COMPOSITION, week, true, looked, today, { layer: undefined });
    expect(followed(next)).toContain("week");
  });

  test("the order is followed first at the opening, and changes at the next one only", () => {
    const rows = (composition: TodayComposition) => openingRows(buildComposeTimeline(
      plans.map(p => ({ plan: p, followed: followed(composition).includes(p.id) })), today,
    )).map(row => row.id);
    expect(rows(EMPTY_COMPOSITION)).toEqual(["running", "week"]);
    const swapped = toggleFollow(plans, placeWeek(EMPTY_COMPOSITION, "week", looked), running, false, looked, today);
    expect(rows(swapped)).toEqual(["week", "running"]);
  });
});
