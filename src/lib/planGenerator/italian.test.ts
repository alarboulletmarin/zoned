import { afterAll, describe, expect, setSystemTime, test } from "bun:test";
import i18n from "@/i18n";
import { getPrebuiltWeekBySlug } from "@/data/prebuilt-weeks";
import { stripLeadingDuration } from "@/lib/stepLabel";
import { prebuiltWeekToPlan } from "@/lib/weekToPlan";
import type { AssistedPlanConfig, TrainingPlan } from "@/types/plan";
import { generatePlan } from "./index";
import { addRaceRecovery } from "./raceRecovery";

const config: AssistedPlanConfig = {
  id: "it",
  planMode: "assisted",
  raceDistance: "trail",
  raceDate: "2027-04-25",
  startDate: "2026-12-07",
  daysPerWeek: 4,
  longRunDay: 6,
  runnerLevel: "intermediate",
  trainingGoal: "time",
  elevationGain: 1500,
  createdAt: "2026-12-03T09:00:00.000Z",
  intermediateGoals: [{ raceDistance: "10K", raceDate: "2027-02-14", priority: "A" }],
};

/** Every generated French text has its Italian and Spanish twins, with the same number of lines. */
function expectTranslated(plan: TrainingPlan) {
  expect(plan.nameIt).toBeTruthy();
  expect(plan.nameEs).toBeTruthy();
  for (const week of plan.weeks) {
    expect(week.weekLabelIt).toBeTruthy();
    expect(week.weekLabelEs).toBeTruthy();
    for (const s of week.sessions) {
      if (s.notes) {
        expect(s.notesIt?.split("\n").length).toBe(s.notes.split("\n").length);
        expect(s.notesEs?.split("\n").length).toBe(s.notes.split("\n").length);
      }
      for (const note of s.paceNotes ?? []) {
        expect(note.descriptionIt).toStartWith("Ritmo ");
        expect(note.descriptionEs).toStartWith("Ritmo ");
      }
    }
  }
}

describe("generated plans in Italian and Spanish", () => {
  afterAll(() => setSystemTime());

  test("a race plan with climb and an intermediate race", async () => {
    setSystemTime(new Date("2026-12-03T09:00:00"));
    const plan = await generatePlan(config);
    expectTranslated(plan);
    expect(plan.nameIt).toBe("Piano Trail - 25 aprile 2027");
    expect(plan.nameEs).toBe("Plan de trail - 25 de abril de 2027");
    const notes = plan.weeks.flatMap((w) => w.sessions.map((s) => s.notesIt ?? "")).join("\n");
    for (const text of ["Dislivello:", "La gara ha 1500m D+", "Giorno di gara - Trail", "Gara intermedia"]) {
      expect(notes).toContain(text);
    }
    const notesEs = plan.weeks.flatMap((w) => w.sessions.map((s) => s.notesEs ?? "")).join("\n");
    for (const text of ["Desnivel:", "La carrera tiene 1500 m D+", "Día de carrera - Trail", "Carrera intermedia: 10 km"]) {
      expect(notesEs).toContain(text);
    }
    expect(addRaceRecovery(plan).weeks.at(-1)?.weekLabelEs).toBe("Recuperación después de la carrera");
  });

  test("a plan without a race", async () => {
    setSystemTime(new Date("2026-12-03T09:00:00"));
    const plan = await generatePlan({ ...config, raceDate: undefined, intermediateGoals: undefined, planPurpose: "base_building" });
    expectTranslated(plan);
    expect(plan.nameIt).toStartWith("Costruzione della base · ");
    expect(plan.nameEs).toStartWith("Construcción de base, ");
    expect(plan.weeks.map((w) => w.weekLabelEs)).not.toContain("Semana de carrera");
  });
});

test("a ready-made week takes its Italian name only for an Italian reader", () => {
  const week = { ...getPrebuiltWeekBySlug("premiers-pas")!, nameIt: "Primi passi" };
  const before = i18n.language;
  try {
    // Other suites mock @/i18n process-wide: only the language is read here.
    i18n.language = "it";
    expect(prebuiltWeekToPlan(week).config.planName).toBe("Primi passi");
    i18n.language = "en";
    expect(prebuiltWeekToPlan(week).config.planName).toBe(week.name);
  } finally {
    i18n.language = before;
  }
});

test("the Italian link word leaves with the duration", () => {
  expect(stripLeadingDuration("10min di corsa lenta", 600)).toBe("Corsa lenta");
});
