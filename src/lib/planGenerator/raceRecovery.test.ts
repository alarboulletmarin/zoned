/** The weeks after the goal race, and what the debrief makes of them (#297). */
import { beforeAll, describe, expect, test } from "bun:test";
import { getWorkoutById } from "@/data/workouts";
import { addDaysToDate } from "@/lib/planDates";
import { isPlanEnded, preparationWeeks } from "@/lib/planUtils";
import { normalizeStoredPlan } from "@/lib/planSchema";
import { decodeSharedPlan, encodeSharedPlan } from "@/lib/share/planShare";
import type { AssistedPlanConfig, PlanSession, RaceBodyState, RaceDebrief, RaceDistance, RaceOutcome, TrainingPlan } from "@/types/plan";
import { computeAdaptation } from "./adapt";
import { auditPlan } from "./audit";
import { generatePlan } from "./index";
import {
  RECOVERY_SESSION_IDS,
  adaptRaceRecovery,
  addRaceRecovery,
  applyRaceRecovery,
  hasRaceRecovery,
  isImpactRun,
  mergeDebrief,
  raceRecoveryProfile,
  removeRaceRecovery,
  withoutRaceDebrief,
} from "./raceRecovery";

const START = "2027-01-04";
const PREP: Record<RaceDistance, number> = {
  "5K": 8, "10K": 10, semi: 12, marathon: 16, trail_short: 12, trail: 16, ultra: 20,
};
const WEEKS: Record<RaceDistance, number> = {
  "5K": 1, "10K": 1, semi: 1, marathon: 2, trail_short: 1, trail: 2, ultra: 3,
};
const DISTANCES = Object.keys(PREP) as RaceDistance[];

/** `dow` 0-6: the weekday of the race, in the last week of the preparation. */
function configFor(raceDistance: RaceDistance, dow = 6, extra: Partial<AssistedPlanConfig> = {}): AssistedPlanConfig {
  return {
    id: "r", createdAt: `${START}T00:00:00.000Z`, startDate: START,
    raceDate: addDaysToDate(START, (PREP[raceDistance] - 1) * 7 + dow),
    raceDistance, runnerLevel: "intermediate", daysPerWeek: 4, longRunDay: 6, vma: 15, ...extra,
  };
}
const debrief = (outcome: RaceOutcome, body: RaceBodyState, extra: Partial<RaceDebrief> = {}): RaceDebrief =>
  ({ outcome, body, savedAt: "2027-06-01T08:00:00.000Z", ...extra });

const plans = {} as Record<RaceDistance, TrainingPlan>;
beforeAll(async () => {
  for (const d of DISTANCES) plans[d] = await generatePlan(configFor(d));
});

const recoveryOf = (plan: TrainingPlan) => plan.weeks.slice(preparationWeeks(plan));
const mondayAfter = (d: RaceDistance) => addDaysToDate(START, PREP[d] * 7);
/** Runs of the recovery, with their day counted from the Monday after the race. */
const runsOf = (plan: TrainingPlan) =>
  recoveryOf(plan).flatMap((w, i) => w.sessions.filter(isImpactRun).map((s) => ({ day: i * 7 + s.dayOfWeek + 1, s })));
const answer = (d: RaceDistance, answers: RaceDebrief) =>
  adaptRaceRecovery({ ...plans[d], raceDebrief: answers }, mondayAfter(d));

describe("recovery weeks after the goal race", () => {
  for (const d of DISTANCES) {
    test(`${d}: ${WEEKS[d]} week(s), rest first, easy, in the plan's figures`, async () => {
      const plan = plans[d];
      const weeks = recoveryOf(plan);
      expect(weeks).toHaveLength(WEEKS[d]);
      expect(plan.totalWeeks).toBe(PREP[d] + WEEKS[d]);
      expect(plan.weeks.map((w) => w.weekNumber)).toEqual(plan.weeks.map((_, i) => i + 1));
      expect(plan.phases.at(-1)).toEqual({ phase: "recovery", startWeek: PREP[d] + 1, endWeek: plan.totalWeeks });
      expect(plan.config.endDate).toBe(addDaysToDate(START, plan.totalWeeks * 7 - 1));

      expect(weeks[0].sessions.some((s) => s.dayOfWeek === 0)).toBe(false);
      for (const week of weeks) {
        expect(week.isRecoveryWeek).toBe(true);
        expect(week.targetKm!).toBeLessThanOrEqual(plan.peakWeeklyKm! * 0.65);
        expect(new Set(week.sessions.map((s) => s.workoutId)).size).toBe(week.sessions.length);
        for (const s of week.sessions) {
          expect(s.isKeySession).toBe(false);
          expect(["recovery", "strength"]).toContain(s.sessionType);
          expect(RECOVERY_SESSION_IDS.has(s.workoutId)).toBe(true);
          expect(s.estimatedDurationMin).toBeLessThanOrEqual(40);
        }
      }
      expect(auditPlan(plan).filter((f) => f.code === "RACE_DAY_NOT_LAST_WEEK" || f.weekNumber > PREP[d])).toEqual([]);
    });

    test(`${d}: the preparation is the plan without recovery, week for week`, async () => {
      const without = await generatePlan(configFor(d, 6, { raceRecovery: false }));
      expect(without.totalWeeks).toBe(PREP[d]);
      expect(plans[d].weeks.slice(0, PREP[d])).toEqual(without.weeks);
    });
  }

  test("every session exists in the catalogue", async () => {
    for (const id of RECOVERY_SESSION_IDS) expect((await getWorkoutById(id))?.id).toBe(id);
  });

  test("a race on any weekday: the recovery starts the Monday after", async () => {
    for (let dow = 0; dow < 7; dow++) {
      const plan = await generatePlan(configFor("10K", dow));
      expect(preparationWeeks(plan)).toBe(10);
      expect(plan.totalWeeks).toBe(11);
      const race = plan.weeks[9].sessions.find((s) => s.workoutId === "__race_day__")!;
      expect(race.dayOfWeek).toBe(dow);
      expect(plan.weeks[9].sessions.every((s) => s.dayOfWeek <= dow)).toBe(true);
    }
  });

  test("a runner on small weeks gets shorter jogs, never under 20 minutes", async () => {
    const plan = await generatePlan(configFor("5K", 6, { runnerLevel: "beginner", daysPerWeek: 3, vma: 9, currentWeeklyKm: 5 }));
    const minutes = runsOf(plan).map((r) => r.s.estimatedDurationMin);
    expect(Math.min(...minutes)).toBeGreaterThanOrEqual(20);
    expect(recoveryOf(plan)[0].targetKm!).toBeLessThan(plan.peakWeeklyKm!);
  });

  test("no recovery without a goal race", async () => {
    const plan = await generatePlan({ ...configFor("10K"), planPurpose: "base_building", totalWeeksOverride: 8 });
    expect(hasRaceRecovery(plan)).toBe(false);
    expect(plan.totalWeeks).toBe(8);
  });

  test("the plan ends with the recovery, not on race day", () => {
    const plan = plans.marathon;
    const end = plan.config.endDate!;
    expect(isPlanEnded(plan, new Date(`${addDaysToDate(plan.config.raceDate!, 1)}T12:00:00`))).toBe(false);
    expect(isPlanEnded(plan, new Date(`${end}T12:00:00`))).toBe(false);
    expect(isPlanEnded(plan, new Date(`${addDaysToDate(end, 1)}T12:00:00`))).toBe(true);
  });

  test("the RPE adaptation leaves the recovery to the debrief", () => {
    const plan = structuredClone(plans.marathon);
    for (const s of plan.weeks[PREP.marathon].sessions) Object.assign(s, { status: "completed", rpe: 10 });
    for (const s of plan.weeks[PREP.marathon - 1].sessions) Object.assign(s, { status: "completed", rpe: 10 });
    expect(computeAdaptation(plan, PREP.marathon, "").adapted).toBe(false);
    expect(computeAdaptation(plan, PREP.marathon + 1, "").adapted).toBe(false);
  });
});

describe("the debrief sets how much stays easy", () => {
  for (const d of DISTANCES) {
    for (const outcome of ["better", "as_planned"] as const) {
      test(`${d}, ${outcome} and fine: ordinary running comes back before the end`, () => {
        const { updatedPlan, changes } = answer(d, debrief(outcome, "fine"));
        const from = raceRecoveryProfile(d).normalRunFromDay;
        const runs = runsOf(updatedPlan);
        const normal = runs.filter((r) => r.s.sessionType === "endurance");
        expect(normal.length).toBeGreaterThan(0);
        expect(normal.every((r) => r.day >= from)).toBe(true);
        expect(runs.filter((r) => r.day < from).every((r) => r.s.sessionType === "recovery")).toBe(true);
        expect(runs[0].s.sessionType).toBe("recovery");
        expect(runs.every((r) => !r.s.isKeySession)).toBe(true);
        expect(changes.map((c) => c.kind)).toEqual(normal.map(() => "swapped"));
      });
    }
    for (const [outcome, body] of [["hard", "fine"], ["better", "soreness"], ["as_planned", "soreness"], ["hard", "soreness"]] as const) {
      test(`${d}, ${outcome} and ${body}: the whole period stays easy`, () => {
        const { updatedPlan, changes } = answer(d, debrief(outcome, body));
        expect(changes).toEqual([]);
        expect(runsOf(updatedPlan).every((r) => r.s.sessionType === "recovery")).toBe(true);
      });
    }
    test(`${d}, localised pain: no run until it is gone`, () => {
      const { updatedPlan, changes } = answer(d, debrief("better", "pain"));
      expect(runsOf(updatedPlan)).toEqual([]);
      expect(recoveryOf(updatedPlan).every((w) => w.targetKm === 0 && w.sessions.length > 0)).toBe(true);
      // The first run, and after an ultra the last one, give way to rest.
      expect(changes.filter((c) => c.kind === "removed")).toHaveLength(d === "ultra" ? 2 : 1);
      // Nothing left that a statistic would count as running.
      for (const w of recoveryOf(updatedPlan)) for (const s of w.sessions) {
        expect(s.sessionType === "strength" || s.discipline === "cycling" || s.discipline === "swimming").toBe(true);
      }
      for (const week of recoveryOf(updatedPlan)) {
        expect(new Set(week.sessions.map((s) => s.workoutId)).size).toBe(week.sessions.length);
      }

      // Gone at once: the weeks are the default ones again.
      const goneAt = mondayAfter(d);
      const back = adaptRaceRecovery({ ...updatedPlan, raceDebrief: { ...updatedPlan.raceDebrief!, painGoneAt: goneAt } }, goneAt);
      expect(recoveryOf(back.updatedPlan)).toEqual(recoveryOf(plans[d]));
    });
  }
});

describe("rewriting the weeks", () => {
  const today = addDaysToDate(mondayAfter("marathon"), 9); // Wednesday of week 2
  const withPain = (edit: (sessions: PlanSession[][]) => void) => {
    const plan = structuredClone(plans.marathon);
    plan.raceDebrief = debrief("hard", "pain");
    edit(recoveryOf(plan).map((w) => w.sessions));
    return plan;
  };

  test("days gone by and closed sessions do not move", () => {
    const plan = withPain(([, second]) => {
      second.find((s) => s.dayOfWeek === 4)!.status = "completed";
    });
    const before = structuredClone(recoveryOf(plan));
    const { updatedPlan, changes } = adaptRaceRecovery(plan, today);
    const after = recoveryOf(updatedPlan);
    expect(after[0].sessions).toEqual(before[0].sessions);
    expect(after[1].sessions.filter((s) => s.dayOfWeek <= 4)).toEqual(before[1].sessions.filter((s) => s.dayOfWeek <= 4));
    expect(changes.map((c) => [c.weekNumber, c.toDay])).toEqual([[18, 6]]);
  });

  test("a pain takes out the runs added by hand, not the rest", () => {
    const added = (day: number, workoutId: string, sessionType: PlanSession["sessionType"]): PlanSession =>
      ({ dayOfWeek: day, workoutId, sessionType, isKeySession: false, estimatedDurationMin: 45 });
    const plan = withPain(([, second]) => {
      second.push(added(3, "VMA-001", "vo2max"), added(5, "__activity_yoga__", "yoga"));
    });
    const sessions = recoveryOf(adaptRaceRecovery(plan, today).updatedPlan)[1].sessions;
    expect(sessions.some((s) => s.workoutId === "VMA-001")).toBe(false);
    expect(sessions.some((s) => s.workoutId === "__activity_yoga__")).toBe(true);
    // Without pain, a run added by hand is the runner's call.
    const fine = { ...plan, raceDebrief: debrief("better", "fine") };
    expect(recoveryOf(adaptRaceRecovery(fine, today).updatedPlan)[1].sessions.some((s) => s.workoutId === "VMA-001")).toBe(true);
  });

  test("an easy run added by hand stays, even one the engine also uses", () => {
    const plan = structuredClone(plans["5K"]);
    const mine: PlanSession = { dayOfWeek: 4, workoutId: "END-001", sessionType: "endurance", isKeySession: false, estimatedDurationMin: 50 };
    recoveryOf(plan)[0].sessions.push({ ...mine, dayOfWeek: 3 }, mine);
    plan.raceDebrief = debrief("better", "fine");
    const { updatedPlan, changes } = adaptRaceRecovery(plan, mondayAfter("5K"));
    const sessions = recoveryOf(updatedPlan)[0].sessions;
    expect(sessions.filter((s) => s.estimatedDurationMin === 50)).toHaveLength(2);
    expect(changes.every((c) => c.kind === "swapped")).toBe(true);
  });

  test("a run that comes in while the pain is there is caught again, and nothing else moves", () => {
    const plan = adaptRaceRecovery(withPain(() => {}), mondayAfter("marathon")).updatedPlan;
    const week = plan.weeks.at(-1)!;
    // The runner took the pool out: not ours to put back.
    week.sessions = week.sessions.filter((s) => s.workoutId !== "SWM-001");
    const wanted = structuredClone(week.sessions);
    week.sessions.push({ dayOfWeek: 3, workoutId: "VMA-001", sessionType: "vo2max", isKeySession: true, estimatedDurationMin: 60 });
    const { updatedPlan, changes } = adaptRaceRecovery(plan, mondayAfter("marathon"));
    expect(changes).toEqual([{ kind: "removed", weekNumber: 18, toDay: 3, workoutId: "VMA-001", reason: "race_debrief" }]);
    expect(updatedPlan.weeks.at(-1)!.sessions).toEqual(wanted);
  });

  test("applied once, nothing is left to change; the input is untouched", () => {
    const plan = withPain(() => {});
    const copy = structuredClone(plan);
    const { updatedPlan } = adaptRaceRecovery(plan, mondayAfter("marathon"));
    expect(plan).toEqual(copy);
    expect(adaptRaceRecovery(updatedPlan, mondayAfter("marathon")).changes).toEqual([]);
  });

  test("pain gone late: running starts over with the short first jog", () => {
    const pained = adaptRaceRecovery(withPain(() => {}), mondayAfter("marathon")).updatedPlan;
    const gone = { ...pained, raceDebrief: { ...pained.raceDebrief!, painGoneAt: today } };
    const { updatedPlan } = adaptRaceRecovery(gone, today);
    expect(runsOf(updatedPlan).map((r) => [r.day, r.s.workoutId, r.s.estimatedDurationMin])).toEqual([
      [12, "REC-003", 25],
      [14, "REC-004", 40],
    ]);
    // Back again: out they go.
    const back = adaptRaceRecovery({ ...updatedPlan, raceDebrief: { ...updatedPlan.raceDebrief!, painGoneAt: undefined } }, today);
    expect(runsOf(back.updatedPlan)).toEqual([]);
  });

  test("a copy of the plan starts over: no debrief, the easy weeks", () => {
    for (const answers of [debrief("hard", "pain"), debrief("better", "fine")]) {
      const { updatedPlan } = adaptRaceRecovery({ ...plans.ultra, raceDebrief: answers }, mondayAfter("ultra"));
      expect(updatedPlan.weeks).not.toEqual(plans.ultra.weeks);
      expect(withoutRaceDebrief(updatedPlan)).toEqual(plans.ultra);
    }
    expect(withoutRaceDebrief(plans.ultra)).toBe(plans.ultra);
  });

  test("recovery over: nothing to rewrite", () => {
    expect(adaptRaceRecovery(withPain(() => {}), "2028-01-01").changes).toEqual([]);
  });

  test("taken out then put back: the same weeks, the race day as the end in between", () => {
    const plan = plans.marathon;
    const without = removeRaceRecovery(plan);
    expect(without.totalWeeks).toBe(PREP.marathon);
    expect(without.config).toMatchObject({ raceRecovery: false, endDate: plan.config.raceDate });
    expect(without.phases.some((p) => p.phase === "recovery")).toBe(false);
    expect(addRaceRecovery(without)).toEqual(plan);
    // Never twice.
    expect(addRaceRecovery(plan)).toBe(plan);
  });
});

describe("storage and links", () => {
  test("a stored plan keeps its recovery and its debrief", () => {
    const plan = { ...plans.ultra, raceDebrief: debrief("hard", "pain", { actualTimeSec: 40_000, painGoneAt: "2027-06-04", appliedMode: "no_run" as const }) };
    const read = normalizeStoredPlan(JSON.parse(JSON.stringify(plan)))!;
    expect(read.raceDebrief).toEqual(plan.raceDebrief);
    expect(read.weeks).toHaveLength(plan.totalWeeks);
    expect(read.weeks.at(-1)?.weekLabelDe).toBe("Erholung nach dem Rennen");
  });

  test("a broken debrief is dropped, the plan stays", () => {
    for (const raceDebrief of ["x", 3, {}, { outcome: "better" }, { outcome: "?", body: "pain" }]) {
      const read = normalizeStoredPlan({ ...plans["5K"], raceDebrief });
      expect(read?.raceDebrief).toBeUndefined();
      expect(read?.weeks).toHaveLength(9);
    }
    expect(normalizeStoredPlan({ ...plans["5K"], raceDebrief: { outcome: "hard", body: "fine", actualTimeSec: -3 } })?.raceDebrief?.actualTimeSec).toBeUndefined();
  });

  test("a link carries the weeks, or their absence, and never the debrief", async () => {
    const link = encodeSharedPlan(plans.marathon.config);
    const shared = await generatePlan({ ...decodeSharedPlan(link)!, id: "s", createdAt: `${START}T00:00:00.000Z` });
    expect(shared.weeks).toEqual(plans.marathon.weeks);
    const off = decodeSharedPlan(encodeSharedPlan(removeRaceRecovery(plans.marathon).config))!;
    expect(off.raceRecovery).toBe(false);
    expect(encodeSharedPlan(plans.marathon.config)).toBe(link);
  });
});

describe("recovery ownership regressions", () => {
  const fine = (distance: RaceDistance = "5K") => {
    const plan = structuredClone(plans[distance]);
    plan.raceDebrief = debrief("better", "fine");
    return plan;
  };
  test("manual catalogue collisions survive", () => {
    const plan = fine();
    const mine = { ...recoveryOf(plan)[0].sessions.find(isImpactRun)!, recoverySlot: undefined, dayOfWeek: 3, userNote: "mine" };
    recoveryOf(plan)[0].sessions.push(mine);
    expect(recoveryOf(adaptRaceRecovery(plan, mondayAfter("5K")).updatedPlan)[0].sessions).toContainEqual(mine);
  });
  test("deleted slots stay deleted", () => {
    const plan = fine();
    recoveryOf(plan)[0].sessions = recoveryOf(plan)[0].sessions.filter((s) => s.dayOfWeek !== 4);
    expect(recoveryOf(adaptRaceRecovery(plan, mondayAfter("5K")).updatedPlan)[0].sessions.some((s) => s.dayOfWeek === 4)).toBe(false);
  });
  for (const closed of [false, true]) test(`moved slots are kept, closed=${closed}`, () => {
    const plan = fine();
    const first = recoveryOf(plan)[0].sessions.find(isImpactRun)!;
    first.dayOfWeek = 0;
    if (closed) first.status = "completed";
    const after = recoveryOf(adaptRaceRecovery(plan, mondayAfter("5K")).updatedPlan)[0].sessions;
    expect(after.filter((s) => s.recoverySlot === first.recoverySlot)).toHaveLength(1);
    expect(after.find((s) => s.recoverySlot === first.recoverySlot)?.dayOfWeek).toBe(0);
  });
  test("a slot moved across weeks is never duplicated", () => {
    const plan = fine("marathon");
    const weeks = recoveryOf(plan);
    const first = weeks[1].sessions.find(isImpactRun)!;
    weeks[1].sessions = weeks[1].sessions.filter((s) => s !== first);
    weeks[0].sessions.push({ ...first, dayOfWeek: 4, status: "completed" });
    const after = recoveryOf(adaptRaceRecovery(plan, mondayAfter("marathon")).updatedPlan).flatMap((w) => w.sessions);
    expect(after.filter((s) => s.recoverySlot === first.recoverySlot)).toHaveLength(1);
  });
  test("the first jog after a pain stays short, whenever the change is accepted", () => {
    const monday = mondayAfter("marathon");
    const plan = fine("marathon");
    plan.raceDebrief = debrief("better", "pain");
    const stopped = adaptRaceRecovery(plan, monday).updatedPlan;
    // Said gone on the Tuesday of week 2, accepted on the Tuesday or only on the Thursday.
    for (const wait of [0, 2]) {
      const accepted = addDaysToDate(monday, 8 + wait);
      const back = adaptRaceRecovery(
        { ...stopped, raceDebrief: mergeDebrief(stopped.raceDebrief, { body: "fine" }, new Date(`${addDaysToDate(monday, 8)}T12:00:00`))! },
        accepted,
      ).updatedPlan;
      const [first] = runsOf(back);
      expect([first.s.workoutId, first.s.estimatedDurationMin]).toEqual(["REC-003", 25]);
      expect(first.day).toBeGreaterThan(8 + wait);
      // Then easy again, and fine again: that first jog does not grow.
      const easy = adaptRaceRecovery({ ...back, raceDebrief: { ...back.raceDebrief!, body: "soreness" } }, accepted).updatedPlan;
      const fineAgain = adaptRaceRecovery({ ...easy, raceDebrief: { ...easy.raceDebrief!, body: "fine" } }, accepted).updatedPlan;
      expect(runsOf(fineAgain)[0].s).toEqual(first.s);
    }
  });
  test("leaving pain says it is gone, coming back to it says it is there", () => {
    const now = new Date("2027-03-03T12:00:00");
    const pain = mergeDebrief(undefined, { outcome: "hard", body: "pain" }, now)!;
    expect(pain.painGoneAt).toBeUndefined();
    for (const body of ["fine", "soreness"] as const) {
      const gone = mergeDebrief(pain, { body }, now)!;
      expect(gone.painGoneAt).toBe("2027-03-03");
      expect(mergeDebrief(gone, { outcome: "better" }, now)!.painGoneAt).toBe("2027-03-03");
      expect(mergeDebrief(gone, { body: "pain", painGoneAt: undefined }, now)!.painGoneAt).toBeUndefined();
    }
    expect(mergeDebrief({ ...pain, painGoneAt: "2027-03-02" }, { actualTimeSec: 1500 }, now)!.painGoneAt).toBe("2027-03-02");
    expect(mergeDebrief(undefined, { body: "fine" }, now)).toBeNull();
  });
  test("accepting writes what was shown on the plan as it is now, or nothing", () => {
    const today = mondayAfter("5K");
    const shown = adaptRaceRecovery(fine(), today).changes;
    const closed = fine();
    Object.assign(closed.weeks[0].sessions[0], { status: "completed", actualDurationMin: 38 });
    expect(applyRaceRecovery(closed, shown, today)).toBe(true);
    expect(closed.weeks[0].sessions[0].actualDurationMin).toBe(38);
    expect(closed.raceDebrief?.appliedMode).toBe("normal_return");
    const hurt = { ...fine(), raceDebrief: debrief("better", "pain") };
    const before = structuredClone(hurt);
    expect(applyRaceRecovery(hurt, shown, today)).toBe(false);
    expect(hurt).toEqual(before);
  });
  test("copy restores defaults even after partial application", () => {
    const plan = fine("marathon");
    recoveryOf(plan)[1].sessions[0].status = "completed";
    const adapted = adaptRaceRecovery(plan, addDaysToDate(mondayAfter("marathon"), 10)).updatedPlan;
    expect(recoveryOf(withoutRaceDebrief(adapted))).toEqual(recoveryOf(plans.marathon));
  });
  for (const date of ["2027-99-99", "2027-02-30"]) test(`invalid resolution date ${date} is rejected`, () => {
    const plan = fine();
    plan.raceDebrief = debrief("hard", "pain", { painGoneAt: date });
    expect(normalizeStoredPlan(plan)?.raceDebrief?.painGoneAt).toBeUndefined();
  });
  test("normal return stays under forty minutes for long races", () => {
    for (const distance of DISTANCES.filter((d) => d !== "5K" && d !== "10K")) {
      const after = adaptRaceRecovery(fine(distance), mondayAfter(distance)).updatedPlan;
      expect(runsOf(after).every(({ s }) => s.estimatedDurationMin <= 40)).toBe(true);
    }
  });
  test("no session runs longer than its catalogue sheet says", async () => {
    for (const d of DISTANCES) for (const week of recoveryOf(plans[d])) for (const s of week.sessions) {
      const sheet = await getWorkoutById(s.workoutId);
      expect(s.estimatedDurationMin, `${d} ${s.workoutId}`).toBeLessThanOrEqual(sheet!.typicalDuration.max);
    }
  });
  test("no mixed running and mobility template is counted as a run", () => {
    for (const plan of Object.values(plans)) expect(runsOf(plan).some(({ s }) => s.workoutId === "REC-005")).toBe(false);
  });
});
