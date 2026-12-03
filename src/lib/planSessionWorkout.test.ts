import { describe, expect, test } from "bun:test";
import { loadAllWorkouts } from "@/data/workouts";
import { generatePlan } from "@/lib/planGenerator";
import { flattenWorkoutSegments, getStructuredWorkoutDurationMinutes } from "@/lib/workoutStructure";
import { isStrengthWorkout, type WorkoutTemplate } from "@/types";
import { planSessionWorkout } from "./planSessionWorkout";

const ALL = (await loadAllWorkouts()).filter((w): w is WorkoutTemplate => !isStrengthWorkout(w));
const get = (id: string) => ALL.find((w) => w.id === id)!;
const fit = (id: string, estimatedDurationMin: number, scaledRepetitions?: number) =>
  planSessionWorkout(get(id), { estimatedDurationMin, scaledRepetitions });
const phases = (w: WorkoutTemplate) =>
  ["warmup", "main", "cooldown"].map(
    (p) => flattenWorkoutSegments(w).filter((s) => s.phase === p).reduce((n, s) => n + s.durationSec, 0) / 60,
  );
const reps = (w: WorkoutTemplate) => {
  const step = w.mainSetStructure?.find((s) => s.kind === "repeat");
  return step?.kind === "repeat" ? step.count : 0;
};

describe("planSessionWorkout", () => {
  test("SL-003 à 59 min : le corps de séance prend l'écart", () => {
    expect(phases(fit("SL-003", 59))).toEqual([10, 39, 10]);
  });

  test("même durée, ou durée inconnue : le gabarit, par identité", () => {
    expect(fit("SL-003", 90)).toBe(get("SL-003"));
    expect(fit("SL-003", 0)).toBe(get("SL-003"));
    expect(fit("SL-003", NaN)).toBe(get("SL-003"));
  });

  test("le gabarit n'est jamais modifié", () => {
    const before = JSON.stringify(get("SL-003"));
    fit("SL-003", 45);
    expect(JSON.stringify(get("SL-003"))).toBe(before);
  });

  test.each([1, 2, 5, 20, 26, 59, 60, 89, 91, 120, 1000])("sortie continue de %i min : la somme tombe juste", (min) => {
    const total = getStructuredWorkoutDurationMinutes(fit("SL-003", min));
    expect(total).toBe(Math.max(3, min));
  });

  test("fartlek très court : l'échauffement cède aussi, le corps garde sa moitié", () => {
    const [warmup, main, cooldown] = phases(fit("FAR-001", 26));
    expect(warmup + main + cooldown).toBe(26);
    expect(main).toBeGreaterThanOrEqual(12);
  });

  test("les répétitions du plan passent avant celles du gabarit", () => {
    expect(reps(fit("VMA-030", 35, 10))).toBe(10);
    expect(Math.abs(getStructuredWorkoutDurationMinutes(fit("VMA-030", 35, 10)) - 35)).toBeLessThan(1);
  });

  test("l'effort d'une répétition garde sa durée, seul leur nombre bouge", () => {
    const w = fit("VMA-030", 16);
    expect(reps(w)).toBeLessThan(8);
    expect(flattenWorkoutSegments(w).filter((s) => s.zone === "Z5").every((s) => s.durationSec === 30)).toBe(true);
  });

  test("un bloc redimensionné ne garde pas son ancienne durée en tête de libellé", () => {
    const main = fit("END-022", 40).mainSetStructure![0];
    expect(main.description).toBe("En zone 2, allure conversationnelle");
  });

  // Les plans livrés : ce que le coureur lit doit faire le total annoncé.
  test.each([3, 4])("plan 10 km débutant, %i jours : chaque séance fait sa durée", async (daysPerWeek) => {
    const plan = await generatePlan({
      id: "p", createdAt: "2026-12-01T00:00:00Z", startDate: "2026-12-07", longRunDay: 6,
      raceDistance: "10K", runnerLevel: "beginner", daysPerWeek, trainingGoal: "finish",
      vma: 11, planPurpose: "race", raceDate: "2027-02-14", includeStrength: false,
    });
    const wrong: string[] = [];
    for (const week of plan.weeks) {
      for (const s of week.sessions) {
        const w = get(s.workoutId);
        if (!w) continue;
        const total = getStructuredWorkoutDurationMinutes(planSessionWorkout(w, s));
        if (Math.abs(total - s.estimatedDurationMin) >= 1) wrong.push(`S${week.weekNumber} ${w.id} ${s.estimatedDurationMin} / ${total}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  test("tout le catalogue, des trois quarts à une fois et demie", () => {
    const wrong: string[] = [];
    for (const w of ALL) {
      const base = getStructuredWorkoutDurationMinutes(w);
      for (const ratio of [0.75, 0.9, 1.25, 1.5]) {
        const min = Math.round(base * ratio);
        const total = getStructuredWorkoutDurationMinutes(planSessionWorkout(w, { estimatedDurationMin: min }));
        // Sans continu (distances, répétitions seules), la somme reste approchée.
        const timed = flattenWorkoutSegments(w).length > 0 && [w.warmupStructure, w.mainSetStructure, w.cooldownStructure]
          .some((p) => p?.some((s) => s.kind === "segment" && s.durationSec));
        if (timed && Math.abs(total - min) >= 1) wrong.push(`${w.id} x${ratio} : ${min} / ${total}`);
      }
    }
    expect(wrong.slice(0, 20)).toEqual([]);
  });
});

test("un bloc redimensionné perd aussi le di italien", () => {
  const source = get("SL-003");
  const withItalian = {
    ...source,
    mainSetStructure: source.mainSetStructure!.map((s) =>
      s.kind === "segment" ? { ...s, descriptionIt: "70min di corsa lenta" } : s,
    ),
  };
  const main = planSessionWorkout(withItalian, { estimatedDurationMin: 59 }).mainSetStructure![0];
  expect((main as { descriptionIt?: string }).descriptionIt).toBe("Corsa lenta");
});
