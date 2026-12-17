import { describe, expect, mock, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import i18next from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import frPlan from "@/i18n/locales/fr/plan.json";
import type { TrainingPlan } from "@/types/plan";
import type { PlanDayListEditActions } from "./PlanDayList";

mock.module("@/i18n", () => ({ default: { language: "fr" } }));

// Bun imports SVGs as paths; Vite turns these decorative assets into components.
for (const asset of ["run", "cycling", "commute", "swimming", "cross-training", "yoga", "rest", "runner-full-body"]) {
  mock.module(`@/assets/pictos/${asset}.svg?react`, () => ({
    default: (props: Record<string, unknown>) => createElement("svg", props),
  }));
}

const { PlanDayList } = await import("./PlanDayList");
const { buildPlanWeekModel } = await import("@/lib/planWeekModel");

const i18n = i18next.createInstance();
await i18n.use(initReactI18next).init({ lng: "fr", defaultNS: "plan", resources: { fr: { plan: frPlan } } });

const none = () => undefined;
const edit = { drag: { drag: null, onPointerDown: none }, canRedraw: () => false } as unknown as PlanDayListEditActions;

function render(mode: "read" | "edit", withEdit: boolean, empty = false) {
  const session = { dayOfWeek: 1, workoutId: "END-001", sessionType: "endurance", estimatedDurationMin: 40, status: "planned" };
  const plan = {
    id: "p",
    totalWeeks: 1,
    phases: [],
    config: { id: "p", createdAt: "2026-10-26T00:00:00.000Z", startDate: "2026-10-26" },
    weeks: [{ weekNumber: 1, phase: "base", sessions: empty ? [] : [session] }],
  } as unknown as TrainingPlan;
  const model = buildPlanWeekModel(plan, 1, new Date(2026, 9, 28), none, [])!;
  const list = createElement(PlanDayList, {
    model,
    mode,
    nameOf: () => "Footing",
    workoutOf: none,
    edit: withEdit ? edit : undefined,
  });
  return renderToStaticMarkup(createElement(I18nextProvider, { i18n }, list));
}
const count = (html: string, re: RegExp) => html.match(re)?.length ?? 0;

describe("PlanDayList", () => {
  test("l'aperçu de création, sans actions, ne porte rien de l'édition", () => {
    expect(render("read", false)).not.toMatch(/zn-planday__grow|zn-plansess__grip|zn-iconbtn/);
  });
  test("la page garde Ajouter monté en lecture, sans poignée ni menu", () => {
    const html = render("read", true);
    expect(count(html, /zn-planday__grow/g)).toBe(7);
    expect(count(html, /zn-plansess__state/g)).toBe(1);
    expect(html).not.toMatch(/zn-plansess__grip|zn-iconbtn/);
  });
  test("en édition, la poignée remplace la coche et le menu s'ouvre", () => {
    const html = render("edit", true);
    expect(html).not.toContain("zn-plansess__state");
    expect(count(html, /zn-plansess__grip/g)).toBe(1);
    expect(count(html, /zn-iconbtn/g)).toBeGreaterThan(0);
  });
  test("une semaine vide s'édite : sept jours où ajouter", () => {
    expect(count(render("edit", true, true), /zn-planday__grow/g)).toBe(7);
  });
});
