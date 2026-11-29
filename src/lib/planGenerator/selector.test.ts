import { expect, test } from "bun:test";
import { selectWorkout } from "./selector";
import { loadAllWorkouts } from "@/data/workouts";
import type { TrainingPhase } from "@/types/plan";

// A catalogue gap at the runner's level and below: the pool kept every level,
// and a beginner drew advanced and elite long runs. The step up stays the
// smallest one the catalogue allows.
test("a level gap falls back to the nearest level above, not any level", async () => {
  const all = await loadAllWorkouts();
  const catalogue = all.filter((w) => w.category === "long_run" && w.difficulty !== "beginner");
  const phases: TrainingPhase[] = ["base", "build", "peak", "taper"];
  for (const phase of phases) {
    for (let minutes = 40; minutes <= 150; minutes += 10) {
      const pick = selectWorkout(
        { dayOfWeek: 6, slotType: "long_run", sessionTypes: ["long_run"] },
        phase, "beginner", "semi", catalogue, [], 100, undefined, 4, [], minutes,
      );
      if (!pick) continue;
      expect(catalogue.find((w) => w.id === pick.workoutId)?.difficulty).toBe("intermediate");
    }
  }
});
