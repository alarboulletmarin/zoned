import { expect, test } from "bun:test";
import { loadAllWorkouts } from "@/data/workouts";
import { calculateTrainingPaces } from "./paceEngine";
import { applyPlanVma, buildSession, withFinalNotes } from "./sessionBuilder";
import { withRepetitions } from "@/lib/planSessionWorkout";
import { getWorkoutPhaseSteps, getStructuredWorkoutDurationMinutes } from "@/lib/workoutStructure";
import type { TrainingPlan } from "@/types/plan";

const workouts = await loadAllWorkouts();

test("notes announce all sets and repetitions in every language", () => {
  const nested = workouts.filter((w) => getWorkoutPhaseSteps(w, "main").some((s) => s.kind === "repeat" && s.unit === "sets" && s.steps.length === 1 && s.steps[0].kind === "repeat"));
  expect(nested.some((w) => w.id === "VMA-001")).toBe(true);
  for (const workout of nested) {
    const outer = getWorkoutPhaseSteps(workout, "main").find((s) => s.kind === "repeat")!;
    if (outer.kind !== "repeat" || outer.steps[0].kind !== "repeat") continue;
    for (const count of [1, 10, outer.steps[0].count]) {
      const session = withFinalNotes({ dayOfWeek: 1, workoutId: workout.id, sessionType: "vma", isKeySession: true, estimatedDurationMin: getStructuredWorkoutDurationMinutes(withRepetitions(workout, count)), scaledRepetitions: count }, workout, "10K");
      expect(session.scaledRepetitions).toBe(count);
      for (const key of ["notes", "notesEn", "notesDe", "notesEs", "notesIt"] as const) expect(session[key], `${workout.id} ${key}`).toMatch(new RegExp(`${outer.count}.*${count}`));
    }
  }
});

for (const id of ["HIL-018", "HIL-001"]) {
  test(`${id} prescribes effort in every language and keeps it after a pace update`, () => {
    const workout = workouts.find((w) => w.id === id)!;
    const result = buildSession({
      slot: { dayOfWeek: 1, slotType: "key_quality", sessionTypes: ["hills"], workoutId: id },
      raceDistance: "trail", allWorkouts: [workout], paces: calculateTrainingPaces(14), elevationGain: 1500,
    });
    expect(result).not.toBeNull();
    const session = result!;
    for (const key of ["notes", "notesEn", "notesIt", "notesEs", "notesDe"] as const) {
      expect(session[key]).toBeTruthy();
      expect(session[key]).not.toContain("/km");
    }
    const plan = { config: { raceDistance: "trail", startDate: "2027-01-04" }, weeks: [{ weekNumber: 1, sessions: [session] }] } as TrainingPlan;
    const updated = applyPlanVma(plan, 16, "2027-01-01");
    expect(updated.weeks[0].sessions[0].notes).toBe(session.notes);
    expect(updated.weeks[0].sessions[0].notesDe).toBe(session.notesDe);
  });
}

test("a session the catalogue no longer holds is not invented", () => {
  expect(buildSession({ slot: { dayOfWeek: 0, slotType: "easy", sessionTypes: ["endurance"], workoutId: "GONE-001" }, raceDistance: "5K", allWorkouts: workouts, paces: calculateTrainingPaces(10) })).toBeNull();
});
