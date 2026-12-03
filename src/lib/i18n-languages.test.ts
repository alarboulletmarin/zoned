import type { PlanSession } from "@/types/plan";
import { createAdjustedCopy } from "@/lib/workoutAdjust";
import { createFreePlan } from "@/lib/createFreePlan";
import { applyPlanVma } from "@/lib/planGenerator/sessionBuilder";
import { calculateTrainingPaces, formatPaceRange } from "@/lib/planGenerator/paceEngine";
import { createDefaultSegment, describeStep, renameCustomWorkout } from "@/lib/customWorkoutStorage";
import { describe, expect, test } from "bun:test";
import { LANGUAGES, type LanguageRegistry, type SupportedLanguage } from "@/i18n/languages";
import { extraLanguages, everyLanguage, pickField } from "./i18n-utils";
import { normalizeStoredPlan, parseImportedPlanJson } from "./planSchema";
import { getPlan, importPlan, savePlan } from "./planStorage";
import { sessionText } from "./sessionText";
import { summarizeWorkoutSteps } from "./workoutStructure";
import { matchesSearch } from "./libraryFilters";
import { matchesQuery } from "./rankAlternatives";
import type { TrainingPlan } from "@/types/plan";
import type { WorkoutStepSegment, WorkoutTemplate } from "@/types";

const italian = { ...LANGUAGES.en, suffix: "It", dateLocale: "it-IT", decimalComma: true };
const registry = { ...LANGUAGES, it: italian, de: { ...italian, suffix: "De" } };

/** Install a throwaway registered language without adding catalogue content. */
function withItalian(run: () => void) {
  const mutable = LANGUAGES as unknown as Record<string, LanguageRegistry[string]>;
  const real = mutable.it;
  mutable.it = italian;
  try { run(); } finally { mutable.it = real; }
}

describe("additional registered languages", () => {
  test("search extras retain registry order, skip nullish fields and retain empty text", () => {
    const item = { name: "Nom", nameEn: "Name", nameIt: "Nome", nameDe: "Name DE" };
    expect(extraLanguages(item, "name", { fr: registry.fr, en: registry.en })).toEqual([]);
    expect(extraLanguages(item, "name", registry)).toEqual(["Nome", "Name DE"]);
    expect(extraLanguages({ nameIt: null, nameDe: "" }, "name", registry)).toEqual([""]);
    expect(extraLanguages(undefined, "name", registry)).toEqual([]);
    expect(extraLanguages({ nameIt: 12 }, "name", registry)).toEqual([]);
    expect(extraLanguages({ keywordsIt: ["corsa", "lenta"], keywordsDe: null }, "keywords", registry)).toEqual(["corsa", "lenta"]);
  });

  test("library and replacement searches include an additional language", () => {
    withItalian(() => {
      const workout = { id: "END-001", name: "Footing", nameEn: "Easy run", description: "Facile", descriptionEn: "Easy", nameIt: "Corsa lenta", descriptionIt: "Resistenza" } as unknown as WorkoutTemplate;
      expect(matchesSearch(workout, "corsa")).toBe(true);
      expect(matchesSearch(workout, "resistenza")).toBe(true);
      expect(matchesQuery(workout, "corsa")).toBe(true);
      expect(matchesSearch(workout, "introuvable")).toBe(false);
    });
  });

  test("saving, reloading, JSON export and import preserve optional translated plan fields", () => {
    withItalian(() => {
      const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
      const values = new Map<string, string>();
      Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => { values.set(key, value); },
      } });
      const plan = {
        id: "additional-language", name: "Plan", nameEn: "Plan", nameIt: "Piano",
        config: { id: "additional-language", daysPerWeek: 3, createdAt: "2026-12-01T12:00:00Z" },
        totalWeeks: 1, phases: [],
        weeks: [{ weekNumber: 1, phase: "base", volumePercent: 100, isRecoveryWeek: false, weekLabelIt: "Settimana",
          sessions: [{ dayOfWeek: 0, workoutId: "END-001", sessionType: "endurance", estimatedDurationMin: 30, isKeySession: false,
            notes: "Doucement", notesEn: "Easy", notesIt: "Piano" }] }],
      } as unknown as TrainingPlan;
      try {
        expect(savePlan(plan).ok).toBe(true);
        const reloaded = getPlan(plan.id)!;
        const importedId = importPlan(JSON.stringify(reloaded));
        expect(importedId).not.toBeNull();
        const imported = getPlan(importedId!)!;
        expect(imported).toMatchObject({ nameIt: "Piano", weeks: [{ weekLabelIt: "Settimana", sessions: [{ notes: "Doucement", notesEn: "Easy", notesIt: "Piano" }] }] });
        const invalid = structuredClone(plan) as unknown as { weeks: { sessions: Record<string, unknown>[] }[] };
        invalid.weeks[0].sessions[0].notesIt = 42;
        const normalized = normalizeStoredPlan(invalid)!;
        expect((normalized.weeks[0].sessions[0] as unknown as Record<string, unknown>).notesIt).toBeUndefined();
        expect(parseImportedPlanJson(JSON.stringify(plan))).toMatchObject({ nameIt: "Piano" });
      } finally {
        if (previous) Object.defineProperty(globalThis, "localStorage", previous);
        else Reflect.deleteProperty(globalThis, "localStorage");
      }
    });
  });

  test("text builders select translated fields and fall back to English", () => {
    withItalian(() => {
      const lang = "it" as SupportedLanguage;
      const step = { kind: "segment", description: "Facile", descriptionEn: "Easy", descriptionIt: "Corsa lenta" } as WorkoutStepSegment;
      expect(summarizeWorkoutSteps([step], lang)).toBe("Corsa lenta");
      const workout = { warmupTemplate: [], mainSetTemplate: [], cooldownTemplate: [], mainSetStructure: [step] } as unknown as WorkoutTemplate;
      expect(sessionText(workout, { lang })[0].sentences).toEqual([{ text: "Corsa lenta." }]);
      delete (step as unknown as Record<string, unknown>).descriptionIt;
      expect(summarizeWorkoutSteps([step], lang)).toBe("Easy");
      expect(sessionText(workout, { lang })[0].sentences).toEqual([{ text: "Easy." }]);
    });
  });
});

test("a typed name replaces every registered language", () => {
  expect(everyLanguage("name", "Mon plan")).toMatchObject({ name: "Mon plan", nameEn: "Mon plan" });
});

test("only null and undefined fall back, an empty text stays empty", () => {
  for (const lang of ["it", "en"]) expect(pickField({ description: "Texte", descriptionEn: "" }, "description", lang, registry)).toBe("");
});

test("a step created in an optional language shows what is typed, French and English keep their blank twin", () => {
  expect(createDefaultSegment("effort", "fr")).toHaveProperty("descriptionEn", "");
  expect(createDefaultSegment("effort", "en")).toHaveProperty("descriptionEn", "");
  const step = { ...createDefaultSegment("effort", "it"), description: "Corsa" };
  expect(pickField(step, "description", "it", registry)).toBe("Corsa");
});

test("renaming never leaves the name of another language behind", () => {
  const named = renameCustomWorkout({ name: "", nameEn: "" } as WorkoutTemplate, "Corsa", "it", registry);
  expect(pickField(named, "name", "it", registry)).toBe("Corsa");
  const renamed = renameCustomWorkout({ ...named, nameIt: "Corsa" } as WorkoutTemplate, "Renommee", "fr", registry);
  for (const lang of ["fr", "en", "it"]) expect(pickField(renamed, "name", lang, registry)).toBe("Renommee");
  // A translation that came with the copy survives a French rename (#67), unchanged rule.
  const copy = renameCustomWorkout({ name: "A", nameEn: "B", nameIt: "C" } as unknown as WorkoutTemplate, "A2", "fr", registry);
  expect(copy).toEqual({ name: "A2", nameEn: "B" } as WorkoutTemplate);
});

// ── Text that changed keeps every translation that is still true ──
const steps = { kind: "segment", description: "Trottinez", descriptionEn: "Jog", descriptionIt: "Corri" } as unknown as WorkoutStepSegment;

test("a typed step instruction shows in the language it was typed in", () => {
  const it = describeStep(steps, "Camminata", "it", registry);
  expect(pickField(it, "description", "it", registry)).toBe("Camminata");
  // French and English keep their own fields, only the stale optional text goes.
  for (const lang of ["fr", "en"]) expect(describeStep(steps, "Marchez", lang, registry)).toEqual({ kind: "segment", description: "Marchez", descriptionEn: "Jog" } as unknown as WorkoutStepSegment);
  expect(describeStep(steps, "", "it", registry).description).toBe("");
});

test("an adjusted copy keeps its steps in every language and only its name changes", () => {
  const source = { id: "X-001", name: "A", nameEn: "B", nameIt: "C", mainSetTemplate: [steps] } as unknown as WorkoutTemplate;
  const copy = createAdjustedCopy(source, "CUSTOM-x", registry);
  expect(copy).toEqual({ ...source, id: "CUSTOM-x", sourceWorkoutId: "X-001", name: "A (ajusté)", nameEn: "B (adjusted)", nameIt: "C (adjusted)" } as unknown as WorkoutTemplate);
});

test("a new VMA rewrites the pace of an optional note and keeps its text", () => {
  const plan = createFreePlan("Test", 1);
  const base = { dayOfWeek: 2, workoutId: "END-001", sessionType: "endurance", isKeySession: false, estimatedDurationMin: 40,
    notes: "Allure endurance : 7:31 - 8:47/km\nLigne", notesEn: "Easy pace: 7:31 - 8:47/km\nLine" };
  const notesAfter = (notesIt: string) => {
    plan.weeks[0].sessions = [{ ...base, notesIt } as unknown as PlanSession];
    const s = applyPlanVma(plan, 17.5, "2026-11-19", registry).weeks[0].sessions[0] as unknown as Record<string, string>;
    return s;
  };
  const range = formatPaceRange(calculateTrainingPaces(17.5, plan.config.runnerLevel).E);
  expect(notesAfter("Ritmo facile: 7:31 - 8:47/km\nLungo").notesIt).toBe(`Ritmo facile: ${range}/km\nLungo`);
  // Not the pace the plan wrote: an accurate English note beats a stale one.
  expect(notesAfter("Ritmo: 6:00 - 6:30/km").notesIt).toBeUndefined();
  expect(notesAfter("").notesIt).toBeUndefined();
  // A note without a pace gets one, as in French, and a second VMA replaces it.
  plan.weeks[0].sessions = [{ ...base, notes: "Jour de course", notesEn: "Race day", notesIt: "Giorno di gara" } as unknown as PlanSession];
  const once = applyPlanVma(plan, 15, "2026-11-19", registry);
  const twice = applyPlanVma(once, 17.5, "2026-11-19", registry).weeks[0].sessions[0] as unknown as Record<string, string>;
  expect(twice.notesIt).toBe(`${range}/km\nGiorno di gara`);
});
