import { expect, test } from "bun:test";
import { getLanguage, pickField } from "@/lib/i18n-utils";
import { planFilename } from "./planFilename";

const plan = { id: "p", name: "Plan Marathon", nameEn: "Marathon Plan", nameEs: "Plan de maratón", config: { raceDistance: "marathon" } };

test("the file takes the name the reader sees, a renamed plan its new one", () => {
  expect(planFilename(plan, "pdf")).toBe(`plan-marathon-${pickField(plan, "name", getLanguage())}.pdf`);
  expect(planFilename({ ...plan, config: { ...plan.config, planName: "Mi plan" } }, "ics")).toBe("plan-marathon-Mi plan.ics");
  expect(planFilename({ id: "p", name: " " }, "json")).toBe("plan-free-p.json");
});
