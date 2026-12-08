import { describe, expect, mock, test } from "bun:test";
import type { WorkoutTemplate } from "@/types";
import type { WeekSession } from "./daySuggestions";

// La durée passe par transforms.ts, qui lit la langue : i18n reste hors du test.
mock.module("@/i18n", () => ({ default: { language: "fr" } }));

const { loadAllWorkouts, categories } = await import("@/data/workouts");
const { loadAllStrengthSessions } = await import("@/data/strength");
const { suggestForDay } = await import("./daySuggestions");
const { PICKER_FAMILIES, pickerFamilies } = await import("./libraryFilters");
const { placedDurationFor } = await import("./sessionPrecision");
const constants = await import("./planGenerator/constants");
const { RACE_SPECIFIC_FALLBACK } = await import("./planGenerator/selector");
const { sessionFromWorkout } = await import("./weekToPlan");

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


type Ctx = Omit<Parameters<typeof suggestForDay>[0], "day" | "week" | "workouts" | "strength">;

const suggestWith = (day: number, week: WeekSession[], ctx: Ctx = {}) =>
  suggestForDay({ day, week, ...ctx, workouts, strength });

const typeOf = (id: string) => byId.get(id)?.sessionType ?? "strength";
const LEVELS = ["beginner", "intermediate", "advanced", "elite"] as const;
const levelOf = (w: { difficulty: string }) => LEVELS.indexOf(w.difficulty as (typeof LEVELS)[number]);

describe("suggestForDay", () => {
  test("an empty week: a quality for the phase, then strength", () => {
    const out = suggest(2, [], "build");
    expect(out.map((s) => s.reason)).toEqual(["noQuality", "noStrength"]);
    expect(typeOf(out[0].workout.id)).toBe("vo2max");
    const renfo = strength.find((s) => s.id === out[1].workout.id);
    expect(["runner_full_body", "runner_lower", "runner_core"]).toContain(renfo?.category ?? "");
  });

  test("the quality follows the phase and the race distance, as the generator", () => {
    expect(typeOf(suggestWith(2, [], { phase: "base", raceDistance: "10K" })[0].workout.id)).toBe("fartlek");
    expect(typeOf(suggestWith(2, [], { phase: "build", raceDistance: "10K" })[0].workout.id)).toBe("vo2max");
    expect(typeOf(suggestWith(2, [], { phase: "build", raceDistance: "marathon" })[0].workout.id)).toBe("threshold");
    expect(typeOf(suggestWith(2, [], { phase: "base", raceDistance: "trail" })[0].workout.id)).toBe("hills");
    expect(typeOf(suggestWith(2, [], { phase: "taper", raceDistance: "semi" })[0].workout.id)).toBe("race_specific");
  });

  test("the quality type turns from one week to the next", () => {
    const one = suggestWith(2, [], { phase: "build", raceDistance: "10K", weekNumber: 0 })[0];
    const two = suggestWith(2, [], { phase: "build", raceDistance: "10K", weekNumber: 1 })[0];
    expect(typeOf(one.workout.id)).toBe("vo2max");
    expect(typeOf(two.workout.id)).toBe("threshold");
  });

  test("no quality in a recovery phase or a recovery week", () => {
    expect(suggest(2, [], "recovery").map((s) => s.reason)).toEqual(["noStrength", "easy"]);
    expect(suggestWith(2, [], { phase: "build", recoveryWeek: true }).map((s) => s.reason)).toEqual(["noStrength", "easy"]);
  });

  test("one quality in base up to five days a week, two later", () => {
    const week = [session(0, "fartlek", 50)];
    expect(suggestWith(3, week, { phase: "base", daysPerWeek: 4 }).map((s) => s.reason)).not.toContain("secondQuality");
    expect(suggestWith(3, week, { phase: "base", daysPerWeek: 6 })[0].reason).toBe("secondQuality");
    expect(suggestWith(3, week, { phase: "build", daysPerWeek: 4 })[0].reason).toBe("secondQuality");
    const two = [...week, session(5, "threshold", 50)];
    expect(suggestWith(3, two, { phase: "build" }).map((s) => s.reason)).not.toContain("secondQuality");
  });

  test("nothing above the runner's level, nothing a plan cannot promise", () => {
    for (const level of LEVELS) {
      for (const phase of ["base", "build", "peak", "taper"] as const) {
        for (let day = 0; day < 7; day++) {
          for (const s of suggestWith(day, [], { phase, level, raceDistance: "10K" })) {
            expect(levelOf(s.workout)).toBeLessThanOrEqual(LEVELS.indexOf(level));
            if ("selectionCriteria" in s.workout) {
              expect(s.workout.selectionCriteria.tags).not.toContain("situational");
              expect(s.workout.selectionCriteria.tags).not.toContain("social");
            }
          }
        }
      }
    }
  });

  test("the day after a hard session: never a quality nor the long run", () => {
    const week = [session(1, "threshold", 60)];
    const out = suggest(2, week, "build");
    expect(out[0].reason).toBe("afterHard");
    expect(typeOf(out[0].workout.id)).toBe("recovery");
    expect(out.map((s) => s.reason)).not.toContain("noQuality");
  });

  test("the day before a long run stays easy", () => {
    const out = suggest(5, [session(6, "long_run", 100)], "build");
    expect(out[0].reason).toBe("beforeHard");
    expect(typeOf(out[0].workout.id)).toBe("endurance");
    expect(out.map((s) => s.reason)).not.toContain("noLong");
  });

  test("the long run on the plan's long run day, the weekend without a plan", () => {
    const week = [session(1, "threshold"), session(3, "endurance")];
    expect(suggest(6, week)[0].reason).toBe("noLong");
    expect(suggest(4, week).map((s) => s.reason)).not.toContain("noLong");
    expect(suggestWith(5, week, { longRunDay: 5 })[0].reason).toBe("noLong");
    expect(suggestWith(6, week, { longRunDay: 5 }).map((s) => s.reason)).not.toContain("noLong");
  });

  test("the target duration is the one of the same sessions already placed", () => {
    const week = [session(1, "threshold"), session(3, "endurance")];
    const short = suggestWith(6, week, { reference: [session(6, "long_run", 60)] })[0];
    const long = suggestWith(6, week, { reference: [session(6, "long_run", 150)] })[0];
    expect(placedDurationFor(short.workout)).toBeLessThan(placedDurationFor(long.workout));
    expect(Math.abs(placedDurationFor(long.workout) - 150)).toBeLessThanOrEqual(20);
  });

  test("a full week: strength, then a footing as long as the other easy days", () => {
    const week = [
      session(0, "endurance", 40),
      session(1, "vo2max", 60),
      session(3, "endurance", 40),
      session(6, "long_run", 100),
    ];
    const out = suggest(4, week, "build");
    expect(out[0].reason).toBe("secondQuality");
    const full = [...week, session(2, "strength", 25)];
    const easy = suggestWith(4, full, { phase: "base" });
    expect(easy.map((s) => s.reason)).toEqual(["likeEasy"]);
    expect(Math.abs(placedDurationFor(easy[0].workout) - 40)).toBeLessThanOrEqual(5);
  });

  test("race pace is the target race's, or the generator's fallback", () => {
    const { DISTANCE_TAGS, DISTANCE_PROFILE } = constants;
    for (const raceDistance of ["5K", "10K", "semi", "marathon", "trail"] as const) {
      for (const phase of ["build", "peak", "taper"] as const) {
        for (let weekNumber = 0; weekNumber < 4; weekNumber++) {
          for (const reference of [[], [session(1, "threshold", 30)], [session(1, "threshold", 90)]]) {
            const quality = suggestWith(2, [], { phase, raceDistance, weekNumber, reference }).find(
              (s) => s.reason === "noQuality",
            );
            const w = quality && byId.get(quality.workout.id);
            if (!w || w.sessionType !== "race_specific") continue;
            const tagged = w.selectionCriteria.tags.some((t) => DISTANCE_TAGS[raceDistance].includes(t));
            const fallback = RACE_SPECIFIC_FALLBACK[DISTANCE_PROFILE[raceDistance]].includes(w.category);
            expect({ raceDistance, id: w.id, ok: tagged || fallback }).toEqual({ raceDistance, id: w.id, ok: true });
          }
        }
      }
    }
  });

  test("no race pace without a target race", () => {
    for (let weekNumber = 0; weekNumber < 4; weekNumber++) {
      for (const phase of ["build", "peak", "taper"] as const) {
        for (const s of suggestWith(2, [], { phase, weekNumber })) {
          expect(typeOf(s.workout.id)).not.toBe("race_specific");
        }
      }
    }
  });

  test("three days a week hold one quality session, whatever the phase", () => {
    const week = [session(0, "threshold", 50)];
    for (const phase of ["base", "build", "peak", "taper"] as const) {
      expect(suggestWith(3, week, { phase, daysPerWeek: 3 }).map((s) => s.reason)).not.toContain("secondQuality");
    }
  });

  test("the week's own durations come before the previous week's", () => {
    const week = [session(1, "threshold", 50), session(3, "endurance", 30)];
    const reference = [session(0, "endurance", 80), session(2, "endurance", 80), session(4, "endurance", 80)];
    const easy = suggestWith(4, [...week, session(6, "long_run", 90), session(0, "strength", 25)], {
      phase: "base",
      reference,
    }).find((s) => s.reason === "likeEasy");
    expect(easy).toBeDefined();
    expect(Math.abs(placedDurationFor(easy!.workout) - 30)).toBeLessThanOrEqual(5);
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
    expect(out.map((s) => s.reason)).not.toContain("secondQuality");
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

describe("placedDurationFor", () => {
  test("the duration shown is the one placed, for every session of the catalogue", () => {
    for (const w of [...workouts, ...strength]) {
      expect(placedDurationFor(w)).toBe(sessionFromWorkout(0, w).estimatedDurationMin);
    }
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
