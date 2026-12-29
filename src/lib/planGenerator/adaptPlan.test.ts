import { beforeAll, beforeEach, describe, expect, test } from "bun:test";

import type { AssistedPlanConfig, AutoChange, PlanSession, PlanWeek, RaceDistance, TrainingPlan, Unavailability } from "@/types/plan";
import { getWorkoutById } from "@/data/workouts";
import { addDaysToDate, getPlanMonday, isoDateOnly, planWeekOfDate } from "@/lib/planDates";
import { getPlan, savePlan, undoLastChange, withUndoSnapshot } from "@/lib/planStorage";
import { isRecoveryAfterRace, raceWeekNumber } from "@/lib/planUtils";
import { generatePlan } from "./index";
import { auditPlan } from "./audit";
import { computeAdaptation } from "./adapt";
import { EASY_RUN } from "./constants";
import { ADAPT_SESSION_IDS, applyAdaptation, eachDay, proposeAdaptation, resizeSession, suggestReason, toRanges, type AdaptProposal, type AdaptRequest } from "./adaptPlan";

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
  clear() { this.map.clear(); }
  get length() { return this.map.size; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
}

const START = "2026-01-05"; // a Monday
const RACES: [RaceDistance, string][] = [["10K", "2026-03-15"], ["semi", "2026-04-05"], ["marathon", "2026-05-10"]];
const plans = {} as Record<RaceDistance, TrainingPlan>;

beforeAll(async () => {
  for (const [raceDistance, raceDate] of RACES) {
    plans[raceDistance] = await generatePlan({
      id: `plan-${raceDistance}`, createdAt: `${START}T00:00:00.000Z`, startDate: START, raceDistance, raceDate,
      runnerLevel: "intermediate", daysPerWeek: 5, longRunDay: 6, vma: 15, includeStrength: true,
    } as AssistedPlanConfig);
  }
});

beforeEach(() => {
  (globalThis as { localStorage: Storage }).localStorage = new MemoryStorage() as unknown as Storage;
});

const dateOf = (plan: TrainingPlan, week: number, day: number) => addDaysToDate(isoDateOnly(getPlanMonday(plan)), (week - 1) * 7 + day);
const on = (plan: TrainingPlan, from: string, to: string) =>
  plan.weeks.flatMap((w) => w.sessions.filter((s) => { const d = dateOf(plan, w.weekNumber, s.dayOfWeek); return d >= from && d <= to; }));
const isRun = (s: PlanSession) => !["strength", "cycling", "swimming"].includes(s.sessionType) && !["cycling", "swimming"].includes(s.discipline ?? "") && !s.workoutId.startsWith("__");
const minutes = (list: PlanSession[]) => list.filter(isRun).reduce((n, s) => n + s.estimatedDurationMin, 0);
const week = (plan: TrainingPlan, n: number) => plan.weeks.find((w) => w.weekNumber === n)!;

/** The preview read back on its own: the old plan plus the listed changes must be the new plan. */
function replay(plan: TrainingPlan, changes: AutoChange[]): string[] {
  const key = (w: number, d: number, id: string, min: number) => `${w}|${d}|${id}|${min}`;
  const list = plan.weeks.flatMap((w) => w.sessions.map((s) => key(w.weekNumber, s.dayOfWeek, s.workoutId, s.estimatedDurationMin)));
  for (const c of changes) {
    const at = list.indexOf(key(c.weekNumber, c.fromDay!, c.workoutId!, c.fromDurationMin!));
    expect(at).toBeGreaterThanOrEqual(0);
    list.splice(at, 1);
    if (c.kind !== "removed") list.push(key(c.weekNumber, c.toDay!, c.toWorkoutId ?? c.workoutId!, c.toDurationMin!));
  }
  return list.sort();
}
const flat = (plan: TrainingPlan) => replay(plan, []);

/** What holds for every request, whatever the reason. */
function check(plan: TrainingPlan, request: AdaptRequest, today: string): AdaptProposal {
  const before = JSON.stringify(plan);
  const p = proposeAdaptation(plan, request, today);
  expect(JSON.stringify(plan)).toBe(before);
  expect(replay(plan, p.changes)).toEqual(flat(p.updatedPlan));
  const race = raceWeekNumber(plan)!;
  expect(week(p.updatedPlan, race)).toEqual(week(plan, race));
  expect(p.updatedPlan.config.raceDate).toBe(plan.config.raceDate);
  expect(on(p.updatedPlan, "0000", addDaysToDate(today, -1))).toEqual(on(plan, "0000", addDaysToDate(today, -1)));
  for (const w of p.updatedPlan.weeks) {
    if (w.phase === "taper") expect(minutes(w.sessions)).toBeLessThanOrEqual(minutes(week(plan, w.weekNumber).sessions));
  }
  return p;
}

/**
 * What the audit finds wrong that it did not before. The volume jumps are left
 * out: the plan goes on growing while the runner is away, and saying so on the
 * week after, with its Fix button, is the audit's own job.
 */
const newFindings = (before: TrainingPlan, after: TrainingPlan) => {
  const had = new Set(auditPlan(before).map((f) => `${f.code}:${f.weekNumber}`));
  return auditPlan(after).filter((f) => f.severity !== "info" && !f.code.startsWith("VOLUME_JUMP") && !had.has(`${f.code}:${f.weekNumber}`)).map((f) => `${f.code}:${f.weekNumber}`);
};

/** From week `n` on: no full week above the biggest one before it by more than a tenth, no hard session before the one it grows from. */
function noJump(plan: TrainingPlan, n: number): void {
  const km = (w: PlanWeek) => w.sessions.filter(isRun).reduce((t, s) => t + (s.targetDistanceKm ?? 0), 0);
  const race = raceWeekNumber(plan);
  let top = Math.max(...plan.weeks.filter((w) => w.weekNumber < n).map(km));
  for (const w of plan.weeks.filter((w) => w.weekNumber >= n && w.weekNumber !== race)) {
    expect(km(w)).toBeLessThanOrEqual(top * 1.1 + 3);
    top = Math.max(top, km(w));
  }
}

for (const [distance] of RACES) {
  describe(`${distance}`, () => {
    const today = "2026-01-21"; // Wednesday of week 3

    test("holidays without running empty the days, then ease back in for a week", () => {
      const plan = plans[distance];
      const [from, to] = [dateOf(plan, 5, 0), dateOf(plan, 5, 6)];
      const p = check(plan, { reason: "holiday", from, to, mode: "none" }, today);
      expect(on(p.updatedPlan, from, to)).toEqual([]);
      const [a, b] = [addDaysToDate(to, 1), addDaysToDate(to, 7)];
      expect(p.returns).toEqual([{ from: a, to: b }]);
      expect(on(p.updatedPlan, a, b).some((s) => s.isKeySession)).toBe(false);
      expect(minutes(on(p.updatedPlan, a, b))).toBeLessThanOrEqual(minutes(on(plan, a, b)) * 0.75);
      expect(p.updatedPlan.config.unavailabilities).toHaveLength(7);
      expect(newFindings(plan, p.updatedPlan)).toEqual([]);
    });

    test("holidays with a little running keep at most three easy runs of 40 min a week", () => {
      const plan = plans[distance];
      const range = { from: dateOf(plan, 5, 0), to: dateOf(plan, 6, 6) };
      const p = check(plan, { reason: "holiday", ...range, mode: "light" }, today);
      for (const n of [5, 6]) {
        const kept = week(p.updatedPlan, n).sessions;
        expect(kept.length).toBeGreaterThanOrEqual(2);
        expect(kept.length).toBeLessThanOrEqual(3);
        expect(kept.every((s) => isRun(s) && !s.isKeySession && s.sessionType !== "long_run" && s.estimatedDurationMin <= 40)).toBe(true);
      }
      expect(p.daysOffChanged).toBe(false);
      // Easing back in costs weeks: nothing worse than the same fortnight without running
      const off = newFindings(plan, check(plan, { reason: "holiday", ...range, mode: "none" }, today).updatedPlan);
      expect(newFindings(plan, p.updatedPlan).filter((f) => !off.includes(f))).toEqual([]);
    });

    test("holidays as usual change nothing", () => {
      const plan = plans[distance];
      const p = check(plan, { reason: "holiday", from: dateOf(plan, 5, 0), to: dateOf(plan, 5, 6), mode: "usual" }, today);
      expect(p.changes).toEqual([]);
      expect(p.updatedPlan).toBe(plan);
    });

    test("a day off moves the key session or the long run before dropping it", () => {
      const plan = plans[distance];
      for (const w of plan.weeks.filter((x) => x.weekNumber > 3 && !x.isRecoveryWeek && x.weekNumber < raceWeekNumber(plan)!)) {
        for (const s of w.sessions.filter((x) => x.isKeySession || x.sessionType === "long_run")) {
          const date = dateOf(plan, w.weekNumber, s.dayOfWeek);
          const p = check(plan, { reason: "unavailable", days: [{ date }] }, today);
          const own = p.changes.find((c) => c.workoutId === s.workoutId && c.fromDay === s.dayOfWeek)!;
          expect(["moved", "removed"]).toContain(own.kind);
          expect(on(p.updatedPlan, date, date)).toEqual([]);
          expect(p.returns).toEqual([]);
          expect(newFindings(plan, p.updatedPlan)).toEqual([]);
        }
      }
    });

    test("fatigue keeps nothing hard, pain keeps no run, illness keeps nothing", () => {
      const plan = plans[distance];
      const range = { from: today, to: addDaysToDate(today, 6) };
      const fatigue = on(check(plan, { reason: "rest", ...range, kind: "fatigue" }, today).updatedPlan, range.from, range.to);
      expect(fatigue.length).toBeGreaterThan(0);
      expect(fatigue.some((s) => s.isKeySession || s.sessionType === "long_run" || s.estimatedDurationMin > 60)).toBe(false);
      const pain = check(plan, { reason: "rest", ...range, kind: "pain" }, today);
      expect(on(pain.updatedPlan, range.from, range.to).some(isRun)).toBe(false);
      expect(on(pain.updatedPlan, range.from, range.to).some((s) => s.discipline === "cycling")).toBe(true);
      expect(pain.returns).toHaveLength(1);
      const ill = check(plan, { reason: "rest", ...range, kind: "illness" }, today);
      expect(on(ill.updatedPlan, range.from, range.to)).toEqual([]);
      expect(ill.daysOffChanged).toBe(false);
    });

    test("too hard lowers this week, or the next one from Friday, then climbs back without a jump", () => {
      const plan = plans[distance];
      const [monday, friday] = [dateOf(plan, 3, 0), dateOf(plan, 3, 4)];
      const ratio = (p: AdaptProposal, n: number) => minutes(week(p.updatedPlan, n).sessions) / minutes(week(plan, n).sessions);
      expect(ratio(check(plan, { reason: "too_hard", weeks: 1 }, monday), 3)).toBeLessThanOrEqual(0.92);
      const late = check(plan, { reason: "too_hard", weeks: 1 }, friday);
      expect(ratio(late, 3)).toBe(1);
      expect(ratio(late, 4)).toBeLessThanOrEqual(0.92);
      const two = check(plan, { reason: "too_hard", weeks: 2 }, monday).updatedPlan;
      expect(minutes(week(two, 3).sessions)).toBeLessThan(minutes(week(plan, 2).sessions));
      noJump(two, 3);
    });

    test("too hard never leaves an easy run ahead longer than the long run of its week", () => {
      const plan = plans[distance];
      for (let day = START; day <= dateOf(plan, plan.totalWeeks - 1, 6); day = addDaysToDate(day, 1)) for (const weeks of [1, 2] as const) {
        const after = check(plan, { reason: "too_hard", weeks }, day).updatedPlan;
        for (const w of after.weeks) {
          const long = w.sessions.find((s) => s.sessionType === "long_run")?.estimatedDurationMin ?? Infinity;
          const ahead = w.sessions.filter((s) => isRun(s) && !s.isKeySession && dateOf(plan, w.weekNumber, s.dayOfWeek) >= day);
          expect(ahead.filter((s) => s.estimatedDurationMin > long)).toEqual([]);
        }
      }
    });

    test("too easy raises within the weekly increase and the peak", () => {
      const plan = plans[distance];
      const km = (p: TrainingPlan, n: number) => week(p, n).targetKm!;
      let raised = 0;
      for (const w of plan.weeks.slice(0, -3)) {
        const p = check(plan, { reason: "too_easy", weeks: 2 }, dateOf(plan, w.weekNumber, 2));
        raised += p.changes.length;
        for (const n of new Set(p.changes.map((c) => c.weekNumber))) {
          expect(week(plan, n).isRecoveryWeek).toBe(false);
          const previous = p.updatedPlan.weeks.filter((x) => x.weekNumber < n && !x.isRecoveryWeek).at(-1);
          expect(km(p.updatedPlan, n)).toBeGreaterThanOrEqual(km(plan, n) - 1);
          expect(km(p.updatedPlan, n)).toBeLessThanOrEqual(Math.max(...plan.weeks.map((x) => x.targetKm ?? 0)) + 1);
          if (previous) expect(km(p.updatedPlan, n)).toBeLessThanOrEqual(km(p.updatedPlan, previous.weekNumber) * 1.1 + 2);
        }
        const one = check(plan, { reason: "too_easy", weeks: 1 }, dateOf(plan, w.weekNumber, 2));
        expect(new Set(one.changes.map((c) => c.weekNumber)).size).toBeLessThanOrEqual(1);
      }
      expect(raised).toBeGreaterThan(0);
    });

    test("every request, from every day of the plan, keeps its promises", () => {
      const plan = plans[distance];
      const end = dateOf(plan, plan.totalWeeks, 6);
      for (let day = START; day <= end; day = addDaysToDate(day, 5)) {
        for (const length of [1, 2, 5, 6, 7, 13, 14, 30]) {
          const range = { from: day, to: addDaysToDate(day, length - 1) };
          for (const mode of ["none", "light"] as const) check(plan, { reason: "holiday", ...range, mode }, day);
          for (const kind of ["fatigue", "pain", "illness"] as const) check(plan, { reason: "rest", ...range, kind }, day);
        }
        for (const weeks of [1, 2] as const) for (const reason of ["too_easy", "too_hard"] as const) check(plan, { reason, weeks }, day);
      }
    });
  });
}

describe("the way back", () => {
  const today = START;
  const windowsAfter = (days: number) => {
    const plan = plans.marathon;
    const from = dateOf(plan, 4, 0);
    return check(plan, { reason: "rest", from, to: addDaysToDate(from, days - 1), kind: "illness" }, today).returns;
  };

  test("nothing up to 5 days, a week from 6, three weeks from 14, five beyond four weeks", () => {
    const length = (days: number) => windowsAfter(days).flatMap(eachDay).length;
    expect([1, 5, 6, 13, 14, 28, 29].map(length)).toEqual([0, 0, 7, 7, 21, 21, 35]);
  });

  test("a break that ended yesterday still gets its return week", () => {
    const now = "2026-01-26";
    const p = check(plans.semi, { reason: "rest", from: "2026-01-19", to: "2026-01-25", kind: "illness" }, now);
    expect(p.returns).toEqual([{ from: "2026-01-26", to: "2026-02-01" }]);
    expect(p.changes.length).toBeGreaterThan(0);
  });

  test("dates made longer ease from the full length, not twice over", () => {
    const plan = plans.marathon;
    const from = dateOf(plan, 5, 0);
    const once = check(plan, { reason: "holiday", from, to: addDaysToDate(from, 6), mode: "none" }, today).updatedPlan;
    const longer = { reason: "holiday", from, to: addDaysToDate(from, 8), mode: "none" } as const;
    const twice = check(once, longer, today).updatedPlan;
    const direct = check(plan, longer, today).updatedPlan;
    const [a, b] = [addDaysToDate(from, 9), addDaysToDate(from, 13)];
    expect(Math.abs(minutes(on(twice, a, b)) - minutes(on(direct, a, b)))).toBeLessThanOrEqual(40); // one easy run: the hard session of the first return week is gone already
  });

  test("after two weeks off, the plan climbs from the last full week and skips no step", () => {
    const plan = plans.semi;
    const p = check(plan, { reason: "holiday", from: dateOf(plan, 6, 0), to: dateOf(plan, 7, 6), mode: "none" }, dateOf(plan, 5, 6)).updatedPlan;
    noJump(p, 8);
    const name = (s: PlanSession) => `${s.workoutId} ${s.scaledRepetitions ?? 1}`;
    const steps = [...new Set(plan.weeks.filter((w) => w.phase !== "taper").flatMap((w) => w.sessions.filter((s) => s.isKeySession && s.dayOfWeek === 2).map(name)))];
    let reached = -1;
    for (const w of p.weeks.filter((w) => w.phase !== "taper")) for (const s of w.sessions.filter((s) => s.isKeySession && s.dayOfWeek === 2)) {
      expect(steps.indexOf(name(s))).toBeLessThanOrEqual(reached + 1);
      reached = Math.max(reached, steps.indexOf(name(s)));
    }
    expect(reached).toBeGreaterThan(0);
  });

  test("skipped sessions before the break count as part of it", () => {
    const plan = plans.marathon;
    const [from, to] = [dateOf(plan, 9, 0), dateOf(plan, 10, 6)];
    const request: AdaptRequest = { reason: "rest", kind: "illness", from, to };
    const skip = (weeks: number[], which: (s: PlanSession) => boolean = () => true) => {
      const copy = structuredClone(plan);
      for (const w of copy.weeks.filter((x) => weeks.includes(x.weekNumber))) for (const s of w.sessions) if (which(s)) s.status = "skipped";
      return copy;
    };
    const back = (p: TrainingPlan) => proposeAdaptation(p, request, from);
    const after = (p: TrainingPlan) => back(p).updatedPlan.weeks.filter((w) => w.weekNumber > 10 && w.phase !== "taper" && !isRecoveryAfterRace(p, w)).map((w) => minutes(w.sessions));
    const total = (p: TrainingPlan) => after(p).reduce((a, b) => a + b, 0);
    // Six weeks without running: five weeks to come back, and lower every week
    expect(back(skip([5, 6, 7, 8])).returns.flatMap(eachDay)).toHaveLength(35);
    after(skip([5, 6, 7, 8])).forEach((min, i) => expect(min).toBeLessThan(after(plan)[i]));
    // Fewer sessions run, lower return: all of them, some of them, none
    const some = skip([6, 7, 8], (s) => s.dayOfWeek < 4);
    expect(total(some)).toBeLessThan(total(plan));
    expect(total(skip([5, 6, 7, 8]))).toBeLessThan(total(some));
    // From the first day of the plan too
    expect(total(skip([1, 2, 3, 4, 5, 6, 7, 8]))).toBeLessThan(total(some));
    // Closed as done, or never closed, the way back is the same
    const done = structuredClone(plan);
    for (const w of done.weeks.slice(0, 8)) for (const s of w.sessions) s.status = "completed";
    expect(after(done)).toEqual(after(plan));
    // Three days in bed after two skipped weeks are more than two weeks off
    const short: AdaptRequest = { ...request, to: addDaysToDate(from, 2) };
    expect(proposeAdaptation(plan, short, from).returns).toEqual([]);
    expect(proposeAdaptation(skip([7, 8]), short, from).returns.flatMap(eachDay)).toHaveLength(21);
  });

  test("a pain of five days gets a return week without a hard session", () => {
    const plan = plans.semi;
    const p = check(plan, { reason: "rest", kind: "pain", from: dateOf(plan, 6, 2), to: dateOf(plan, 6, 6) }, dateOf(plan, 6, 2)).updatedPlan;
    expect(week(p, 6).sessions.filter((s) => s.dayOfWeek === 2 || s.dayOfWeek === 3)).toEqual([]);
    expect(week(p, 7).sessions.some((s) => s.isKeySession)).toBe(false);
    noJump(p, 7);
  });

  test("after two weeks of pain, the first run back is not much longer than the others", () => {
    const plan = plans.semi;
    const after = check(plan, { reason: "rest", kind: "pain", from: dateOf(plan, 5, 0), to: dateOf(plan, 6, 6) }, dateOf(plan, 5, 0)).updatedPlan;
    const minutes = week(after, 7).sessions.filter(isRun).map((s) => s.estimatedDurationMin).sort((a, b) => a - b);
    expect(minutes.length).toBeGreaterThan(1);
    expect(minutes.at(-1)!).toBeLessThanOrEqual(Math.max(20, minutes.at(-2)!) * 1.5);
  });

  test("after a pain the long run grows by 20 minutes a week at most, and the first week back has none", async () => {
    const plan = await generatePlan({ id: "x", createdAt: "2027-01-04T00:00:00.000Z", startDate: "2027-01-04", raceDate: "2027-03-28", raceDistance: "trail_short", runnerLevel: "intermediate", daysPerWeek: 4, longRunDay: 6, planPurpose: "race", trainingGoal: "finish", currentWeeklyKm: 33, elevationGain: 1200 } as never);
    const after = proposeAdaptation(plan, { reason: "rest", from: "2027-02-10", to: "2027-02-14", kind: "pain" }, "2027-02-10").updatedPlan;
    const longest = [7, 8, 9, 10].map((n) => Math.max(...after.weeks[n - 1].sessions.filter((s) => s.sessionType !== "strength").map((s) => s.estimatedDurationMin)));
    expect(after.weeks[6].sessions.some((s) => s.sessionType === "long_run" || s.isKeySession)).toBe(false);
    // Little time left: no hill nor hard pace on that joint before the race, and the runner is told
    const hard = after.weeks.slice(6).flatMap((w) => w.sessions.filter((s) => s.isKeySession && !s.workoutId.startsWith("__") && s.sessionType !== "long_run").map((s) => s.workoutId));
    expect(new Set(hard)).toEqual(new Set(["FAR-018"]));
    const risk = (from: string, to: string, kind: "pain" | "illness") => proposeAdaptation(plan, { reason: "rest", from, to, kind }, from).goalAtRisk;
    expect([risk("2027-02-10", "2027-02-14", "pain"), risk("2027-01-18", "2027-01-20", "pain"), risk("2027-02-08", "2027-02-14", "illness"), risk("2027-02-08", "2027-02-21", "illness")]).toEqual([true, false, false, true]);
    longest.forEach((min, i) => { if (i > 0) expect(min, `${longest}`).toBeLessThanOrEqual(longest[i - 1] + 21); });
  });

  test("light weeks ease back in too, from more than a week", () => {
    const km = (p: TrainingPlan, n: number) => week(p, n).sessions.filter(isRun).reduce((t, s) => t + (s.targetDistanceKm ?? 0), 0);
    const requests = [
      ["light", (from: string, to: string): AdaptRequest => ({ reason: "holiday", from, to, mode: "light" })],
      ["fatigue", (from: string, to: string): AdaptRequest => ({ reason: "rest", from, to, kind: "fatigue" })],
    ] as const;
    for (const [name, request] of requests) for (const [distance] of RACES) {
      const plan = plans[distance];
      const length = (days: number) => check(plan, request(dateOf(plan, 4, 0), addDaysToDate(dateOf(plan, 4, 0), days - 1)), today).returns.flatMap(eachDay).length;
      expect([7, 8, 13, 14].map(length), `${name} ${distance}`).toEqual(name === "light" ? [0, 7, 7, 21] : [0, 7, 7, 7]);
      for (const weeks of [2, 3]) {
        const p = check(plan, request(dateOf(plan, 4, 0), dateOf(plan, 3 + weeks, 6)), today).updatedPlan;
        const back = 4 + weeks;
        // No full hard session, and neither a jump from the light weeks nor a step below them
        expect(week(p, back).sessions.filter((s) => s.isKeySession && isRun(s) && s.workoutId !== "FAR-018"), `${name} ${distance} ${weeks}`).toEqual([]);
        expect(km(p, back) / km(p, back - 1), `${name} ${distance} ${weeks}`).toBeLessThanOrEqual(name === "light" ? 2 : 1.15);
        if (week(plan, back).phase !== "taper") expect(km(p, back)).toBeGreaterThanOrEqual(km(p, back - 1) * 0.85);
        noJump(p, back);
      }
    }
  });

  test("the same break declared twice is eased once", () => {
    for (const [distance] of RACES) for (const days of [3, 7, 14, 30]) for (const kind of ["illness", "pain", "fatigue", "light"] as const) for (const now of [today, dateOf(plans[distance], 5, 3)]) {
      const plan = plans[distance];
      const [from, to] = [dateOf(plan, 5, 0), addDaysToDate(dateOf(plan, 5, 0), days - 1)];
      const request: AdaptRequest = kind === "light" ? { reason: "holiday", mode: "light", from, to } : { reason: "rest", kind, from, to };
      const once = check(plan, request, now).updatedPlan;
      expect(check(once, request, now).changes, `${distance} ${days} ${kind} ${now}`).toEqual([]);
    }
  });

  test("the same days off saved again change nothing more", () => {
    const plan = plans.semi;
    const first = check(plan, { reason: "holiday", from: dateOf(plan, 5, 0), to: dateOf(plan, 6, 6), mode: "none" }, today);
    const again = check(first.updatedPlan, { reason: "unavailable", days: first.updatedPlan.config.unavailabilities! }, today);
    expect(again.changes).toEqual([]);
    expect(again.daysOffChanged).toBe(false);
  });
});

describe("the edges", () => {
  test("dates in the race week are said, and leave it alone", () => {
    const plan = plans["10K"];
    const p = check(plan, { reason: "holiday", from: "2026-03-10", to: "2026-03-12", mode: "none" }, "2026-03-02");
    expect(p.raceWeekKept).toBe(true);
    expect(p.changes).toEqual([]);
    expect(p.daysOffChanged).toBe(true);
  });

  test("after the race, days off empty the recovery weeks and nothing else changes there", () => {
    const plan = plans.marathon;
    const [w] = plan.weeks.filter((x) => isRecoveryAfterRace(plan, x));
    const range = { from: dateOf(plan, w.weekNumber, 0), to: dateOf(plan, w.weekNumber, 6) };
    expect(week(check(plan, { reason: "holiday", ...range, mode: "none" }, range.from).updatedPlan, w.weekNumber).sessions).toEqual([]);
    expect(check(plan, { reason: "rest", ...range, kind: "fatigue" }, range.from).changes).toEqual([]);
    expect(check(plan, { reason: "too_hard", weeks: 2 }, range.from).changes).toEqual([]);
  });

  test("closed sessions stay, on a day off too", () => {
    const plan = structuredClone(plans.semi);
    const done = week(plan, 4).sessions[0];
    done.status = "completed";
    const date = dateOf(plan, 4, done.dayOfWeek);
    const p = check(plan, { reason: "unavailable", days: eachDay({ from: date, to: addDaysToDate(date, 6) }).map((d) => ({ date: d })) }, date);
    expect(on(p.updatedPlan, date, date)).toEqual([done]);
  });

  test("a plan without distances, without dates, or empty", () => {
    const bare = (sessions: PlanSession[]): TrainingPlan => ({
      id: "free", name: "Free", nameEn: "Free", totalWeeks: 2, phases: [],
      config: { id: "free", daysPerWeek: 3, createdAt: `${START}T10:00:00.000Z`, planMode: "free" },
      weeks: [1, 2].map((weekNumber) => ({ weekNumber, phase: "base", isRecoveryWeek: false, volumePercent: 100, sessions: structuredClone(sessions) })),
    });
    const run: PlanSession = { dayOfWeek: 2, workoutId: "END-001", sessionType: "endurance", isKeySession: false, estimatedDurationMin: 50, precision: "loose" };
    const hard = proposeAdaptation(bare([run]), { reason: "too_hard", weeks: 1 }, START).updatedPlan;
    expect(week(hard, 1).sessions[0]).toMatchObject({ estimatedDurationMin: 45, precision: "fixed" });
    expect(week(hard, 1).volumePercent).toBe(90);
    for (const reason of ["too_easy", "too_hard"] as const) expect(proposeAdaptation(bare([]), { reason, weeks: 2 }, START).changes).toEqual([]);
    const off = proposeAdaptation(bare([run]), { reason: "holiday", from: START, to: "2026-01-18", mode: "none" }, START).updatedPlan;
    expect(off.weeks.map((w) => [w.sessions.length, w.volumePercent])).toEqual([[0, 0], [0, 0]]);
  });

  test("ranges, whatever the order, and a mistyped year does not run away", () => {
    expect(toRanges([])).toEqual([]);
    expect(toRanges(["2026-03-01", "2026-02-28", "2026-03-03", "2026-02-28"])).toEqual([{ from: "2026-02-28", to: "2026-03-01" }, { from: "2026-03-03", to: "2026-03-03" }]);
    expect(eachDay({ from: "2026-01-02", to: "2026-01-01" })).toEqual([]);
    expect(eachDay({ from: "2026-01-01", to: "9999-01-01" })).toHaveLength(731);
  });

  test("a written plan keeps its one easy run", async () => {
    const plan = await generatePlan({
      id: "written", createdAt: `${START}T00:00:00.000Z`, startDate: START, raceDistance: "semi", raceDate: "2026-04-05",
      runnerLevel: "beginner", daysPerWeek: 4, longRunDay: 6, vma: 11, includeStrength: true,
    } as AssistedPlanConfig);
    let swapped = 0;
    const own = new Set(plan.weeks.flatMap((w) => w.sessions.map((s) => s.workoutId)));
    for (const w of plan.weeks.slice(0, -1)) {
      const range = { from: dateOf(plan, w.weekNumber, 0), to: dateOf(plan, w.weekNumber, 6) };
      for (const request of [{ reason: "rest", kind: "fatigue" }, { reason: "holiday", mode: "light" }, { reason: "holiday", mode: "none" }]) {
        for (const c of proposeAdaptation(plan, { ...request, ...range } as AdaptRequest, range.from).changes) {
          if (c.kind !== "swapped" || c.workoutId!.startsWith("STR-")) continue;
          swapped++;
          expect(own.has(c.toWorkoutId!)).toBe(true);
        }
      }
    }
    expect(swapped).toBeGreaterThan(10);
  });

  test("every session it can put in is in the catalogue", async () => {
    for (const id of ADAPT_SESSION_IDS) expect((await getWorkoutById(id))?.id).toBe(id);
  });
});

describe("saved plans", () => {
  const today = "2026-01-21";
  const apply = (id: string, request: AdaptRequest, shown: AdaptProposal) =>
    withUndoSnapshot(id, "adaptation", "x", "x", (m) => {
      if (!applyAdaptation(m, request, shown, today)) throw new Error("stale");
      return shown.changes;
    });

  for (const [distance] of RACES) {
    test(`${distance}: Apply writes the preview, undo gives the plan back byte for byte`, () => {
      const requests: AdaptRequest[] = [
        { reason: "holiday", from: "2026-02-02", to: "2026-02-15", mode: "none" },
        { reason: "holiday", from: "2026-02-02", to: "2026-02-08", mode: "light" },
        { reason: "unavailable", days: [{ date: "2026-02-03", reason: "work", note: "é | \\ \"🏃\"" }] },
        { reason: "rest", from: today, to: "2026-01-27", kind: "fatigue" },
        { reason: "rest", from: today, to: "2026-01-27", kind: "pain" },
        { reason: "rest", from: today, to: "2026-01-27", kind: "illness" },
        { reason: "too_hard", weeks: 2 },
        { reason: "too_easy", weeks: 2 },
      ];
      for (const request of requests) {
        localStorage.clear();
        savePlan(plans[distance]);
        getPlan(plans[distance].id);
        const bytes = localStorage.getItem("zoned-plans");
        const shown = proposeAdaptation(getPlan(plans[distance].id)!, request, today);
        expect(apply(plans[distance].id, request, shown)).toBe(true);
        const { _lastUndoableChange, ...written } = getPlan(plans[distance].id)!;
        const plain = (value: unknown) => JSON.parse(JSON.stringify(value));
        expect(plain(written)).toEqual(plain({ ...shown.updatedPlan, _lastUndoableChange: undefined }));
        expect(_lastUndoableChange?.changes).toEqual(shown.changes);
        expect(undoLastChange(plans[distance].id)).toBe(true);
        expect(localStorage.getItem("zoned-plans")).toBe(bytes);
      }
    });
  }

  test("a plan that moved on since the preview is not written", () => {
    const plan = plans["10K"];
    savePlan(plan);
    const request: AdaptRequest = { reason: "too_hard", weeks: 1 };
    const shown = proposeAdaptation(getPlan(plan.id)!, request, today);
    const other = getPlan(plan.id)!;
    week(other, planWeekOfDate(START, today)).sessions.pop();
    savePlan(other);
    const bytes = localStorage.getItem("zoned-plans");
    expect(apply(plan.id, request, shown)).toBe(false);
    expect(localStorage.getItem("zoned-plans")).toBe(bytes);
  });

  test("undo points do not pile up", () => {
    const plan = plans["10K"];
    savePlan(plan);
    const sizes = [1, 2, 3].map(() => {
      const request: AdaptRequest = { reason: "too_hard", weeks: 1 };
      apply(plan.id, request, proposeAdaptation(getPlan(plan.id)!, request, today));
      return localStorage.getItem("zoned-plans")!.length;
    });
    expect(getPlan(plan.id)!._lastUndoableChange!.before._lastUndoableChange).toBeUndefined();
    expect(sizes[2]).toBeLessThan(sizes[0] * 1.1);
  });

  test("days off of the old manager open unchanged, and the first request deals with them", () => {
    const old: Unavailability[] = [{ date: "2026-02-03", reason: "travel" }, { date: "2026-02-04", reason: "injury", note: "genou" }, { date: "2026-01-06" }];
    const plan = { ...plans.semi, config: { ...plans.semi.config, unavailabilities: old } };
    savePlan(plan);
    expect(JSON.parse(JSON.stringify(getPlan(plan.id)!.config.unavailabilities))).toEqual(old);
    const p = check(getPlan(plan.id)!, { reason: "unavailable", days: old }, today);
    expect(on(p.updatedPlan, "2026-02-03", "2026-02-04")).toEqual([]);
    expect(on(p.updatedPlan, "2026-01-06", "2026-01-06").length).toBeGreaterThan(0);
  });

  test("taking days off back brings no session back, and says the list changes", () => {
    const first = check(plans.semi, { reason: "unavailable", days: [{ date: "2026-02-03" }] }, today).updatedPlan;
    const p = check(first, { reason: "unavailable", days: [] }, today);
    expect([p.changes.length, p.daysOffChanged, p.updatedPlan.config.unavailabilities?.length]).toEqual([0, true, 0]);
  });
});

describe("suggestReason", () => {
  const today = "2026-01-21";
  const close = (fill: (s: PlanSession, i: number) => void) => {
    const plan = structuredClone(plans.semi);
    week(plan, 2).sessions.forEach(fill);
    return suggestReason(plan, today);
  };
  test("reads why sessions were skipped, then how they felt", () => {
    expect(suggestReason(plans.semi, today)).toBeNull();
    expect(close((s) => Object.assign(s, { status: "skipped", skipReason: "illness" }))).toEqual({ reason: "rest", kind: "illness" });
    expect(close((s) => Object.assign(s, { status: "skipped", skipReason: "weather" }))).toBeNull();
    expect(close((s) => Object.assign(s, { status: "completed", rpe: 9 }))).toEqual({ reason: "too_hard" });
    expect(close((s) => Object.assign(s, { status: "completed", rpe: 3 }))).toEqual({ reason: "too_easy" });
    expect(close((s, i) => i < 2 && Object.assign(s, { status: "completed", rpe: 10 }))).toBeNull();
  });
});

describe("found by review", () => {
  const closed = (plan: TrainingPlan, n: number, rpe: number): TrainingPlan => ({
    ...plan,
    weeks: plan.weeks.map((w) => (w.weekNumber === n ? { ...w, sessions: w.sessions.map((s) => ({ ...s, status: "completed" as const, rpe })) } : w)),
  });
  /** The plan with one more session in place of whatever its day held. */
  const placed = (plan: TrainingPlan, n: number, list: PlanSession[]): TrainingPlan => ({
    ...plan,
    weeks: plan.weeks.map((w) => (w.weekNumber === n ? { ...w, sessions: list } : w)),
  });
  const key = (dayOfWeek: number, estimatedDurationMin: number): PlanSession => ({ dayOfWeek, workoutId: "VMA-001", sessionType: "vo2max", isKeySession: true, estimatedDurationMin });

  test("closing an old week leaves the days already past alone", () => {
    const plan = closed(plans.marathon, 1, 9);
    expect(computeAdaptation(plan, 1, dateOf(plan, 3, 2)).updatedPlan.weeks[1]).toEqual(plan.weeks[1]);
    const today = dateOf(plan, 2, 2);
    const { updatedPlan, sessionChanges } = computeAdaptation(plan, 1, today);
    expect(sessionChanges.length).toBeGreaterThan(0);
    expect(on(updatedPlan, "0000", addDaysToDate(today, -1))).toEqual(on(plan, "0000", addDaysToDate(today, -1)));
  });

  test("the same cut asked twice is made once", () => {
    const plan = closed(plans.marathon, 1, 8.3);
    for (const [distance] of RACES) {
      for (const w of plans[distance].weeks) {
        const base = closed(plans[distance], w.weekNumber, 8.3);
        const once = computeAdaptation(base, w.weekNumber, "").updatedPlan;
        expect(computeAdaptation(once, w.weekNumber, "").sessionChanges).toEqual([]);
        for (const weeks of [1, 2] as const) {
          const today = dateOf(base, w.weekNumber, 2);
          const hard = check(base, { reason: "too_hard", weeks }, today).updatedPlan;
          expect(check(hard, { reason: "too_hard", weeks }, today).changes).toEqual([]);
        }
      }
    }
    // Harder than first said: down to the new figure, not on top of the first cut.
    const today = dateOf(plan, 1, 2);
    const first = check(plan, { reason: "too_hard", weeks: 1 }, today).updatedPlan;
    const then = check(first, { reason: "too_hard", weeks: 2 }, today).updatedPlan;
    expect(minutes(week(then, 2).sessions)).toBe(minutes(week(check(plan, { reason: "too_hard", weeks: 2 }, today).updatedPlan, 2).sessions));
  });

  test("a race kept on a day off still counts for the spacing", () => {
    const race: PlanSession = { ...key(6, 45), workoutId: "__intermediate_race__", sessionType: "race_specific" };
    const plan = placed(plans.marathon, 5, [key(3, 45), race]);
    const days = [0, 1, 2, 3, 4, 6].map((d) => ({ date: dateOf(plan, 5, d) }));
    const p = check(plan, { reason: "unavailable", days }, "2026-01-21");
    expect(week(p.updatedPlan, 5).sessions).toEqual([race]);
  });

  test("a session shorter than the usual floor never grows", () => {
    const n = plans.marathon.weeks.find((w) => w.phase === "taper")!.weekNumber;
    const strength: PlanSession = { dayOfWeek: 3, workoutId: "STR-001", sessionType: "strength", isKeySession: false, estimatedDurationMin: 12 };
    const plan = placed(plans.marathon, n, [key(1, 15), strength]);
    const range = { from: dateOf(plan, n, 0), to: dateOf(plan, n, 6) };
    const left = (kind: "fatigue" | "pain") => check(plan, { reason: "rest", kind, ...range }, "2026-01-21").updatedPlan.weeks[n - 1].sessions.map((s) => s.estimatedDurationMin);
    expect(left("fatigue")).toEqual([15, 12]);
    // The first two days of a pain are rest
    expect(left("pain")).toEqual([12]);
  });
});

test("a resized session restates its own figures in the notes, in every language", () => {
  const session = {
    dayOfWeek: 6, workoutId: "LR-001", sessionType: "long_run", isKeySession: false, estimatedDurationMin: 90, targetDistanceKm: 15,
    notes: "Allure endurance : 5:50 - 6:10/km\n4 répétitions\nSortie longue : 15 km (~90 min)\nDénivelé : ~300 m D+",
    notesEs: "Tirada larga: 15 km (~90 min)",
  } as PlanSession;
  const shorter = resizeSession(session, 60);
  expect(shorter.notes).toBe("Allure endurance : 5:50 - 6:10/km\nSortie longue : 10 km (~60 min)\nDénivelé : ~200 m D+");
  expect(shorter.notesEs).toBe("Tirada larga: 10 km (~60 min)");
  expect(shorter.notesEn).toBeUndefined();
  expect(resizeSession(session, 90)).toBe(session);
});
