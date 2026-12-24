import { describe, expect, test } from "bun:test";
import type { WorkoutStep } from "@/types";
import type { AssistedPlanConfig } from "@/types/plan";
import { addDaysToDate } from "@/lib/planDates";
import { getPrebuiltBySlug } from "@/data/prebuilt-plans";
import { loadAllWorkouts } from "@/data/workouts";
import { buildAssistedConfig, emptyPlanForm, PURPOSE_DEFAULTS, sessionsPerWeekOf, startsWithWalkRun } from "@/lib/planCreate";
import { getWorkoutPhaseSteps } from "@/lib/workoutStructure";
import { auditPlan } from "./audit";
import { generatePlan } from "./index";
import { WALK_RUN_STEPS, WALK_RUN_WEEKLY_MIN, walkRunEntry, RETURN_STEPS } from "./walkRun";

const byId = new Map((await loadAllWorkouts()).map((w) => [w.id, w]));
const ladder = getPrebuiltBySlug("zero-a-30-minutes")!.weeks;
const stepIds = [...new Set(ladder.map((w) => w.sessions[0].workoutId))];

const runMin = (steps: WorkoutStep[]): number =>
  steps.reduce((sum, s) =>
    sum + (s.kind === "repeat" ? s.count * runMin(s.steps) : s.role === "effort" ? (s.durationSec ?? 0) / 60 : 0), 0);

const planOf = (over: Partial<AssistedPlanConfig>) =>
  generatePlan({
    id: "x", createdAt: "2027-01-04T00:00:00.000Z", startDate: "2027-01-04", raceDate: "2027-02-28", raceDistance: "10K",
    runnerLevel: "beginner", daysPerWeek: 3, longRunDay: 6, trainingGoal: "finish",
    planPurpose: "beginner_start", totalWeeksOverride: 8, currentWeeklyKm: 0, ...over,
  } as AssistedPlanConfig);

const runsOf = (plan: Awaited<ReturnType<typeof planOf>>) =>
  plan.weeks.map((w) => w.sessions.filter((s) => s.sessionType !== "strength"));

const form = (over: object) => ({
  ...emptyPlanForm(), planPurpose: "beginner_start" as const, ...PURPOSE_DEFAULTS.beginner_start, runnerLevel: "beginner" as const, ...over,
});

describe("a made-to-measure start for someone who hardly runs", () => {
  test("the entry table says what the catalogue holds", () => {
    expect(ladder.slice(0, WALK_RUN_WEEKLY_MIN.length).map((w) =>
      w.sessions.reduce((sum, s) => sum + runMin(getWorkoutPhaseSteps(byId.get(s.workoutId)!, "main")), 0),
    )).toEqual(WALK_RUN_WEEKLY_MIN);
  });

  test("the declared kilometres choose the first step", () => {
    const at = (currentWeeklyKm?: number, currentLongRunKm?: number) =>
      walkRunEntry({ planPurpose: "beginner_start", currentWeeklyKm, currentLongRunKm });
    expect([0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 100].map((km) => at(km))).toEqual([0, 0, 0, 1, 2, 3, 4, 5, 5, null, null]);
    expect([at(undefined), at(5, 2), at(5, 3)]).toEqual([null, 2, null]);
    expect(walkRunEntry({ planPurpose: "base_building", currentWeeklyKm: 0 })).toBeNull();
    expect(walkRunEntry({ planPurpose: "return_from_injury", runnerLevel: "elite", currentWeeklyKm: 0 })).toBe(0);
    // A race: at the beginner level only
    expect(walkRunEntry({ runnerLevel: "beginner", currentWeeklyKm: 0 })).toBe(0);
    expect(walkRunEntry({ runnerLevel: "intermediate", currentWeeklyKm: 0 })).toBeNull();
  });

  test("one step a week at most, whatever the length and the long run day", async () => {
    for (const currentWeeklyKm of [0, 5, 9]) {
      for (const totalWeeksOverride of [4, 6, 8, 10, 12, 16]) {
        for (let longRunDay = 0; longRunDay < 7; longRunDay++) {
          const plan = await planOf({ currentWeeklyKm, totalWeeksOverride, longRunDay });
          expect(plan.weeks).toHaveLength(totalWeeksOverride);
          const weeks = runsOf(plan);
          const steps = weeks.map((s) => stepIds.indexOf(s[0].workoutId));
          expect(steps[0]).toBe(walkRunEntry(plan.config)!);
          for (let i = 1; i < steps.length; i++) expect([0, 1]).toContain(steps[i] - steps[i - 1]);
          for (const sessions of weeks) {
            const days = sessions.map((s) => s.dayOfWeek);
            expect(days).toHaveLength(3);
            expect(days).toContain(longRunDay);
            for (let i = 0; i < 3; i++) expect((days[(i + 1) % 3] - days[i] + 7) % 7).toBeGreaterThan(1);
          }
          expect(auditPlan(plan)).toEqual([]);
        }
      }
    }
  });

  test("ten weeks and more reach thirty minutes in a row", async () => {
    for (const totalWeeksOverride of [10, 12, 16]) {
      const last = runsOf(await planOf({ totalWeeksOverride })).at(-1)!.at(-1)!;
      expect(last.notes).toStartWith("30 min de course");
    }
  });

  test("someone who used to run gets there in six steps, then runs without walking", async () => {
    for (const [planPurpose, runnerLevel] of [["return_from_injury", "beginner"], ["return_from_injury", "elite"], ["beginner_start", "advanced"]] as const) {
      for (const currentWeeklyKm of [0, 5, 9]) for (const totalWeeksOverride of [4, 6, 7, 8, 11, 16]) for (const includeStrength of [true, false]) {
        const plan = await planOf({ planPurpose, runnerLevel, currentWeeklyKm, totalWeeksOverride, includeStrength });
        const label = `${planPurpose} ${runnerLevel} ${totalWeeksOverride} weeks from ${currentWeeklyKm} km`;
        const expected = RETURN_STEPS.filter((step) => step >= walkRunEntry(plan.config)!).map((step) => stepIds[step]).slice(0, totalWeeksOverride);
        const weeks = runsOf(plan);
        expect(plan.weeks.map((w) => w.weekNumber), label).toEqual(Array.from({ length: totalWeeksOverride }, (_, i) => i + 1));
        expect(weeks.slice(0, expected.length).map((s) => s[0].workoutId), label).toEqual(expected);
        expect(weeks.slice(expected.length).flat().filter((s) => isStep(s.workoutId)), label).toEqual([]);
        expect(Math.max(0, ...(weeks[expected.length] ?? []).map((s) => s.estimatedDurationMin)), label).toBeLessThanOrEqual(40);
        expect(plan.weeks.some((w) => w.sessions.some((s) => s.sessionType === "strength")), label).toBe(includeStrength);
        expect(auditPlan(plan).filter((f) => f.severity === "error"), label).toEqual([]);
        for (const name of [plan.name, plan.nameEn, plan.nameIt, plan.nameEs, plan.nameDe]) expect(name, label).toContain(`${totalWeeksOverride}`);
      }
    }
  });

  test("starting on a Thursday keeps the days before it empty", async () => {
    const plan = await planOf({ startDate: "2027-01-07" });
    expect(runsOf(plan)[0].map((s) => s.dayOfWeek)).toEqual([3, 6]);
    expect(runsOf(plan)[1]).toHaveLength(3);
  });

  test("strength sessions still fit in when asked for", async () => {
    const plan = await planOf({ includeStrength: true, strengthFrequency: 1 });
    expect(plan.weeks.every((w) => w.sessions.some((s) => s.sessionType === "strength"))).toBe(true);
    expect(runsOf(plan)[0]).toHaveLength(3);
  });

  test("the form asks for it: beginner left empty counts as 0, five sessions become three", () => {
    expect(buildAssistedConfig(form({ currentWeeklyKm: "" }), "2026-12-23").currentWeeklyKm).toBe(0);
    const five = form({ currentWeeklyKm: "0", daysPerWeek: 5 });
    expect([startsWithWalkRun(five), sessionsPerWeekOf(five)]).toEqual([true, 3]);
    const runs = form({ currentWeeklyKm: "20", daysPerWeek: 5 });
    expect([startsWithWalkRun(runs), sessionsPerWeekOf(runs)]).toEqual([false, 5]);
    expect(startsWithWalkRun(form({ runnerLevel: "intermediate", currentWeeklyKm: "" }))).toBe(false);
    expect(buildAssistedConfig({ ...form({ currentWeeklyKm: "" }), planPurpose: "race" }, "2026-12-23").currentWeeklyKm).toBeUndefined();
  });
});

const raceOf = (weeks: number, over: Partial<AssistedPlanConfig> = {}) =>
  planOf({
    planPurpose: undefined, totalWeeksOverride: undefined, raceRecovery: false,
    raceDate: addDaysToDate("2027-01-04", weeks * 7 - 1), ...over,
  });
const isStep = (id: string) => stepIds.includes(id) || id === "END-034";

describe("a race for someone who hardly runs", () => {
  test("there are as many steps as the plan has weeks", () => {
    expect(ladder).toHaveLength(WALK_RUN_STEPS);
  });

  test("walk-run until thirty minutes in a row, then the usual plan, on every length and distance", async () => {
    for (const raceDistance of ["5K", "10K", "semi", "marathon", "trail_short"] as const) {
      for (const currentWeeklyKm of [0, 5, 9]) {
        for (const weeks of [4, 5, 8, 10, 13, 14, 15, 20, 24]) {
          const plan = await raceOf(weeks, { raceDistance, currentWeeklyKm, daysPerWeek: 5 });
          const label = `${raceDistance} ${weeks} weeks from ${currentWeeklyKm} km`;
          expect(plan.weeks.map((w) => w.weekNumber), label).toEqual(Array.from({ length: weeks }, (_, i) => i + 1));
          expect(plan.weeks.slice(0, -1).filter((w) => !w.isRecoveryWeek).every((w) => w.weekLabel === `S${w.weekNumber}`), label).toBe(true);
          expect(plan.weeks.flatMap((w, i) => w.sessions.filter((s) => s.workoutId === "__race_day__").map((s) => [i + 1, s.dayOfWeek])), label).toEqual([[weeks, 6]]);
          expect(plan.phases[0].startWeek, label).toBe(1);
          expect(plan.phases.at(-1)!.endWeek, label).toBe(weeks);
          expect(plan.config.daysPerWeek, label).toBe(3);

          const left = weeks - (WALK_RUN_STEPS - walkRunEntry(plan.config)!);
          const lastStepWeek = left >= 4 ? weeks - left : weeks;
          for (const w of plan.weeks) {
            for (const s of w.sessions) {
              if (s.workoutId !== "__race_day__") expect(isStep(s.workoutId), `${label}, week ${w.weekNumber}`).toBe(w.weekNumber <= lastStepWeek);
            }
          }
          if (left >= 4) expect(plan.weeks[lastStepWeek - 1].sessions.at(-1)!.workoutId, label).toBe("END-034");
          expect(auditPlan(plan).filter((f) => f.severity === "error" || (left < 4 && f.code === "TAPER_WEEK_HEAVY")), label).toEqual([]);
        }
      }
    }
  });

  test("a marathon too close still says so", async () => {
    const codes = auditPlan(await raceOf(8, { raceDistance: "marathon" })).map((f) => f.code);
    expect(codes).toContain("PLAN_TOO_SHORT_FOR_DISTANCE");
    expect(codes).toContain("LONG_RUN_TOO_SHORT_FOR_DISTANCE");
  });

  test("a race on a Saturday, a start on a Thursday, recovery weeks after", async () => {
    const plan = await raceOf(16, { startDate: "2027-01-07", raceDate: "2027-04-24", raceRecovery: undefined });
    expect(plan.weeks[0].sessions.map((s) => s.dayOfWeek)).toEqual([3, 6]);
    expect(plan.weeks[15].sessions.at(-1)).toMatchObject({ workoutId: "__race_day__", dayOfWeek: 5 });
    expect(plan.totalWeeks).toBe(plan.weeks.length);
    expect(plan.weeks.length).toBeGreaterThan(16);
  });

  test("a tune-up race lands in its week, among the steps or after them", async () => {
    for (const [week, raceDate] of [[5, "2027-02-07"], [12, "2027-03-28"]] as const) {
      const plan = await raceOf(16, { intermediateGoals: [{ id: "g", raceDistance: "5K", raceDate, priority: "C" }] as never });
      expect(plan.weeks.filter((w) => w.sessions.some((s) => s.workoutId === "__intermediate_race__")).map((w) => w.weekNumber)).toEqual([week]);
    }
  });

  test("the same answers give the same plan", async () => {
    const ids = async () => (await raceOf(16)).weeks.map((w) => w.sessions.map((s) => s.workoutId));
    expect(await ids()).toEqual(await ids());
  });
});
