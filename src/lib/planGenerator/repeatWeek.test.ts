import { generatePlan } from "./index";
import { beforeEach, expect, test } from "bun:test";
import type { TrainingPlan } from "@/types/plan";
import { normalizeStoredPlan } from "@/lib/planSchema";
import { getPlan, savePlan, undoLastChange, withUndoSnapshot } from "@/lib/planStorage";
import { planLink } from "@/lib/share/planLink";
import { repeatWeek, repeatWeekLimit, repeatWeekReason, weeksWithRepeat } from "./repeatWeek";

function fixture(count = 3): TrainingPlan {
  return {
    id: "repeat", name: "Beginner", nameEn: "Beginner", totalWeeks: count,
    config: { id: "repeat", createdAt: "2027-01-04", startDate: "2027-01-04", endDate: "2027-01-24", planPurpose: "beginner_start", daysPerWeek: 3 },
    phases: [{ phase: "base", startWeek: 1, endWeek: count - 1 }, { phase: "build", startWeek: count, endWeek: count }],
    weeks: Array.from({ length: count }, (_, i) => ({
      weekNumber: i + 1, phase: i === count - 1 ? "build" : "base", isRecoveryWeek: false, volumePercent: 70,
      weekLabel: `S${i + 1}`, weekLabelEn: `W${i + 1}`, weekLabelIt: `S${i + 1}`, weekLabelDe: `W${i + 1}`, weekLabelEs: `S${i + 1}`,
      sessions: [{ dayOfWeek: 1, workoutId: "END-001", sessionType: "endurance", isKeySession: false, estimatedDurationMin: 30 }],
    })),
  };
}

for (const n of [1, 2, 3]) test(`repeat week ${n} without mutating its source`, () => {
  const plan = fixture();
  const before = structuredClone(plan);
  const next = repeatWeek(plan, n);
  expect(plan).toEqual(before);
  expect(next.totalWeeks).toBe(4);
  expect(next.config.totalWeeksOverride).toBe(4);
  expect(next.config.startDate).toBe("2027-01-04");
  expect(next.config.endDate).toBe("2027-01-31");
  expect(next.weeks[n].sessions).toEqual(plan.weeks[n - 1].sessions);
  expect(next.weeks.map(w => w.weekLabelEn)).toEqual(["W1", "W2", "W3", "W4"]);
  for (const suffix of ["", "It", "De", "Es"]) expect(next.weeks[3][`weekLabel${suffix}` as "weekLabel"]).toBe(suffix === "De" ? "W4" : "S4");
  expect(next.phases).toEqual([{ phase: "base", startWeek: 1, endWeek: n < 3 ? 3 : 2 }, { phase: "build", startWeek: n < 3 ? 4 : 3, endWeek: 4 }]);
});

test("two repeats, including an empty week and no explicit start date", () => {
  const plan = fixture(1);
  plan.phases = [{ phase: "build", startWeek: 1, endWeek: 1 }];
  plan.weeks[0].sessions = [];
  delete plan.config.startDate;
  expect(repeatWeek(repeatWeek(plan, 1), 2).totalWeeks).toBe(3);
  expect(repeatWeek(plan, 1).config.endDate).toBe("2027-01-17");
});

test("keeps existing completions, cleans only the copy and leaves real calendar constraints fixed", () => {
  const plan = fixture();
  Object.assign(plan.weeks[0].sessions[0], { status: "completed", completedAt: "2027-01-05", actualDurationMin: 32, actualDistanceKm: 4, rpe: 5, userNote: "Good", skipReason: "other", locked: true, recoverySlot: 1 });
  plan.config.unavailabilities = [{ date: "2027-01-19", reason: "work" }];
  const next = repeatWeek(plan, 1);
  expect(next.weeks[0]).toEqual(plan.weeks[0]);
  for (const key of ["status", "completedAt", "actualDurationMin", "actualDistanceKm", "rpe", "userNote", "skipReason", "locked", "recoverySlot"]) expect(next.weeks[1].sessions[0]).not.toHaveProperty(key);
  expect(next.config.unavailabilities).toEqual(plan.config.unavailabilities);
  expect(next.weeks[2].sessions).toEqual(plan.weeks[1].sessions);
});

test("the light week never comes after more than three full ones because of a repeat", async () => {
  const plan = await generatePlan({ id: "x", createdAt: "2027-01-04T00:00:00.000Z", startDate: "2027-01-04", runnerLevel: "beginner", daysPerWeek: 3, longRunDay: 6, planPurpose: "base_building", totalWeeksOverride: 12, currentWeeklyKm: 15 } as never);
  const light = (p: typeof plan) => p.weeks.map((w) => (w.isRecoveryWeek ? "l" : "F")).join("");
  const ids = (p: typeof plan) => p.weeks.map((w) => w.sessions.map((s) => s.workoutId).join()).sort();
  expect(light(plan).startsWith("FFFlFFFl")).toBe(true);
  const again = repeatWeek(plan, 5);
  expect(light(again).startsWith("FFFlFFFlF")).toBe(true); // was FFFlFFFFl
  expect(ids(again)).toEqual([...ids(plan), plan.weeks[4].sessions.map((s) => s.workoutId).join()].sort());
  expect(again.weeks.map((w) => w.weekNumber)).toEqual(again.weeks.map((_, i) => i + 1));
  // The third full week run twice: the light one comes between the two
  const third = repeatWeek(plan, 7);
  expect(light(third).startsWith("FFFlFFFlF")).toBe(true);
  expect(third.weeks[8].sessions).toEqual(plan.weeks[6].sessions);
  // Every week, up to three times: never more than three full ones, the full ones in their order, the plan's own light ones kept
  for (let n = 1; n <= plan.totalWeeks; n++) {
    let next = plan;
    for (let times = 1; times <= 3 && !repeatWeekReason(next, n); times++) {
      const isFull = (p: typeof plan) => p.weeks.filter((w) => !w.isRecoveryWeek).map((w) => w.sessions.map((s) => s.workoutId + s.estimatedDurationMin).join());
      const before = isFull(next);
      const wasFull = !next.weeks[n - 1].isRecoveryWeek;
      const at = next.weeks.slice(0, n).filter((w) => !w.isRecoveryWeek).length;
      next = repeatWeek(next, n);
      expect(Math.max(...light(next).split("l").map((block) => block.length))).toBeLessThanOrEqual(3);
      expect(isFull(next)).toEqual(wasFull ? before.toSpliced(at, 0, before[at - 1]) : before);
      expect(next.totalWeeks).toBe(next.weeks.length);
      expect(next.phases.at(-1)!.endWeek).toBe(next.totalWeeks);
    }
  }
});

test("the end of the plan gets a light week when none is left, and the limit counts it", async () => {
  const config = { id: "x", createdAt: "2027-01-04T00:00:00.000Z", startDate: "2027-01-04", runnerLevel: "beginner", daysPerWeek: 3, longRunDay: 6, planPurpose: "base_building", currentWeeklyKm: 15 };
  const plan = await generatePlan({ ...config, totalWeeksOverride: 6 } as never);
  const light = (p: typeof plan) => p.weeks.map((w) => (w.isRecoveryWeek ? "l" : "F")).join("");
  expect(light(plan)).toBe("FFFlFF");
  expect(weeksWithRepeat(plan, 6)).toBe(7);
  const twice = repeatWeek(repeatWeek(plan, 6), 7);
  expect(light(twice)).toBe("FFFlFFFlF");
  expect(weeksWithRepeat(repeatWeek(plan, 6), 7)).toBe(9);
});

for (const status of ["completed", "modified", "skipped"] as const) test(`refuses to move later ${status} sessions`, () => {
  const plan = fixture();
  plan.weeks[2].sessions[0].status = status;
  expect(repeatWeekReason(plan, 1)).toBe("started");
  expect(() => repeatWeek(plan, 1)).toThrow();
});

test("refuses races, intermediate races, free and standalone plans", () => {
  const cases = [fixture(), fixture(), fixture(), fixture(), fixture()];
  cases[0].config.raceDate = "2027-01-24";
  cases[1].weeks[2].sessions[0].workoutId = "__race_day__";
  cases[2].config.intermediateGoals = [{ raceDistance: "5K", raceDate: "2027-01-17", priority: "B" }];
  cases[3].config.planMode = "free";
  cases[4].config.isSingleWeek = true;
  for (const plan of cases) expect(repeatWeekReason(plan, 1)).toBe("unsupported");
  const plan = fixture();
  plan.weeks[2].intermediateRace = { raceDistance: "5K", raceDate: "2027-01-17", priority: "B" };
  expect(repeatWeekReason(plan, 1)).toBe("unsupported");
});

test("duration and invalid week boundaries", () => {
  expect(repeatWeekLimit(fixture())).toBe(16);
  expect(repeatWeekReason(fixture(16), 1)).toBe("limit");
  expect(repeatWeek(fixture(15), 15).totalWeeks).toBe(16);
  for (const n of [0, -1, 4, 1.5, Infinity, NaN]) expect(() => repeatWeek(fixture(), n)).toThrow();
  expect(() => repeatWeek({ ...fixture(), weeks: [], totalWeeks: 0 }, 1)).toThrow();
});

beforeEach(() => {
  const values = new Map<string, string>();
  globalThis.localStorage = { getItem: k => values.get(k) ?? null, setItem: (k, v) => { values.set(k, v); }, removeItem: k => { values.delete(k); }, clear: () => values.clear(), key: i => [...values.keys()][i] ?? null, get length() { return values.size; } };
});

test("storage round trip, undo and no recipe share link", () => {
  const plan = fixture();
  expect(savePlan(plan).ok).toBe(true);
  const before = getPlan(plan.id)!;
  expect(withUndoSnapshot(plan.id, "adaptation", "Semaine répétée", "Week repeated", stored => {
    Object.assign(stored, repeatWeek(stored, 2));
    return [];
  })).toBe(true);
  const stored = getPlan(plan.id)!;
  expect(stored.totalWeeks).toBe(4);
  expect(normalizeStoredPlan(JSON.parse(JSON.stringify(stored)))).toEqual(stored);
  expect(planLink(stored, "Name")).toHaveProperty("reason");
  expect(withUndoSnapshot(plan.id, "adaptation", "Semaine répétée", "Week repeated", p => { Object.assign(p, repeatWeek(p, 2)); return []; })).toBe(true);
  expect(getPlan(plan.id)!._lastUndoableChange!.before._lastUndoableChange).toBeUndefined();
  expect(undoLastChange(plan.id)).toBe(true);
  expect(getPlan(plan.id)!.totalWeeks).toBe(4);
  expect(savePlan(stored).ok).toBe(true);
  expect(undoLastChange(plan.id)).toBe(true);
  expect(getPlan(plan.id)).toEqual(before);
});
