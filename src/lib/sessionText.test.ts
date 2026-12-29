import { describe, expect, mock, test } from "bun:test";

mock.module("@/i18n", () => ({ default: { language: "fr" } }));

const { sessionText } = await import("./sessionText");
const { calculateAllZones } = await import("./zones");
const { loadAllWorkouts } = await import("@/data/workouts");

import type { WorkoutStep, WorkoutTemplate } from "@/types";

const seg = (description: string, descriptionEn: string, extra: Partial<Extract<WorkoutStep, { kind: "segment" }>> = {}): WorkoutStep => ({
  kind: "segment", description, descriptionEn, durationSec: 30, ...extra,
});
const fast = seg("30s VMA", "30s VO2max", { zone: "Z5" });
const jog = seg("30s footing Z1", "30s jog Z1", { zone: "Z1" });
const of = (main: WorkoutStep[]) =>
  ({ warmupTemplate: [], mainSetTemplate: [], cooldownTemplate: [], mainSetStructure: main }) as unknown as WorkoutTemplate;
/** Les phrases du corps, espaces insécables ramenées à des espaces. */
const say = (main: WorkoutStep[], lang: "fr" | "en" | "it" | "de" | "es" | "pt" = "fr", userZones?: ReturnType<typeof calculateAllZones>) =>
  (sessionText(of(main), { lang, userZones })[0]?.sentences ?? []).map((s) =>
    `${s.strong ?? ""}${s.text}`.replace(/\u00a0/g, " "),
  );
const reps = (count: number): WorkoutStep => ({ kind: "repeat", count, unit: "reps", steps: [fast], between: [jog] });

describe("sessionText", () => {
  test("une séance vide ne dit rien", () => {
    expect(sessionText(of([]), { lang: "fr" })).toEqual([]);
  });

  test("sans répétition : préposition, élision, zone", () => {
    const steps = [
      seg("Footing progressif", "Progressive jog", { durationSec: 900, zone: "Z1-Z2" }),
      seg("5min allure course", "5min race pace", { durationSec: 300 }),
      seg("Gammes dynamiques : genoux.", "Dynamic drills: knees.", { durationSec: 300 }),
    ];
    expect(say(steps)).toEqual([
      "15 min de footing progressif en Z1-Z2.",
      "5 min d'allure course.",
      "5 min de gammes dynamiques : genoux.",
    ]);
    expect(say(steps, "en")).toEqual([
      "15 min: progressive jog in Z1-Z2.",
      "5 min: race pace.",
      "5 min: dynamic drills: knees.",
    ]);
  });

  test("une zone déjà écrite n'est pas redite", () => {
    expect(say([jog])).toEqual(["30 s de footing en Z1."]);
    expect(say([jog], "en")).toEqual(["30 s of jog in Z1."]);
    expect(say([seg("3x30s en Z5 puis retour", "x", { zone: "Z5" })])).toEqual(["30 s : 3x30s en Z5 puis retour."]);
  });

  test("une préposition déjà écrite devant la zone n'est pas doublée", () => {
    const zoned = seg("30s footing très lent en Z1", "30s very slow jog in Z1", { zone: "Z1" });
    expect(say([zoned]).join(" ")).not.toMatch(/\ben en\b/);
    expect(say([zoned], "en").join(" ")).not.toMatch(/\bin in\b/);
  });

  test("les allures, du plus lent au plus rapide", () => {
    const [text] = say([fast], "fr", calculateAllZones({ vma: 15 }));
    expect(text).toMatch(/^30 s à VMA en Z5, de \d:\d\d à \d:\d\d \/km\.$/);
    expect(say([fast], "en", calculateAllZones({ vma: 15 }))[0]).toMatch(/^30 s at VO2max in Z5, from .+ to .+ \/km\.$/);
  });

  test("dans une langue optionnelle, les mots de liaison suivent la langue", () => {
    const words = (it: string, de: string, es: string) => ({ descriptionIt: it, descriptionDe: de, descriptionEs: es });
    const quick = seg("30s VMA", "30s VO2max", { zone: "Z5", ...words("30s a VAM", "30s VO2max", "30s a VAM") });
    const easy = seg("30s footing", "30s jog", { zone: "Z1", ...words("30s di corsa lenta", "30s Traben", "30s de trote") });
    const set: WorkoutStep = {
      kind: "repeat", count: 2, unit: "sets",
      steps: [{ kind: "repeat", count: 12, unit: "reps", steps: [quick], between: [easy] }],
      between: [seg("3min footing", "3min jog", { durationSec: 180, ...words("3min di corsa lenta", "3min Lockeres Traben", "3min de trote suave") })],
    };
    expect(say([set], "es")).toEqual([
      "2 series de 12 repeticiones: 30 s a VAM en Z5, después 30 s de trote en Z1 entre repeticiones.",
      "3 min de trote suave entre las series.",
    ]);
    expect(say([set], "it")).toEqual([
      "2 serie di 12 ripetizioni: 30 s a VAM in Z5, poi 30 s di corsa lenta in Z1 tra una ripetizione e l'altra.",
      "3 min di corsa lenta tra le serie.",
    ]);
    expect(say([set], "de")).toEqual([
      "2 Serien mit 12 Wiederholungen: 30 s: VO2max in Z5, dann 30 s Traben in Z1 zwischen den Wiederholungen.",
      "3 min: Lockeres Traben zwischen den Serien.",
    ]);
    expect(say([{ kind: "repeat", count: 1, unit: "reps", steps: [easy] }], "es")).toEqual(["1 vez: 30 s de trote en Z1."]);
    expect(say([quick], "es", calculateAllZones({ vma: 15 }))[0]).toMatch(/^30 s a VAM en Z5, de \d:\d\d a \d:\d\d \/km\.$/);
  });

  test("en portugais, les mots de liaison suivent la langue", () => {
    const hard = seg("30s allure rapide", "30s fast", { zone: "Z5", descriptionPt: "30s em ritmo forte em Z5" });
    const easy = seg("30s footing", "30s jog", { zone: "Z1", descriptionPt: "30s de trote" });
    const jog = seg("3min footing", "3min jog", { durationSec: 180, descriptionPt: "3min Trote leve" });
    const set: WorkoutStep = {
      kind: "repeat", count: 2, unit: "sets",
      steps: [{ kind: "repeat", count: 12, unit: "reps", steps: [hard], between: [easy] }],
      between: [jog],
    };
    expect(say([set], "pt")).toEqual([
      "2 séries de 12 repetições: 30 s em ritmo forte em Z5, depois 30 s de trote em Z1 entre as repetições.",
      "3 min de trote leve entre as séries.",
    ]);
    expect(say([{ kind: "repeat", count: 1, unit: "reps", steps: [easy] }], "pt")).toEqual(["1 vez: 30 s de trote em Z1."]);
    expect(say([easy], "pt", calculateAllZones({ vma: 15 }))[0]).toMatch(/^30 s de trote em Z1, (de \d+:\d\d a|a) .*\/km\.$/);
  });

  test("une seule répétition : au singulier, sans récupération", () => {
    expect(say([reps(1)])).toEqual(["1 fois : 30 s à VMA en Z5."]);
    expect(say([reps(1)], "en")).toEqual(["once: 30 s at VO2max in Z5."]);
  });

  test("des répétitions avec leur récupération", () => {
    expect(say([reps(12)])).toEqual(["12 fois : 30 s à VMA en Z5, puis 30 s de footing en Z1 entre chaque."]);
  });

  test("des séries de répétitions, la récupération entre séries à part", () => {
    const steps: WorkoutStep[] = [{ kind: "repeat", count: 2, unit: "sets", steps: [reps(12)],
      between: [seg("3min footing Z1", "3min jog Z1", { durationSec: 180, zone: "Z1" })] }];
    expect(say(steps)).toEqual([
      "2 séries de 12 fois : 30 s à VMA en Z5, puis 30 s de footing en Z1 entre chaque.",
      "3 min de footing en Z1 entre les séries.",
    ]);
    expect(say(steps, "en")).toEqual([
      "2 sets of 12 reps: 30 s at VO2max in Z5, then 30 s of jog in Z1 between reps.",
      "3 min of jog in Z1 between sets.",
    ]);
  });

  test("une série de une répétition : les deux au singulier, rien entre", () => {
    const steps: WorkoutStep[] = [{ kind: "repeat", count: 1, unit: "sets", steps: [reps(1)], between: [jog] }];
    expect(say(steps)).toEqual(["1 série de 1 fois : 30 s à VMA en Z5."]);
    expect(say(steps, "en")).toEqual(["1 set of 1 rep: 30 s at VO2max in Z5."]);
  });

  test("une récupération qui dit déjà entre séries", () => {
    const steps: WorkoutStep[] = [{ kind: "repeat", count: 2, unit: "sets", steps: [fast],
      between: [seg("3min entre séries", "3min between sets", { durationSec: 180 })] }];
    expect(say(steps)[1]).toBe("3 min : entre séries.");
  });

  test("une pyramide", () => {
    const steps: WorkoutStep[] = [{ kind: "repeat", count: 2, unit: "reps",
      steps: [seg("1min vite", "1min fast", { durationSec: 60 }), seg("2min vite", "2min fast", { durationSec: 120 })] }];
    expect(say(steps)).toEqual(["2 fois : 1 min : vite, puis 2 min : vite."]);
  });

  test("trois niveaux : l'intérieur entre parenthèses", () => {
    const steps: WorkoutStep[] = [{ kind: "repeat", count: 3, unit: "blocks", between: [jog],
      steps: [{ kind: "repeat", count: 2, unit: "sets", between: [jog], steps: [reps(4)] }] }];
    expect(say(steps)).toEqual([
      "3 blocs : 2 séries de 4 fois (30 s à VMA en Z5, puis 30 s de footing en Z1 entre chaque, avec 30 s de footing en Z1 entre les séries).",
      "30 s de footing en Z1 entre les blocs.",
    ]);
  });

  test("des distances : dites une fois, virgule en français", () => {
    expect(say([seg("400m VMA", "400m VO2max", { durationSec: undefined, distanceM: 400, zone: "Z5" })])).toEqual(["400 m à VMA en Z5."]);
    expect(say([seg("Sortie", "Run", { durationSec: undefined, distanceKm: 1.5 })])).toEqual(["1,5 km : sortie."]);
    expect(say([seg("Run", "Run", { durationSec: undefined, distanceKm: 1.5 })], "en")).toEqual(["1.5 km: run."]);
  });

  test("un libellé réduit à sa durée, et un bloc sans taille", () => {
    expect(say([seg("30s", "30s")])).toEqual(["30 s."]);
    expect(say([seg("Transition sans arrêt", "x", { durationSec: undefined })])).toEqual(["Transition sans arrêt."]);
  });

  test("tout le catalogue, dans les deux langues : ni double point ni valeur perdue", async () => {
    for (const workout of await loadAllWorkouts()) {
      for (const lang of ["fr", "en"] as const) {
        const text = sessionText(workout, { lang }).flatMap((p) => p.sentences.map((s) => `${s.strong ?? ""}${s.text}`));
        expect(text.join("\n")).not.toMatch(/undefined|null|NaN|\.\.$|\(\)/m);
      }
    }
  });
});
