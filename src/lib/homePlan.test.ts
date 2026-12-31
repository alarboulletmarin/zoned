import { describe, expect, test } from "bun:test";
import { buildAssistedConfig, earliestRaceDate, emptyPlanForm } from "@/lib/planCreate";
import {
  HOME_DAYS, HOME_GOALS, homeConfig, INITIAL_ANSWERS, isTooSoon, minWeeksOf, openingWeek, phasesOf, poseOf,
  raceDateOf, relativeWeeksOf, samePlace, startHref, type HomeAnswers,
} from "./homePlan";
import { calculatePlanWeekCount, defaultPlanStart } from "./planDates";

const TODAY = "2026-12-30";
const ask = (a: Partial<HomeAnswers>): HomeAnswers => ({ ...INITIAL_ANSWERS, ...a });

describe("what the sentence asks the generator", () => {
  test("is what the plan flow would ask, for every goal, day count and date", () => {
    for (const goal of HOME_GOALS) {
      if (goal === "zero") continue;
      for (const days of HOME_DAYS) {
        for (const date of [null, "2027-08-29"]) {
          const answers = ask({ goal, days, date });
          const config = homeConfig(answers, TODAY);
          if (goal === "10K" && days === 3 && date === null) {
            expect(config).toBeNull(); // the snapshot
            continue;
          }
          const { createdAt, ...asked } = config!;
          const { createdAt: _, ...flow } = buildAssistedConfig(
            { ...emptyPlanForm(), raceDistance: goal, daysPerWeek: days, raceDate: raceDateOf(answers, TODAY) },
            TODAY,
          );
          expect(createdAt).toStartWith(TODAY);
          expect(asked).toEqual(flow);
        }
      }
    }
  });

  test("a relative date is a Sunday, as many weeks away as the sentence says, whatever today is", () => {
    for (const today of ["2026-12-28", "2026-12-30", "2027-01-03", "2028-02-29"]) {
      for (const goal of ["5K", "10K", "semi", "marathon"] as const) {
        const date = raceDateOf(ask({ goal }), today);
        expect(new Date(`${date}T12:00:00`).getDay()).toBe(0);
        expect(calculatePlanWeekCount(defaultPlanStart(today), date)).toBe(relativeWeeksOf(goal));
      }
    }
  });

  test("a longer distance stretches a relative date, never a chosen one", () => {
    expect(relativeWeeksOf("10K")).toBe(12);
    expect(relativeWeeksOf("marathon")).toBe(minWeeksOf("marathon"));
    const chosen = ask({ date: "2027-02-14" });
    expect(isTooSoon({ ...chosen, goal: "5K" }, TODAY)).toBe(false);
    expect(isTooSoon({ ...chosen, goal: "marathon" }, TODAY)).toBe(true);
    expect(homeConfig({ ...chosen, goal: "marathon" }, TODAY)).toBeNull();
    expect(startHref({ ...chosen, goal: "marathon" }, TODAY)).toContain("date=2027-02-14");
  });

  test("the first date that is not too close is the one the plan flow allows", () => {
    for (const goal of ["5K", "10K", "semi", "marathon"] as const) {
      const first = earliestRaceDate(minWeeksOf(goal), TODAY);
      expect(isTooSoon(ask({ goal, date: first }), TODAY)).toBe(false);
      const before = new Date(`${first}T12:00:00Z`);
      before.setUTCDate(before.getUTCDate() - 1);
      expect(isTooSoon(ask({ goal, date: before.toISOString().slice(0, 10) }), TODAY)).toBe(true);
    }
  });

  test("the way into the plan flow", () => {
    expect(startHref(INITIAL_ANSWERS, null)).toBe("/plan/new?distance=10K&days=3");
    expect(startHref(INITIAL_ANSWERS, TODAY)).toBe(`/plan/new?distance=10K&days=3&date=${raceDateOf(INITIAL_ANSWERS, TODAY)}`);
    expect(startHref(ask({ goal: "zero", date: "2027-05-30" }), TODAY)).toBe("/plan/new?prebuilt=zero-a-30-minutes");
  });
});

describe("reading the weeks", () => {
  const weeks = (["base", "base", "build", "build", "peak", "taper"] as const).map((phase, i) => ({ phase, light: i === 3 }));

  test("phases are the runs of one phase", () => {
    expect(phasesOf(weeks)).toEqual([
      { phase: "base", start: 0, end: 1 }, { phase: "build", start: 2, end: 3 },
      { phase: "peak", start: 4, end: 4 }, { phase: "taper", start: 5, end: 5 },
    ]);
    expect(phasesOf([])).toEqual([]);
  });

  test("the pose says the week", () => {
    expect(weeks.map((_, i) => poseOf(weeks, i))).toEqual([2, 2, 4, 1, 5, "finish"]);
  });

  test("the first week shown is near the middle, and not a light one", () => {
    expect(openingWeek(weeks)).toBe(4);
    expect(openingWeek([{ light: false }])).toBe(0);
    expect(openingWeek([{ light: true }, { light: true }])).toBe(1);
  });

  test("the chosen week keeps its place in a longer or shorter plan", () => {
    expect(samePlace(0, 12, 30)).toBe(0);
    expect(samePlace(11, 12, 30)).toBe(29);
    expect(samePlace(29, 30, 6)).toBe(5);
    expect(samePlace(5, 12, 12)).toBe(5);
    expect(samePlace(0, 1, 6)).toBe(0);
  });
});
