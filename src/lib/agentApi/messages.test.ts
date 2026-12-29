import { expect, test } from "bun:test";
import { LANGUAGE_CODES } from "@/i18n/languages";
import type { ImportIssue, ImportIssueCode } from "./importPayload";
import { describeIssue } from "./messages";
import source from "./messages.ts" with { type: "text" };

const path = "weeks[2].sessions[0].day";
const range = { count: 3, min: 4, max: 52 };

/** One sample per code. */
const SAMPLES: Record<ImportIssueCode, Omit<ImportIssue, "code">[]> = {
  not_object: [{ path: "", params: { got: "array" } }],
  unsupported_version: [{ path: "version", params: { value: 9, expected: 1 } }],
  unknown_kind: [{ path: "kind", params: { value: "x" } }],
  unknown_field: [{ path, params: { allowed: "a, b" } }],
  missing_field: [{ path, params: {} }],
  invalid_type: [{ path, params: { expected: "number", got: "string" } }],
  invalid_enum: [{ path, params: { value: "x", allowed: "a, b" } }],
  invalid_date: [{ path: "raceDate", params: { value: "x" } }],
  date_in_past: [{ path: "raceDate", params: { value: "2020-01-01", today: "2026-12-23" } }],
  out_of_range: [
    { path, params: { value: 9, min: 0, max: 6 } },
    { path, params: { value: 9, min: 0, max: 6, integer: "yes" } },
  ],
  race_before_start: [{ path: "raceDate", params: { raceDate: "2027-01-01", startDate: "2027-02-01" } }],
  weeks_out_of_range: [{ path: "weeks", params: range }, { path: "raceDate", params: { ...range, from: "2027-01-04" } }],
  weeks_below_recommended: [{ path: "raceDate", params: { ...range, distance: "semi" } }],
  text_too_long: [{ path, params: { length: 900, max: 500 } }],
  unknown_workout: [{ path, params: { workoutId: "X-1", suggestion: "END-001" } }, { path, params: { workoutId: "X-1" } }],
  custom_workout: [{ path, params: { workoutId: "CUSTOM-1" } }],
  too_many_sessions_day: [{ path: "weeks[2]", params: { count: 5, day: 2, max: 3 } }],
  empty_plan: [{ path: "weeks", params: {} }],
  start_moved_to_monday: [{ path: "startDate", params: { from: "2027-01-05", to: "2027-01-04" } }],
  empty_week: [{ path: "weeks[2]", params: {} }],
  invalid_format: [{ path: "time", params: { value: "x", expected: "h:mm" } }],
  conflicting_fields: [{ path: "time", params: { other: "pace" } }],
  time_needs_road_distance: [{ path: "time", params: { distance: "trail" } }],
  default_applied: [{ path: "level", params: { value: "intermediate" } }, { path: "longrun", params: { value: "sun" } }],
};

const issues = Object.entries(SAMPLES).flatMap(([code, list]) => list.map((s) => ({ code: code as ImportIssueCode, ...s })));

// Tests are not type-checked: the samples are held to the switch by its own cases.
test("every code has a sample", () => {
  const cases = [...source.matchAll(/case "(\w+)":/g)].map((m) => m[1]);
  expect(Object.keys(SAMPLES).sort()).toEqual(cases.sort());
});

// German has no sentences here yet and reads English. Portuguese too, while it is
// being translated: take "pt" out before the language merges (#316).
test.each(LANGUAGE_CODES.filter((code) => !["en", "de", "pt"].includes(code)))("every import issue has its own sentence in %s", (lang) => {
  for (const issue of issues) {
    const text = describeIssue(issue, lang);
    expect(text).not.toBe(describeIssue(issue, "en"));
    expect(text).not.toContain("undefined");
  }
});

test("Spanish places the issue and names the day, the distance and the default", () => {
  const es = (code: ImportIssueCode, n = 0) => describeIssue({ code, ...SAMPLES[code][n] }, "es");
  expect(es("too_many_sessions_day")).toBe("semana 3: 5 sesiones el miércoles (day 2), máximo 3 al día.");
  expect(es("unknown_workout")).toBe("semana 3, sesión 1: sesión X-1 desconocida. ¿Querías decir END-001?");
  expect(es("weeks_below_recommended")).toContain("para esta distancia (medio maratón)");
  expect(es("default_applied", 1)).toBe("Día de la tirada larga no indicado, valor por defecto: domingo.");
});
