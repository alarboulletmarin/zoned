import { describe, expect, mock, test } from "bun:test";

mock.module("@/i18n", () => ({ default: { language: "fr" } }));

const { isUnder, linkSegments, stepAt, stepSize } = await import("./sessionSteps");
const { flattenWorkoutSegments } = await import("./workoutStructure");
const { loadAllWorkouts } = await import("@/data/workouts");

import type { WorkoutStep, WorkoutTemplate } from "@/types";

const seg = (description: string, durationSec = 30): WorkoutStep => ({ kind: "segment", description, durationSec, zone: "Z5" });
const of = (main: WorkoutStep[]) =>
  ({ warmupTemplate: [], mainSetTemplate: [], cooldownTemplate: [], mainSetStructure: main }) as unknown as WorkoutTemplate;
const read = (main: WorkoutStep[]) =>
  linkSegments(of(main)).map((s) => [s.path, s.description, s.setIndex, s.repetitionIndex]);

describe("linkSegments", () => {
  test("une séance vide", () => {
    expect(linkSegments(of([]))).toEqual([]);
  });

  test("sans répétition", () => {
    expect(read([seg("a"), seg("b")])).toEqual([
      ["main.0", "a", undefined, undefined],
      ["main.1", "b", undefined, undefined],
    ]);
  });

  test("une seule répétition : pas de récupération", () => {
    expect(read([{ kind: "repeat", count: 1, unit: "reps", steps: [seg("a")], between: [seg("r")] }])).toEqual([
      ["main.0.s.0", "a", undefined, 1],
    ]);
  });

  test("la dernière récupération est retirée", () => {
    expect(read([{ kind: "repeat", count: 2, unit: "reps", steps: [seg("a")], between: [seg("r")] }])).toEqual([
      ["main.0.s.0", "a", undefined, 1],
      ["main.0.b.0", "r", undefined, 1],
      ["main.0.s.0", "a", undefined, 2],
    ]);
  });

  test("une pyramide : chaque palier garde son chemin", () => {
    const steps: WorkoutStep[] = [{ kind: "repeat", count: 2, unit: "sets", steps: [seg("1", 60), seg("2", 120), seg("3", 60)] }];
    expect(linkSegments(of(steps)).map((s) => s.path)).toEqual(
      ["0", "1", "2", "0", "1", "2"].map((i) => `main.0.s.${i}`),
    );
  });

  test("trois niveaux et between : les rangs de série et de répétition", () => {
    const steps: WorkoutStep[] = [{
      kind: "repeat", count: 2, unit: "blocks", between: [seg("rb")],
      steps: [{ kind: "repeat", count: 2, unit: "sets", between: [seg("rs")],
        steps: [{ kind: "repeat", count: 2, unit: "reps", steps: [seg("a")], between: [seg("r")] }] }],
    }];
    const links = linkSegments(of(steps));
    expect(links).toHaveLength(15);
    expect(links[0]).toMatchObject({ path: "main.0.s.0.s.0.s.0", setIndex: 1, totalSets: 2, repetitionIndex: 1, totalRepetitions: 2 });
    expect(links[3]).toMatchObject({ path: "main.0.s.0.b.0", description: "rs", setIndex: 1 });
    expect(links[7]).toMatchObject({ path: "main.0.b.0", description: "rb" });
    expect(links[14]).toMatchObject({ setIndex: 2, repetitionIndex: 2 });
  });

  test("un segment en distance a une durée estimée, un bloc sans taille est écarté", () => {
    const links = linkSegments(of([
      { kind: "segment", description: "texte" },
      { kind: "segment", description: "d", distanceM: 400, zone: "Z5" },
    ]));
    expect(links.map((s) => [s.path, s.durationSec])).toEqual([["main.1", 96]]);
  });

  test("tout le catalogue : mêmes segments que l'aplatissement, chemins qui mènent à leur étape", async () => {
    for (const workout of await loadAllWorkouts()) {
      const links = linkSegments(workout);
      expect(links.map(({ path: _, ...s }) => s)).toEqual(flattenWorkoutSegments(workout));
      for (const link of links) {
        expect(stepAt(workout, link.path)).toMatchObject({ kind: "segment", description: link.description });
      }
    }
  });
});

describe("isUnder", () => {
  test("l'étape et ce qu'elle contient, pas ses voisines au même préfixe", () => {
    expect(isUnder("main.1", "main.1")).toBe(true);
    expect(isUnder("main.1.b.0", "main.1")).toBe(true);
    expect(isUnder("main.10", "main.1")).toBe(false);
    expect(isUnder("main", "main.1")).toBe(false);
  });
});

describe("stepAt et stepSize", () => {
  test("un chemin qui ne mène nulle part", () => {
    expect(stepAt(of([seg("a")]), "main.4")).toBeNull();
    expect(stepAt(of([seg("a")]), "main.0.s.0")).toBeNull();
  });

  test("durée, sinon distance, sinon rien", () => {
    expect(stepSize({ kind: "segment", description: "a", durationSec: 90, distanceM: 400 })).toBe("1\u00a0min\u00a030");
    expect(stepSize({ kind: "segment", description: "a", distanceM: 400 })).toBe("400\u00a0m");
    expect(stepSize({ kind: "segment", description: "a" })).toBeNull();
  });
});
