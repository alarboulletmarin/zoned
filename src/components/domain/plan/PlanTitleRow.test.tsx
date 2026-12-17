import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import i18next from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import frPlan from "@/i18n/locales/fr/plan.json";
import type { PlanCountdown } from "@/lib/planCardModel";
import { PlanTitleRow } from "./PlanTitleRow";

const i18n = i18next.createInstance();
await i18n.use(initReactI18next).init({ lng: "fr", defaultNS: "plan", resources: { fr: { plan: frPlan } } });

const race = (days: number): PlanCountdown => ({ kind: "race", days, date: "2027-01-24" });
const NAME = "10 km de janvier";

function render(countdown: PlanCountdown | null, week = 4, currentWeek = 4, totalWeeks = 10, name = NAME) {
  const row = createElement(PlanTitleRow, { name, countdown, week, currentWeek, totalWeeks, onGo: () => {} });
  return renderToStaticMarkup(createElement(I18nextProvider, { i18n }, row));
}

describe("PlanTitleRow", () => {
  test("un nom de 80 caractères reste entier, dans le titre et son infobulle", () => {
    const long = "a".repeat(80);
    const html = render(race(54), 4, 4, 10, long);
    expect(html).toContain(`title="${long}"`);
    expect(html).toContain(`>${long}</h1>`);
  });
  test.each([[1, "1 jour avant la course"], [9, "9 jours avant la course"], [54, "54 jours avant la course"], [100, "100 jours avant la course"]] as const)("à %d jours : %s", (days, label) => {
    expect(render(race(days))).toContain(`>${label}<`);
  });
  test("le jour même se dit Jour J, sans la date ni la phrase", () => {
    expect(render(race(0))).toContain(">Jour J<");
    expect(render(race(54))).toContain("54 jours avant la course");
  });
  test("sans course, ou terminé : pas de J-N", () => {
    expect(render({ kind: "end", days: 12, date: "2027-01-24" })).not.toContain("zn-plantitle__days");
    expect(render(null)).not.toContain("zn-plantitle__days");
  });
  test("Cette semaine garde sa place, caché sur la semaine en cours", () => {
    expect(render(null, 4, 4)).toContain('data-hidden="true"');
    expect(render(null, 5, 4)).toContain("zn-weektoday");
    expect(render(null, 5, 4)).not.toContain("data-hidden");
  });
  test("pas commencé, terminé ou une seule semaine : pas de lien", () => {
    for (const [w, now, total] of [[1, 0, 10], [1, -3, 10], [10, 11, 10], [1, 1, 1]]) {
      expect(render(null, w, now, total)).not.toContain("zn-weektoday");
    }
  });
});
