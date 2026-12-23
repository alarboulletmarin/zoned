import { describe, expect, test } from "bun:test";
import { goalOutOfReach, racePaceFor } from "./goalCalibration";
import { calculateTrainingPaces } from "./paceEngine";

const SEMI = 21.1;

describe("goalOutOfReach", () => {
  const semi = { raceDistance: "semi" as const, runnerLevel: "intermediate" as const };

  test("answers without a VMA, from the level, and says so", () => {
    const reach = goalOutOfReach({ ...semi, targetPaceMinKm: 70 / SEMI });
    expect(reach).toMatchObject({ vma: 13, estimated: true });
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
});

describe("racePaceFor without a VMA", () => {
  const estimated = calculateTrainingPaces(undefined, "intermediate");

  test("a half is never faster than threshold", () => {
    const race = racePaceFor(estimated, "semi", "intermediate", 105 / SEMI)!;
    expect(race.min).toBeGreaterThanOrEqual(estimated.T.min);
  });

  test("a marathon stays below threshold", () => {
    const race = racePaceFor(estimated, "marathon", "intermediate", 225 / 42.195)!;
    expect(race.min).toBeGreaterThanOrEqual(estimated.T.max);
  });

  test("a given VMA keeps the target as it is", () => {
    const own = calculateTrainingPaces(13, "intermediate");
    expect(own.estimated).toBeUndefined();
    expect(racePaceFor(own, "semi", "intermediate", 105 / SEMI)!.min).toBeLessThan(own.T.min);
  });
});
