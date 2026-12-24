import { describe, expect, test } from "bun:test";
import type { Difficulty } from "@/types";
import type { RaceDistance } from "@/types/plan";
import { goalOutOfReach, planPaces, racePaceFor } from "./goalCalibration";
import { calculateTrainingPaces } from "./paceEngine";

const KM = { "5K": 5, "10K": 10, semi: 21.1, marathon: 42.195 };
const SEMI = KM.semi;

describe("goalOutOfReach", () => {
  const semi = { raceDistance: "semi" as const, runnerLevel: "intermediate" as const };

  test("answers without a VMA, from what the level lets us suppose, and says so", () => {
    const reach = goalOutOfReach({ ...semi, targetPaceMinKm: 70 / SEMI });
    expect(reach).toMatchObject({ vma: 16.5, estimated: true });
    expect(reach!.required).toBeGreaterThan(18);
  });

  test("keeps the runner's VMA when there is one", () => {
    expect(goalOutOfReach({ ...semi, vma: 13, targetPaceMinKm: 70 / SEMI })?.estimated).toBe(false);
    expect(goalOutOfReach({ ...semi, vma: 22, targetPaceMinKm: 70 / SEMI })).toBeNull();
  });

  test("says nothing for a reachable target or none", () => {
    expect(goalOutOfReach({ ...semi, targetPaceMinKm: 130 / SEMI })).toBeNull();
    expect(goalOutOfReach(semi)).toBeNull();
    expect(goalOutOfReach({ ...semi, targetPaceMinKm: 0 })).toBeNull();
  });

  test("the times people usually aim at are within reach of their level", () => {
    const usual: [Difficulty, keyof typeof KM, number][] = [
      ["beginner", "5K", 25], ["beginner", "5K", 45], ["beginner", "10K", 60], ["beginner", "semi", 120], ["beginner", "marathon", 270],
      ["intermediate", "5K", 22], ["intermediate", "10K", 45], ["intermediate", "semi", 100], ["intermediate", "marathon", 210],
      ["advanced", "10K", 38], ["advanced", "semi", 82], ["advanced", "marathon", 170], ["elite", "10K", 31], ["elite", "marathon", 140],
    ];
    for (const [runnerLevel, raceDistance, minutes] of usual) {
      expect([raceDistance, minutes, goalOutOfReach({ runnerLevel, raceDistance, targetPaceMinKm: minutes / KM[raceDistance] })]).toEqual([raceDistance, minutes, null]);
    }
  });
});

describe("the paces of a plan", () => {
  const paces = (runnerLevel: Difficulty, raceDistance: RaceDistance, minutes?: number, vma?: number) => {
    const targetPaceMinKm = minutes && minutes / KM[raceDistance as keyof typeof KM];
    const plan = planPaces({ runnerLevel, raceDistance, targetPaceMinKm, vma });
    return { plan, race: racePaceFor(plan, raceDistance, runnerLevel, targetPaceMinKm), target: targetPaceMinKm! };
  };

  test("without a target they come from the VMA or the level, as before", () => {
    expect(paces("beginner", "10K").plan).toEqual(calculateTrainingPaces(undefined, "beginner"));
    expect(paces("beginner", "10K", undefined, 12).plan).toEqual(calculateTrainingPaces(12, "beginner"));
  });

  test("without a VMA they come from the target, and say they are a guess", () => {
    const hour = paces("beginner", "10K", 60);
    expect(hour.plan.estimated).toBe(true);
    expect(hour.plan.vma).toBeCloseTo(12.1, 1);
    expect(hour.race!.min).toBeLessThan(hour.target);
    expect(hour.race!.max).toBeGreaterThan(hour.target);
  });

  test("the race sessions are run at the target, and the easy runs below it", () => {
    for (const [level, distance, minutes, vma] of [
      ["beginner", "5K", 45], ["beginner", "semi", 135], ["beginner", "marathon", 285], ["beginner", "marathon", 360], ["beginner", "marathon", 285, 12.5],
      ["beginner", "10K", 60, 16], ["intermediate", "marathon", 240], ["elite", "marathon", 180],
    ] as [Difficulty, keyof typeof KM, number, number?][]) {
      const { plan, race, target } = paces(level, distance, minutes, vma);
      expect(Math.abs((race!.min + race!.max) / 2 - target)).toBeLessThan(0.02);
      expect(plan.E.min).toBeGreaterThanOrEqual(race!.max * 1.04); // never the same run twice
      expect(plan.E.max).toBeGreaterThan(plan.E.min * 1.05);
    }
  });

  test("threshold is a little faster than marathon pace, never faster than a 10K", () => {
    for (const [level, minutes] of [["intermediate", 210], ["intermediate", 240], ["intermediate", 270], ["advanced", 190], ["elite", 150]] as const) {
      const { plan, target } = paces(level, "marathon", minutes);
      expect(plan.T.min / target).toBeGreaterThanOrEqual(0.915);
      expect(plan.T.max / target).toBeLessThan(1);
    }
  });

  test("a target out of reach gives the predicted pace, slower than asked", () => {
    for (const [level, distance, minutes, vma] of [["beginner", "5K", 20], ["beginner", "marathon", 200], ["beginner", "10K", 60, 10]] as [Difficulty, keyof typeof KM, number, number?][]) {
      const { plan, race, target } = paces(level, distance, minutes, vma);
      expect(race!.min).toBeGreaterThan(target);
      expect(plan.E.min).toBeGreaterThanOrEqual(race!.max * 1.04); // never the same run twice
    }
  });
});
