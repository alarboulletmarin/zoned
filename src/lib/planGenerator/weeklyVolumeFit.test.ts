import { describe, expect, test } from "bun:test";
import type { PlanSession } from "@/types/plan";
import { LONG_RUN_NEIGHBOUR_MAX_MIN, fitWeeklyVolume } from "./weeklyVolumeFit";

function session(partial: Partial<PlanSession>): PlanSession {
  return {
    dayOfWeek: 0,
    workoutId: "END-023",
    sessionType: "endurance",
    isKeySession: false,
    estimatedDurationMin: 45,
    targetDistanceKm: 7,
    ...partial,
  };
}

describe("fitWeeklyVolume", () => {
  test("an easy run never outlasts the long run, even when the week asks for more", () => {
    const long = session({ dayOfWeek: 6, workoutId: "LR-017", sessionType: "long_run", estimatedDurationMin: 70, targetDistanceKm: 11 });
    const easy = [session({ dayOfWeek: 1 }), session({ dayOfWeek: 3 }), session({ dayOfWeek: 4 })];
    const week = [...easy, long];
    fitWeeklyVolume(week, 60, 6.3, () => ({ min: 35, max: 90 }), long.estimatedDurationMin);
    for (const s of easy) expect(s.estimatedDurationMin).toBeLessThanOrEqual(70);
  });

  test("without a long-run cap the easy runs absorb the week as before", () => {
    const easy = [session({ dayOfWeek: 1 }), session({ dayOfWeek: 3 })];
    fitWeeklyVolume(easy, 20, 6, () => ({ min: 35, max: 90 }));
    expect(easy.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0)).toBeCloseTo(20, 0);
  });

  test("the day before and the day after the long run stay under an hour and a half", () => {
    for (const longDay of [6, 2, 0]) {
      const long = session({ dayOfWeek: longDay, workoutId: "LR-020", sessionType: "long_run", estimatedDurationMin: 160, targetDistanceKm: 32 });
      const easy = [0, 1, 2, 3, 4, 5, 6].filter((d) => d !== longDay).map((dayOfWeek) => session({ dayOfWeek, targetDistanceKm: 15 }));
      fitWeeklyVolume([...easy, long], 200, 5, () => ({ min: 60, max: 120 }), long.estimatedDurationMin);
      const lengths = new Map(easy.map((s) => [s.dayOfWeek, s.estimatedDurationMin]));
      expect(lengths.get((longDay + 1) % 7)).toBeLessThanOrEqual(LONG_RUN_NEIGHBOUR_MAX_MIN);
      expect(lengths.get((longDay + 6) % 7)).toBeLessThanOrEqual(LONG_RUN_NEIGHBOUR_MAX_MIN);
      expect(lengths.get((longDay + 3) % 7)).toBeGreaterThan(LONG_RUN_NEIGHBOUR_MAX_MIN);
    }
  });
});
