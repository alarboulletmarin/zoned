import { expect, test } from "bun:test";
import { loadAllWorkouts } from "@/data/workouts";
import { calculateTrainingPaces } from "./paceEngine";
import { applyPlanVma, buildSession } from "./sessionBuilder";
import type { TrainingPlan } from "@/types/plan";

const workouts = await loadAllWorkouts();

for (const id of ["HIL-018", "HIL-001"]) {
  test(`${id} prescribes effort in every language and keeps it after a pace update`, () => {
    const workout = workouts.find((w) => w.id === id)!;
    const result = buildSession({
      slot: { dayOfWeek: 1, slotType: "key_quality", sessionTypes: ["hills"] },
      phase: "build", weekInPhase: 0, totalPhaseWeeks: 1, volumePercent: 100,
      difficulty: workout.difficulty, raceDistance: "trail", allWorkouts: [workout],
      usedWorkoutIds: [], paces: calculateTrainingPaces(14), elevationGain: 1500,
    });
    expect(result).not.toBeNull();
    const session = result!.session;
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

test("an empty candidate pool does not invent a session", () => {
  expect(buildSession({ slot: { dayOfWeek: 0, slotType: "easy", sessionTypes: ["endurance"] }, phase: "base", weekInPhase: 0, totalPhaseWeeks: 1, volumePercent: 100, difficulty: "beginner", raceDistance: "5K", allWorkouts: [], usedWorkoutIds: [], paces: calculateTrainingPaces(10) })).toBeNull();
});
