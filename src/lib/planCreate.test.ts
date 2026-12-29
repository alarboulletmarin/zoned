import { describe, expect, test } from "bun:test";
import { buildAssistedConfig, emptyPlanForm, levelFromWeeklyKm, levelOf, weeklyKmOf } from "./planCreate";
import { generatePlan } from "./planGenerator";
import { raceDateOf, raceWeekNumber } from "./planUtils";

describe("le niveau du parcours", () => {
  test("rien n'est coché d'office", () => {
    expect(emptyPlanForm().runnerLevel).toBeNull();
  });

  test("un niveau choisi l'emporte sur tout le reste", () => {
    expect(levelOf({ runnerLevel: "beginner", currentWeeklyKm: "60", vma: "18" })).toBe("beginner");
  });

  test("sans choix, le volume actuel donne le niveau sur les repères de l'écran", () => {
    expect(levelFromWeeklyKm(10)).toBe("beginner");
    expect(levelFromWeeklyKm(25)).toBe("intermediate");
    expect(levelFromWeeklyKm(40)).toBe("intermediate");
    expect(levelFromWeeklyKm(55)).toBe("advanced");
    expect(levelFromWeeklyKm(90)).toBe("elite");
    expect(levelOf({ runnerLevel: null, currentWeeklyKm: "12", vma: "17" })).toBe("beginner");
  });

  test("puis la VMA, puis intermédiaire", () => {
    expect(levelOf({ runnerLevel: null, currentWeeklyKm: "", vma: "11" })).toBe("beginner");
    expect(levelOf({ runnerLevel: null, currentWeeklyKm: "", vma: "" })).toBe("intermediate");
  });

  test("la configuration porte toujours un niveau, même avant le choix", () => {
    const form = { ...emptyPlanForm(), raceDistance: "semi" as const, raceDate: "2027-03-07", currentWeeklyKm: "20" };
    expect(buildAssistedConfig(form, "2026-11-28").runnerLevel).toBe("intermediate");
  });
});

describe("le volume déclaré (#355)", () => {
  test("0 est une réponse, le vide non, et 300 km est le plafond", () => {
    const read = ["", "abc", "-5", "0", "1", "299", "300", "301", "999"].map(weeklyKmOf);
    expect(read).toEqual([undefined, undefined, undefined, 0, 1, 299, 300, 300, 300]);
  });

  test("0 km ne donne pas un plan plus chargé que 1 km", async () => {
    const km = async (currentWeeklyKm: string) => {
      const form = { ...emptyPlanForm(), runnerLevel: "advanced" as const, raceDistance: "10K" as const, raceDate: "2027-03-14", currentWeeklyKm };
      return (await generatePlan(buildAssistedConfig(form, "2026-12-23"))).weeks[0].targetKm!;
    };
    expect(await km("0")).toBeLessThanOrEqual(await km("1"));
    expect(await km("")).toBeGreaterThan(await km("1"));
  });
});

describe("un plan sans course (#355)", () => {
  test("sa date de fin n'est pas une date de course", async () => {
    const form = { ...emptyPlanForm(), planPurpose: "base_building" as const, totalWeeksOverride: 10 };
    const plan = await generatePlan(buildAssistedConfig(form, "2026-12-23"));
    expect(plan.config.raceDate).toBeDefined();
    expect(raceDateOf(plan)).toBeUndefined();
    expect(raceWeekNumber(plan)).toBeNull();
  });
});
