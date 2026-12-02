import { expect, test } from "bun:test";
import { checkCoverage } from "./check-i18n-parity";

const reference = { title: "Hello {{name}}", section: { count: "{{count}} workouts", plain: "Welcome" } };
const locales = { it: { title: "Ciao {{ name }}", section: { count: "{{total}} allenamenti" } } };

test("an optional third locale reports missing keys separately from invalid placeholders", () => {
  expect(checkCoverage(reference, locales.it)).toEqual({
    total: 3, missing: ["section.plain"], placeholders: ["section.count"],
  });
  expect(checkCoverage(reference, {})).toEqual({
    total: 3, missing: ["title", "section.count", "section.plain"], placeholders: [],
  });
});

test("interpolation permits reordered, repeated, formatted and unescaped tokens", () => {
  expect(checkCoverage(
    { text: "{{name}} {{count, number}} {{name}}", list: ["{{- name}}"] },
    { text: "{{count}} {{name}}", list: ["{{ name }}"] },
  ).placeholders).toEqual([]);
  expect(checkCoverage({ text: "Plain" }, { text: "{{unexpected}}" }).placeholders).toEqual(["text"]);
});
