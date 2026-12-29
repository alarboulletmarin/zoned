import { expect, test } from "bun:test";
import { loadAllWorkouts } from "@/data/workouts";
import { planSessionWorkout } from "@/lib/planSessionWorkout";
import { sessionAdvice } from "@/lib/planUtils";
import { addDaysToDate } from "@/lib/planDates";
import type { AssistedPlanConfig } from "@/types/plan";
import { generatePlan } from "./index";

const START = "2027-01-04";
const plan = (raceDistance: string, weeks: number, over: object) => generatePlan({ id: "a", createdAt: `${START}T00:00:00.000Z`, startDate: START, raceDate: addDaysToDate(START, weeks * 7 - 1), raceDistance, runnerLevel: "intermediate", daysPerWeek: 5, trainingGoal: "time", longRunDay: 6, ...over } as AssistedPlanConfig);

test("the page of a session says what to eat and how hard to run, in every language, and nothing its figures already say", async () => {
  const marathon = await plan("marathon", 20, { currentWeeklyKm: 40 });
  const long = marathon.weeks.flatMap((w) => w.sessions).filter((s) => s.sessionType === "long_run" && s.estimatedDurationMin >= 90);
  expect(long.length).toBeGreaterThan(0);
  for (const s of long) for (const key of ["notes", "notesEn", "notesIt", "notesEs", "notesDe"] as const) {
    const lines = sessionAdvice(s[key], !!s.paceNotes?.length);
    expect(lines.some((line) => line.includes(" g ")), s[key]).toBe(true);
    expect(lines.filter((line) => /\d+ min\)$|^\d|\d:\d\d/.test(line))).toEqual([]);
  }
  const trail = await plan("trail", 16, { runnerLevel: "advanced", elevationGain: 2000 });
  expect(trail.weeks.flatMap((w) => w.sessions).some((s) => sessionAdvice(s.notesEn, !!s.paceNotes?.length).some((line) => line.includes("effort of your race")))).toBe(true);
  expect(sessionAdvice(undefined, false)).toEqual([]);
  expect(sessionAdvice("", true)).toEqual([]);
});

test("a long run with marathon blocks counts the ground the blocks cover", async () => {
  const p = await plan("marathon", 18, { runnerLevel: "advanced", trainingGoal: "compete", currentWeeklyKm: 50, vma: 17 });
  const blocks = p.weeks.flatMap((w) => w.sessions).filter((s) => s.workoutId.startsWith("LR-025") && s.scaledRepetitions);
  expect(blocks.length).toBeGreaterThan(0);
  for (const s of blocks) {
    const at = (zone: string) => { const n = s.paceNotes!.find((x) => x.zone === zone)!; return (n.paceMinKm + n.paceMaxKm) / 2; };
    const km = 20 * s.scaledRepetitions! / at("M") + (s.estimatedDurationMin - 20 * s.scaledRepetitions!) / at("E");
    expect(Math.abs(s.targetDistanceKm! - km)).toBeLessThanOrEqual(0.5);
  }
});

test("a long run cut to the length of the plan no longer announces the climb of the catalogue", async () => {
  const workout = (await loadAllWorkouts()).find((w) => w.id === "SL-006")!;
  const climbs = (minutes: number) => JSON.stringify(planSessionWorkout(workout, { estimatedDurationMin: minutes })).match(/"elevationGainM":[1-9]\d*/g);
  expect(climbs(175)).toBeNull();
});
