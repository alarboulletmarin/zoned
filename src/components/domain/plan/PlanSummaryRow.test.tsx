import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import i18next from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import frPlan from "@/i18n/locales/fr/plan.json";
import { generatePlan } from "@/lib/planGenerator";
import { computePlanStats } from "@/lib/planStats";
import type { TrainingPlan } from "@/types/plan";
import { PlanSummaryRow } from "./PlanSummaryRow";

const i18n = i18next.createInstance();
await i18n.use(initReactI18next).init({ lng: "fr", defaultNS: "plan", resources: { fr: { plan: frPlan } } });

const plan = await generatePlan({
  id: "p", createdAt: "2026-12-01T00:00:00Z", startDate: "2026-12-07", longRunDay: 6,
  raceDistance: "semi", runnerLevel: "intermediate", daysPerWeek: 4, trainingGoal: "finish",
  vma: 15, planPurpose: "race", raceDate: "2027-03-14", includeStrength: false,
});
const km = Math.round(computePlanStats(plan).totalEstimatedKm);

function render(p: TrainingPlan) {
  const row = createElement(PlanSummaryRow, { plan: p, end: "2027-03-14", onOpen: () => {} });
  return renderToStaticMarkup(createElement(I18nextProvider, { i18n }, row));
}

describe("PlanSummaryRow", () => {
  test("semaines, kilomètres et course, puis la porte des chiffres", () => {
    const html = render(plan);
    expect(km).toBeGreaterThan(0);
    expect(html).toContain(`${plan.totalWeeks - 1} semaines, ${km} km, course le `);
    expect(html).toContain("Chiffres");
    expect(html).toContain("Voir les chiffres du plan");
  });
  test("sans course : jusqu'à la fin du plan", () => {
    const html = render({ ...plan, config: { ...plan.config, raceDate: undefined } } as unknown as TrainingPlan);
    expect(html).toContain(`${km} km, jusqu&#x27;au `);
  });
  test("sans kilomètres, pas de 0 km", () => {
    const empty = { ...plan, weeks: plan.weeks.map((w) => ({ ...w, sessions: [], targetKm: undefined })) } as TrainingPlan;
    const html = render(empty);
    expect(html).not.toContain(" km");
    expect(html).toContain(`${plan.totalWeeks - 1} semaines, course le `);
  });
});
