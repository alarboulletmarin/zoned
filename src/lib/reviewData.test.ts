import { expect, test } from "bun:test";
import { calculateFueling } from "@/data/guides/nutrition/calculator";
import { computeVerticalDensity } from "./workoutMetrics";
import { estimateDistanceKm } from "./sessionFacts";
import { getAllPrebuiltPlans } from "@/data/prebuilt-plans";
import { baseAerobie } from "@/data/prebuilt-weeks/weeks/base-aerobie";
import trail from "@/data/workouts/trail.json";
import type { WorkoutTemplate } from "@/types";

test("gels and scheduled intake cover the carbohydrate target", () => {
  for (const durationMin of [60, 75, 120, 215, 360]) {
    const result = calculateFueling({ durationMin, distanceKm: durationMin / 5 });
    // Gels carry about 60% of the target, the drink the rest, and the two add up.
    expect(result.gelCount * 25).toBeGreaterThanOrEqual(result.totalCarbsG * 0.6);
    expect(result.gelCount * 25).toBeLessThan(result.totalCarbsG * 0.6 + 25);
    expect(result.gelCount * 25 + result.carbsFromDrinkG).toBeGreaterThanOrEqual(result.totalCarbsG);
    const gels = result.timeline.filter((c) => c.timeMin >= 0 && c.timeMin < durationMin && c.actionEn.startsWith("Gel #"));
    expect(gels).toHaveLength(result.gelCount);
    expect(gels.every((c) => c.timeMin <= durationMin - 10)).toBe(true);
  }
});

test("trail density uses the distance displayed for the athlete", () => {
  const workout = trail.templates[0] as WorkoutTemplate;
  for (const vma of [12, 16.5, 20]) {
    const distance = estimateDistanceKm(workout, vma)!;
    expect(computeVerticalDensity(workout, 79, distance)).toBe(Math.round(79 / distance));
  }
  expect(computeVerticalDensity(workout, 79, 0)).toBe(0);
});

test("plans without a race carry no race distance", () => {
  const plans = getAllPrebuiltPlans().filter((p) => p.planPurpose && p.planPurpose !== "race");
  expect(plans).toHaveLength(3);
  for (const plan of plans) expect(plan.raceDistance).toBeUndefined();
});

test("aerobic base fits its advertised budget", () => {
  const minutes = baseAerobie.sessions.reduce((sum, s) => sum + s.estimatedDurationMin, 0);
  expect(minutes).toBeLessThanOrEqual(baseAerobie.settings.targetVolumeH * 60);
});

import { polarisationStatus } from "@/components/weekly/PolarizationGauge";
import { estimateExerciseDuration, muscleSetBreakdown, strengthDurationMinutes, strengthWorkMinutes } from "./strengthMetrics";
import { getStrengthDuration } from "./workoutFilters";
import { loadAllExercises, loadAllStrengthSessions } from "@/data/strength";

test("recovery is balanced without intensity, other weeks retain their threshold", () => {
  expect(polarisationStatus(0, true)).toBe("balanced");
  expect(polarisationStatus(0.2, true)).toBe("tooHard");
  expect(polarisationStatus(0)).toBe("tooEasy");
  expect(polarisationStatus(0.2)).toBe("balanced");
});

test("strength duration is the written one, the timeline its exercise time", async () => {
  const workouts = await loadAllStrengthSessions();
  const workout = workouts.find((w) => w.id === "STR-007")!;
  const blocks = [...workout.warmupBlocks, ...workout.mainBlocks, ...workout.cooldownBlocks];
  const total = Math.round(blocks.reduce((sum, block) => sum + estimateExerciseDuration(block), 0));
  expect(total).toBeGreaterThan(0);
  expect(strengthWorkMinutes(workout)).toBe(total);
  // Header, cards, search and filters all show the written duration.
  const written = Math.round((workout.typicalDuration.min + workout.typicalDuration.max) / 2);
  expect(strengthDurationMinutes(workout)).toBe(written);
  expect(getStrengthDuration(workout)).toBe(written);
  const exercises = new Map((await loadAllExercises()).map((e) => [e.id, e]));
  const breakdown = muscleSetBreakdown(workout, exercises);
  const quads = breakdown.find((m) => m.muscle === "quadriceps")!;
  const hamstrings = breakdown.find((m) => m.muscle === "hamstrings")!;
  expect(quads.sets).toBe(hamstrings.sets);
  expect(quads.percent).toBe(hamstrings.percent);
  expect(muscleSetBreakdown({ ...workout, warmupBlocks: [], mainBlocks: [], cooldownBlocks: [] }, exercises)).toEqual([]);
});
