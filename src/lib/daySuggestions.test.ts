import { describe, expect, mock, test } from "bun:test";
import type { WorkoutTemplate } from "@/types";
import type { WeekSession } from "./daySuggestions";

// La durée passe par transforms.ts, qui lit la langue : i18n reste hors du test.
mock.module("@/i18n", () => ({ default: { language: "fr" } }));

const { loadAllWorkouts, categories } = await import("@/data/workouts");
const { loadAllStrengthSessions } = await import("@/data/strength");
const { suggestForDay } = await import("./daySuggestions");
const { PICKER_FAMILIES, pickerFamilies } = await import("./libraryFilters");

const workouts = await loadAllWorkouts();
const strength = await loadAllStrengthSessions();
const byId = new Map<string, WorkoutTemplate>(workouts.map((w) => [w.id, w]));

const session = (dayOfWeek: number, sessionType: WeekSession["sessionType"], minutes = 45): WeekSession => ({
  dayOfWeek,
  sessionType,
  estimatedDurationMin: minutes,
  workoutId: `X-${dayOfWeek}-${sessionType}`,
});

const suggest = (day: number, week: WeekSession[], phase?: Parameters<typeof suggestForDay>[0]["phase"]) =>
  suggestForDay({ day, week, phase, workouts, strength });

const categoryOf = (id: string) => byId.get(id)?.category ?? "strength";

describe("suggestForDay", () => {
  test("an empty week: a quality for the phase, then strength", () => {
    const out = suggest(2, [], "build");
    expect(out.map((s) => s.reason)).toEqual(["noQuality", "noStrength"]);
    expect(categoryOf(out[0].workout.id)).toBe("threshold");
    const renfo = strength.find((s) => s.id === out[1].workout.id);
    expect(["runner_full_body", "runner_lower", "runner_core"]).toContain(renfo?.category ?? "");
  });

  test("the quality follows the phase", () => {
    expect(categoryOf(suggest(2, [], "base")[0].workout.id)).toBe("fartlek");
    expect(categoryOf(suggest(2, [], "peak")[0].workout.id)).toBe("vma_intervals");
    expect(categoryOf(suggest(2, [], "taper")[0].workout.id)).toBe("race_pace");
  });

  test("no quality in a recovery phase", () => {
    expect(suggest(2, [], "recovery").map((s) => s.reason)).toEqual(["noStrength", "easy"]);
  });

  test("the day after a hard session: never a quality nor the long run", () => {
    const week = [session(1, "threshold", 60)];
    const out = suggest(2, week, "build");
    expect(out[0].reason).toBe("afterHard");
    expect(categoryOf(out[0].workout.id)).toBe("recovery");
    expect(out.map((s) => s.reason)).not.toContain("noQuality");
  });

  test("the day before a long run stays easy", () => {
    const out = suggest(5, [session(6, "long_run", 100)], "build");
    expect(out[0].reason).toBe("beforeHard");
    expect(categoryOf(out[0].workout.id)).toBe("endurance");
    expect(out.map((s) => s.reason)).not.toContain("noLong");
  });

  test("the long run is offered on a weekend day only", () => {
    const week = [session(1, "threshold"), session(3, "endurance")];
    expect(suggest(6, week)[0].reason).toBe("noLong");
    expect(suggest(4, week).map((s) => s.reason)).not.toContain("noLong");
  });

  test("a full week: strength, then a footing as long as the other easy days", () => {
    const week = [
      session(0, "endurance", 40),
      session(1, "vo2max", 60),
      session(3, "endurance", 40),
      session(6, "long_run", 100),
    ];
    const out = suggest(4, week, "build");
    expect(out.map((s) => s.reason)).toEqual(["noStrength", "likeEasy"]);
    expect(out[1].workout.typicalDuration.min).toBeLessThanOrEqual(60);
  });

  test("never twice the same session, never one already in the week", () => {
    const first = suggest(2, []);
    const again = suggest(2, first.map((s, i) => ({ ...session(i, "endurance"), workoutId: s.workout.id })));
    const ids = again.map((s) => s.workout.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of first) expect(ids).not.toContain(s.workout.id);
  });

  test("a day that already holds a hard session gets no second one", () => {
    const out = suggest(5, [session(5, "threshold", 60)], "build");
    expect(out.map((s) => s.reason)).not.toContain("noLong");
    expect(out.map((s) => s.reason)).not.toContain("noQuality");
  });

  test("the neighbouring weeks count as neighbours, not as the week", () => {
    const around = [session(-1, "long_run", 100), session(7, "threshold", 60)];
    const monday = suggestForDay({ day: 0, week: [], phase: "build", workouts, strength, around });
    expect(monday[0].reason).toBe("afterHard");
    const sunday = suggestForDay({ day: 6, week: [], phase: "build", workouts, strength, around });
    expect(sunday[0].reason).toBe("beforeHard");
    const wednesday = suggestForDay({ day: 2, week: [], phase: "build", workouts, strength, around });
    expect(wednesday[0].reason).toBe("noQuality");
  });

  test("an empty catalogue gives nothing", () => {
    expect(suggestForDay({ day: 2, week: [], workouts: [], strength: [] })).toEqual([]);
  });
});

describe("PICKER_FAMILIES", () => {
  test("every running category is in exactly one family", () => {
    for (const category of categories) {
      const owners = PICKER_FAMILIES.filter((f) => f.categories.includes(category));
      expect(owners.map((f) => f.id)).toHaveLength(1);
    }
  });

  test("a family without sessions is not offered, other always is", () => {
    expect(pickerFamilies(workouts)).toEqual(["easy", "threshold", "intervals", "long", "race", "other"]);
    expect(pickerFamilies(workouts.filter((w) => w.category === "long_run"))).toEqual(["long", "other"]);
    expect(pickerFamilies([])).toEqual(["other"]);
  });
});
