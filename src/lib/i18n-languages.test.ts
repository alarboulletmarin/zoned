import { describe, expect, test } from "bun:test";
import { LANGUAGES, type LanguageRegistry, type SupportedLanguage } from "@/i18n/languages";
import { extraLanguages, everyLanguage, dropOptionalLanguages, pickField } from "./i18n-utils";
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
  mutable.it = italian;
  try { run(); } finally { delete mutable.it; }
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

test("rewritten text loses its optional translations at every depth, not its own fields", () => {
  const item = { name: "A", nameEn: "B", nameIt: "C", unIt: 1, steps: [{ description: "x", descriptionIt: "y" }] };
  expect(dropOptionalLanguages(item, registry) as object).toEqual({ name: "A", nameEn: "B", unIt: 1, steps: [{ description: "x" }] });
  expect(dropOptionalLanguages(item, { fr: registry.fr, en: registry.en })).toEqual(item);
});

test("an empty English twin does not hide the typed text in an optional language", () => {
  expect(pickField({ description: "tape", descriptionEn: "" }, "description", "it", registry)).toBe("tape");
  expect(pickField({ description: "tape", descriptionEn: "" }, "description", "en", registry)).toBe("");
});
