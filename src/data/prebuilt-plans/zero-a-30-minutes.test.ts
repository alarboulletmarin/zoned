import { describe, expect, test } from "bun:test";
import type { WorkoutStep, WorkoutTemplate } from "@/types";
import { loadAllWorkouts } from "@/data/workouts";
import { DEFAULT_WEEK_SETTINGS } from "@/types/week";
import { matchingPrebuilts } from "@/lib/planCreate";
import { auditPlan, PROGRAM_STEP } from "@/lib/planGenerator/audit";
import { isPlanEligible } from "@/lib/planGenerator/selector";
import { convertPrebuiltToPlan } from "@/lib/prebuiltPlanConverter";
import { planSessionWorkout } from "@/lib/planSessionWorkout";
import { generateWeek } from "@/lib/weekGenerator";
import { getStructuredWorkoutDurationSeconds, getWorkoutPhaseSteps } from "@/lib/workoutStructure";
import { planZeroA30Minutes as plan } from "./plans/zero-a-30-minutes";

const workouts = await loadAllWorkouts();
const byId = new Map(workouts.map((w) => [w.id, w]));

/** Seconds of each run, walks left out, in order. */
function runs(steps: WorkoutStep[]): number[] {
  return steps.flatMap((s) =>
    s.kind === "repeat"
      ? Array.from({ length: s.count }, () => runs(s.steps)).flat()
      : s.role === "effort" ? [s.durationSec ?? 0] : [],
  );
}

const outings = plan.weeks.flatMap((week) =>
  week.sessions.map((session) => {
    const shown = planSessionWorkout(byId.get(session.workoutId) as WorkoutTemplate, session);
    const list = runs(getWorkoutPhaseSteps(shown, "main"));
    return {
      week: week.weekNumber,
      session,
      shown,
      longest: Math.max(...list) / 60,
      total: list.reduce((a, b) => a + b, 0) / 60,
    };
  }),
);

describe("From zero to 30 minutes", () => {
  test("starts at eight times one minute and ends at thirty minutes in a row", () => {
    expect([outings[0].longest, outings[0].total]).toEqual([1, 8]);
    expect(outings.map((o) => o.longest)).toEqual([
      1, 1, 1, 1.5, 1.5, 1.5, 2, 2, 2, 3, 3, 3, 4, 4, 4, 6, 6, 6, 8, 8, 8, 12, 12, 12, 15, 20, 20, 25, 25, 30,
    ]);
  });

  test("a week never asks for more than half as much running again", () => {
    const most = plan.weeks.map((w) => Math.max(...outings.filter((o) => o.week === w.weekNumber).map((o) => o.total)));
    for (let i = 1; i < most.length; i++) expect(most[i] / most[i - 1]).toBeLessThanOrEqual(1.5);
  });

  test("the plan says the length its steps add up to, five minutes of walking at each end", () => {
    for (const { session, shown } of outings) {
      expect(Math.abs(getStructuredWorkoutDurationSeconds(shown) - session.estimatedDurationMin * 60)).toBeLessThan(60);
      for (const phase of ["warmup", "cooldown"] as const) {
        expect(getWorkoutPhaseSteps(shown, phase)).toMatchObject([{ durationSec: 300 }]);
      }
    }
  });

  test("three outings a week, never two days in a row, no pace given", () => {
    for (const week of plan.weeks) {
      const days = week.sessions.map((s) => s.dayOfWeek);
      expect(days).toHaveLength(3);
      for (let i = 0; i < 3; i++) expect((days[(i + 1) % 3] - days[i] + 7) % 7).toBeGreaterThan(1);
      for (const s of week.sessions) expect(s.paceNotes).toBeUndefined();
    }
  });

  test("a continuous outing says how long to run", () => {
    for (const { session, total } of outings.filter((o) => o.session.workoutId === "END-034")) {
      expect(session.notes).toStartWith(`${total} min de course`);
    }
  });

  test("repeating a step is the plan, not a warning", () => {
    expect(auditPlan(convertPrebuiltToPlan(plan))).toEqual([]);
    expect(workouts.filter((w) => PROGRAM_STEP.test(w.id)).map((w) => w.id))
      .toEqual(workouts.filter((w) => w.selectionCriteria.tags.includes("program-step")).map((w) => w.id));
  });

  test("is the first plan offered to someone starting", () => {
    expect(matchingPrebuilts({ kind: "open", purpose: "beginner_start" })[0].slug).toBe(plan.slug);
  });

  test("its steps are never drawn on their own", () => {
    const steps = workouts.filter((w) => w.selectionCriteria.tags.includes("program-step"));
    for (const { session } of outings) expect(steps.map((w) => w.id)).toContain(session.workoutId);
    for (const w of steps) expect(isPlanEligible(w, "beginner")).toBe(false);
    // Given nothing else, a generated week stays empty rather than take one.
    const { slots } = generateWeek({ ...DEFAULT_WEEK_SETTINGS, sessions: 3, levels: ["beginner"] }, steps);
    for (const slot of slots) expect(slot.workout).toBeFalsy();
  });
});
