import { describe, expect, test } from "bun:test";
import { adviceOfWeek, recoveryAdvice, withSport } from "./index";

/** First day after the Monday that follows the race week with a planned run, per length. */
const FIRST_RUN_DAY = { 1: 3, 2: 9, 3: 11 } as const;

describe("the advice after the race", () => {
  for (const weeks of [1, 2, 3] as const) {
    for (let weekday = 0; weekday < 7; weekday++) {
      const gap = 6 - weekday; // days of the race week that follow the race
      test(`${weeks} week(s), race on weekday ${weekday}: one advice for each day`, () => {
        const days: { id: string; day: number }[] = [];
        for (let index = -1; index < weeks; index++) {
          for (const { advice, fromDay, toDay } of adviceOfWeek(weeks, index, gap)) {
            for (let day = fromDay; day <= toDay; day++) days.push({ id: advice.id, day });
          }
        }
        expect(days.map((d) => d.day)).toEqual(Array.from({ length: gap + weeks * 7 }, (_, i) => i + 1));
        for (const { id, day } of days) {
          // "Soreness at its worst" and the other first days, never later than day 3.
          if (id === "long-2" || id === "short-2") expect(day).toBeLessThanOrEqual(3);
          // Advice that talks of runs waits for the week that plans them.
          if (/^(marathon|ultra)-/.test(id) && id !== "ultra-1") {
            expect(day - gap).toBeGreaterThanOrEqual(FIRST_RUN_DAY[weeks] - 1);
          }
        }
      });
    }
    test(`${weeks} week(s), Sunday race: the days are those of the data`, () => {
      const shown = Array.from({ length: weeks }, (_, i) => adviceOfWeek(weeks, i)).flat();
      expect(shown.map((s) => [s.advice.id, s.fromDay, s.toDay])).toEqual(
        recoveryAdvice.filter((a) => a.weeks.includes(weeks)).map((a) => [a.id, a.fromDay, a.toDay]),
      );
    });
  }

  test("a Monday marathon: rest and soreness in the race week, then the next advice", () => {
    expect(adviceOfWeek(2, -1, 6).map((s) => s.advice.id)).toEqual(["long-1", "long-2", "long-3"]);
    expect(adviceOfWeek(2, 0, 6)[0].advice.id).toBe("long-3");
    expect(adviceOfWeek(1, 0, 6)[0].advice.id).toBe("short-3");
  });
});

test("the sport comes before the name, once", () => {
  const t = (key: string) => (key.endsWith("cycling") ? "Vélo" : "Natation");
  expect(withSport("Sortie récupération", "cycling", t)).toBe("Vélo, Sortie récupération");
  expect(withSport("Sortie vélo facile", "cycling", t)).toBe("Sortie vélo facile");
  expect(withSport("Footing", "running", t)).toBe("Footing");
  expect(withSport("Footing", undefined, t)).toBe("Footing");
});
