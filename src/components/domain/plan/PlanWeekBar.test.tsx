import { describe, expect, mock, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import i18next from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import frPlan from "@/i18n/locales/fr/plan.json";
import type { PlanSession, TrainingPlan } from "@/types/plan";

mock.module("@/i18n", () => ({ default: { language: "fr" } }));

const { PlanWeekBar } = await import("./PlanWeekBar");
const { buildPlanCardModel } = await import("@/lib/planCardModel");
const { buildPlanWeekModel } = await import("@/lib/planWeekModel");

const i18n = i18next.createInstance();
await i18n.use(initReactI18next).init({
  lng: "fr",
  defaultNS: "plan",
  resources: { fr: { plan: frPlan } },
  interpolation: { escapeValue: false },
});

const run = (min: number) =>
  ({ dayOfWeek: 0, workoutId: "END-001", sessionType: "endurance", estimatedDurationMin: min, status: "planned" }) as PlanSession;

// Le plan part le lundi 26 octobre 2026 ; le 5 novembre est en semaine 2.
function render(total: number, week: number, currentWeek: number, minutes: (n: number) => number = (n) => 20 + n) {
  const plan = {
    id: "p",
    name: "P",
    nameEn: "P",
    totalWeeks: total,
    phases: [],
    config: { id: "p", createdAt: "2026-10-20T00:00:00.000Z", startDate: "2026-10-26", daysPerWeek: 4 },
    weeks: Array.from({ length: total }, (_, i) => ({
      weekNumber: i + 1,
      phase: "base",
      isRecoveryWeek: false,
      volumePercent: 100,
      sessions: minutes(i + 1) > 0 ? [run(minutes(i + 1))] : [],
    })),
  } as unknown as TrainingPlan;
  const today = new Date(2026, 9, 26 + (currentWeek - 1) * 7 + 3);
  const none = () => undefined;
  return renderToStaticMarkup(
    createElement(
      I18nextProvider,
      { i18n },
      createElement(PlanWeekBar, {
        plan,
        model: buildPlanWeekModel(plan, week, today, none, [])!,
        card: buildPlanCardModel(plan, today, none),
        currentWeek,
        onNavigate: none,
        onOpenPlan: none,
      }),
    ),
  );
}
const count = (html: string, re: RegExp) => html.match(re)?.length ?? 0;
const columns = /class="zn-weekbar__week"/g;

describe("PlanWeekBar", () => {
  test.each([1, 2, 10, 24, 52])("%d semaines : une colonne chacune, une seule choisie", (total) => {
    const html = render(total, total, 1);
    expect(count(html, columns)).toBe(total);
    expect(count(html, /aria-current="true"/g)).toBe(1);
    expect(html).not.toContain("NaN");
    expect(html).not.toContain("page.week");
  });

  test("les flèches s'arrêtent aux bornes", () => {
    expect(count(render(1, 1, 1), /disabled=""/g)).toBe(2);
    expect(count(render(10, 1, 1), /disabled=""/g)).toBe(1);
    expect(count(render(10, 5, 1), /disabled=""/g)).toBe(0);
    expect(count(render(10, 10, 1), /disabled=""/g)).toBe(1);
  });

  test("passé rempli, en cours et à venir vides", () => {
    const html = render(5, 2, 2);
    expect(count(html, /data-state="past"/g)).toBe(1);
    expect(count(html, /data-state="current"/g)).toBe(1);
    expect(count(html, /data-state="future"/g)).toBe(3);
    expect(count(html, /zn-planline__done/g)).toBe(1);
  });

  test("une semaine à 0 minute, un plan vide : hauteur 0, jamais NaN", () => {
    expect(render(3, 2, 1, (n) => (n === 2 ? 0 : 30))).toContain("--zn-h:0%");
    const empty = render(3, 1, 1, () => 0);
    expect(count(empty, /--zn-h:0%/g)).toBe(3);
    expect(empty).not.toContain("NaN");
  });

  test("Cette semaine garde sa place, caché sur la semaine en cours", () => {
    expect(render(10, 4, 4)).toContain('data-hidden="true"');
    const away = render(10, 5, 4);
    expect(away).toContain("zn-weekbar__today");
    expect(away).not.toContain("data-hidden");
  });

  test("pas commencé, terminé ou une seule semaine : pas de lien", () => {
    expect(render(10, 1, 0)).not.toContain("zn-weekbar__today");
    expect(render(10, 1, -3)).not.toContain("zn-weekbar__today");
    expect(render(10, 10, 11)).not.toContain("zn-weekbar__today");
    expect(render(1, 1, 1)).not.toContain("zn-weekbar__today");
  });

  test("le libellé d'une colonne dit tout", () => {
    expect(render(2, 1, 1)).toMatch(/aria-label="Semaine 1, [^"]+, semaine en cours"/);
  });
});
