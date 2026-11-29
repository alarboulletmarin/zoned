import { expect, test } from "bun:test";
import { generateRaceWeek } from "./raceWeek";
import { loadAllWorkouts } from "@/data/workouts";

// The race-pace reminder holds blocks at race pace: it weighs more than the
// jog of the same length, it was scored as one.
test("race-week pace reminder weighs more than a jog of the same length", async () => {
  const all = await loadAllWorkouts();
  const week = generateRaceWeek(15, "semi", 4, 5, "intermediate", all, 6.5, 25, "time");
  const reminder = week.sessions.find((s) => s.sessionType === "race_specific");
  const jog = week.sessions.find((s) => s.sessionType === "recovery");
  expect(reminder).toBeDefined();
  expect(jog).toBeDefined();
  const perMin = (s: NonNullable<typeof jog>) => (s.loadScore ?? 0) / s.estimatedDurationMin;
  expect(perMin(reminder!)).toBeGreaterThan(perMin(jog!));
});
