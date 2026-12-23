import { describe, expect, test } from "bun:test";
import type { WorkoutStep } from "@/types";
import type { AssistedPlanConfig } from "@/types/plan";
import { getPrebuiltBySlug } from "@/data/prebuilt-plans";
import { loadAllWorkouts } from "@/data/workouts";
import { buildAssistedConfig, emptyPlanForm, PURPOSE_DEFAULTS, sessionsPerWeekOf, startsWithWalkRun } from "@/lib/planCreate";
import { getWorkoutPhaseSteps } from "@/lib/workoutStructure";
import { auditPlan } from "./audit";
import { generatePlan } from "./index";
import { WALK_RUN_WEEKLY_MIN, walkRunEntry } from "./walkRun";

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
    for (const planPurpose of ["race", "base_building", "return_from_injury"] as const) {
      expect(walkRunEntry({ planPurpose, currentWeeklyKm: 0 })).toBeNull();
    }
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
