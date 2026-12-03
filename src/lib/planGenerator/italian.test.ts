import { afterAll, describe, expect, setSystemTime, test } from "bun:test";
import i18n from "@/i18n";
import { getPrebuiltWeekBySlug } from "@/data/prebuilt-weeks";
import { stripLeadingDuration } from "@/lib/stepLabel";
import { prebuiltWeekToPlan } from "@/lib/weekToPlan";
import type { AssistedPlanConfig, TrainingPlan } from "@/types/plan";
import { generatePlan } from "./index";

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

/** Every generated French text has its Italian twin, with the same number of lines. */
function expectItalian(plan: TrainingPlan) {
  expect((plan as { nameIt?: string }).nameIt).toBeTruthy();
  for (const week of plan.weeks) {
    expect(week.weekLabelIt).toBeTruthy();
    for (const s of week.sessions) {
      if (s.notes) expect(s.notesIt?.split("\n").length).toBe(s.notes.split("\n").length);
      for (const note of s.paceNotes ?? []) expect(note.descriptionIt).toStartWith("Ritmo ");
    }
  }
}

describe("generated plans in Italian", () => {
  afterAll(() => setSystemTime());

  test("a race plan with climb and an intermediate race", async () => {
    setSystemTime(new Date("2026-12-03T09:00:00"));
    const plan = await generatePlan(config);
    expectItalian(plan);
    expect(plan.nameIt).toBe("Piano Trail - 25 aprile 2027");
    const notes = plan.weeks.flatMap((w) => w.sessions.map((s) => s.notesIt ?? "")).join("\n");
    for (const text of ["Dislivello:", "La gara ha 1500m D+", "Giorno di gara - Trail", "Gara intermedia"]) {
      expect(notes).toContain(text);
    }
  });

  test("a plan without a race", async () => {
    setSystemTime(new Date("2026-12-03T09:00:00"));
    const plan = await generatePlan({ ...config, raceDate: undefined, intermediateGoals: undefined, planPurpose: "base_building" });
    expectItalian(plan);
    expect(plan.nameIt).toStartWith("Costruzione della base · ");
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
