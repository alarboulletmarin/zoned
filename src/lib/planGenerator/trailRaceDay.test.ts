import { describe, expect, test } from "bun:test";
import { addDaysToDate } from "@/lib/planDates";
import { raceDayAdvice } from "@/lib/planUtils";
import type { AssistedPlanConfig, PlanSession, TrainingPlan } from "@/types/plan";
import { generatePlan } from "./index";
import { applyPlanVma } from "./sessionBuilder";

const START = "2027-01-04";
const LEVELS = ["beginner", "intermediate", "advanced", "elite"] as const;
const KM = { beginner: 20, intermediate: 35, advanced: 55, elite: 80 };
const LANGS = ["notes", "notesEn", "notesIt", "notesEs", "notesDe"] as const;

const make = (config: Partial<AssistedPlanConfig>, weeks = 14): Promise<TrainingPlan> => generatePlan({
  id: "t", createdAt: `${START}T00:00:00.000Z`, startDate: START, raceDate: addDaysToDate(START, weeks * 7 - 1),
  raceDistance: "trail_short", elevationGain: 1000, runnerLevel: "intermediate", trainingGoal: "time", daysPerWeek: 4, longRunDay: 6,
  planPurpose: "race", currentWeeklyKm: KM[config.runnerLevel ?? "intermediate"], ...config,
});
const raceDay = (plan: TrainingPlan) => plan.weeks.flatMap((w) => w.sessions).find((s) => s.workoutId === "__race_day__")!;
const isHard = (s: PlanSession) => s.isKeySession || s.sessionType === "long_run" || s.workoutId.startsWith("__");

const trails: [string, TrainingPlan][] = [];
for (const raceDistance of ["trail_short", "trail", "ultra"] as const) for (const runnerLevel of LEVELS) for (const daysPerWeek of [3, 4, 5, 6]) for (const weeks of [12, 18]) {
  trails.push([`${raceDistance} ${runnerLevel} ${daysPerWeek} days ${weeks} weeks`, await make({
    raceDistance, runnerLevel, daysPerWeek, elevationGain: { trail_short: 1000, trail: 2000, ultra: 3500 }[raceDistance], includeStrength: true, strengthFrequency: 2,
  }, weeks)]);
}

describe("race day says how to run it", () => {
  for (const raceDistance of ["5K", "10K", "semi", "marathon", "trail_short", "trail", "ultra"] as const) for (const runnerLevel of LEVELS) for (const trainingGoal of ["finish", "time"] as const) {
    test(`${raceDistance}, ${runnerLevel}, ${trainingGoal}: short, in five languages`, async () => {
      const race = raceDay(await make({ raceDistance, runnerLevel, trainingGoal, elevationGain: raceDistance.includes("trail") ? 1000 : undefined }));
      const [fr, ...others] = LANGS.map((key) => raceDayAdvice(race[key]!));
      expect(fr.length).toBeGreaterThan(0);
      expect(fr.length).toBeLessThanOrEqual(3);
      for (const lines of others) expect(lines.length).toBe(fr.length);
      expect(new Set(LANGS.map((key) => race[key])).size).toBe(5);
      const text = fr.join(" ");
      expect(/manger|mange/.test(text)).toBe(raceDistance !== "5K" && raceDistance !== "10K");
      expect(text.includes("Marche une minute")).toBe((raceDistance === "marathon" || raceDistance === "semi") && runnerLevel === "beginner");
      expect(text.includes("montées raides")).toBe(["trail_short", "trail", "ultra"].includes(raceDistance));
      // No pace is known, none is made up
      expect(text).not.toContain("Allure course");
    });
  }

  test("the pace is the one of the sessions, and follows a new VMA", async () => {
    const plan = await make({ raceDistance: "10K", elevationGain: undefined, vma: 14 });
    const pace = raceDayAdvice(raceDay(plan).notes!)[0];
    expect(pace).toMatch(/^Allure course : \d:\d\d - \d:\d\d\/km$/);
    const faster = raceDayAdvice(raceDay(applyPlanVma(plan, 17)).notes!);
    expect(faster[0]).toMatch(/^Allure course : \d:\d\d - \d:\d\d\/km$/);
    expect(faster[0]).not.toBe(pace);
    expect(faster.slice(1)).toEqual(raceDayAdvice(raceDay(plan).notes!).slice(1));
  });

  test("a first marathon to finish and a trail get no pace, even with a VMA", async () => {
    for (const config of [{ raceDistance: "marathon", runnerLevel: "beginner", trainingGoal: "finish", elevationGain: undefined }, { raceDistance: "trail" }] as const) {
      expect(raceDay(await make({ ...config, vma: 13 })).notes).not.toContain("Allure course");
    }
  });
});

test("a long run from an hour and a half says how much to eat and when, for a race where one eats", async () => {
  for (const [name, plan] of [...trails, ["marathon", await make({ raceDistance: "marathon", elevationGain: undefined }, 18)] as const]) {
    for (const s of plan.weeks.flatMap((w) => w.sessions).filter((x) => x.sessionType === "long_run")) {
      expect([name, s.estimatedDurationMin, /toutes les (30 à 40|25 à 30) min/.test(s.notes!)]).toEqual([name, s.estimatedDurationMin, s.estimatedDurationMin >= 90]);
    }
  }
});

describe("a trail plan teaches to go down", () => {
  for (const [name, plan] of trails) test(name, () => {
    const race = plan.weeks.findIndex((w) => w.sessions.some((s) => s.workoutId === "__race_day__"));
    const days = plan.weeks.flatMap((w, i) => w.sessions.map((s) => ({ w, i, s, day: i * 7 + s.dayOfWeek })));
    const down = days.filter(({ s }) => s.workoutId === "TRL-021");
    const isBeginner = plan.config.runnerLevel === "beginner";
    // Six short runs a week leave a beginner none that is long enough
    if (!isBeginner || plan.config.daysPerWeek < 6) expect(down.length).toBeGreaterThanOrEqual(2);
    expect(down.length).toBeLessThanOrEqual(isBeginner ? 2 : 4);
    const base = plan.weeks.filter((w) => w.phase === "base").length;
    for (const { w, i, s, day } of down) {
      expect(isBeginner ? [4] : [6, 8]).toContain(s.scaledRepetitions!);
      expect(down.every((other) => other.day < day || other.s.scaledRepetitions! >= s.scaledRepetitions!)).toBe(true);
      expect(i).toBeGreaterThanOrEqual(Math.floor(base / 2));
      expect(race * 7 + 6 - day).toBeGreaterThanOrEqual(21);
      expect(w.isRecoveryWeek).toBe(false);
      expect(days.filter((x) => x.day === day).length).toBe(1);
      expect(days.some((x) => x.day === day + 1 && isHard(x.s))).toBe(false);
      expect(s.isKeySession).toBe(false);
    }
  });
});

test("the week of the biggest hill session has no other hills outside the long run", () => {
  for (const [name, plan] of trails) {
    const minutes = (s: PlanSession) => (s.isKeySession && s.sessionType !== "long_run" && !s.workoutId.startsWith("__") ? s.estimatedDurationMin : 0);
    const biggest = Math.max(...plan.weeks.flatMap((w) => w.sessions.map(minutes)));
    const peaks = plan.weeks.filter((x) => x.sessions.some((s) => minutes(s) === biggest));
    const has = (w: (typeof peaks)[number], id: string) => w.sessions.some((s) => s.workoutId === id);
    // Reached several weeks in a row, the last one is the biggest: no descents there either
    expect([name, peaks.some((w) => has(w, "END-004")), has(peaks.at(-1)!, "TRL-021")]).toEqual([name, false, false]);
  }
});

describe("the climb of the long runs grows towards the one of the race", () => {
  const climbOf = (s: PlanSession) => Number(/~(\d+) m D\+/.exec(s.notes ?? "")?.[1] ?? 0);
  const longRuns = (plan: TrainingPlan) => plan.weeks.flatMap((w) => w.sessions.filter((s) => s.sessionType === "long_run").map((s) => ({ w, s })));

  for (const runnerLevel of LEVELS) for (const elevationGain of [600, 1000]) test(`${runnerLevel}, ${elevationGain} m over a short trail: 75 to 85 % of it, two or three weeks before`, async () => {
    const runs = longRuns(await make({ runnerLevel, elevationGain }));
    const top = runs.reduce((a, b) => (climbOf(b.s) >= climbOf(a.s) ? b : a));
    expect(climbOf(top.s) / elevationGain).toBeGreaterThanOrEqual(0.75);
    // Rounded to 50 m, and never under what the slope of the race already gives an elite
    expect(climbOf(top.s) / elevationGain).toBeLessThanOrEqual(runnerLevel === "elite" ? 0.92 : 0.85);
    expect([2, 3]).toContain(14 - top.w.weekNumber);
  });

  test("never steeper than the level allows, the first one at the slope of the race, no climb out of nowhere", () => {
    const most = { beginner: 60, intermediate: 80, advanced: 100, elite: 100 };
    for (const [name, plan] of trails) {
      const { runnerLevel, elevationGain, raceDistance } = plan.config;
      const raceRate = elevationGain! / { trail_short: 30, trail: 60, ultra: 100 }[raceDistance as "trail"];
      const runs = longRuns(plan).filter(({ w }) => w.phase !== "recovery");
      // Climbs are rounded to 50 m
      for (const { s } of runs) expect(climbOf(s) - 25).toBeLessThanOrEqual(Math.max(raceRate, most[runnerLevel]) * s.targetDistanceKm! + 1);
      expect(Math.abs(climbOf(runs[0].s) - raceRate * runs[0].s.targetDistanceKm!)).toBeLessThanOrEqual(26);
      for (const { s } of runs) expect(climbOf(s)).toBeLessThanOrEqual(elevationGain!);
      expect(name).toBeTruthy();
    }
  });

  test("a race without climb, or one whose climb is not said, is left as it was", async () => {
    for (const elevationGain of [0, undefined]) for (const { s } of longRuns(await make({ elevationGain }))) expect(climbOf(s)).toBe(0);
  });
});

test("kilometres of a climb are counted at the pace of a climb, and one long run for a time rehearses the race effort", async () => {
  const plan = await make({ runnerLevel: "advanced", daysPerWeek: 5, vma: 16, trainingGoal: "compete", elevationGain: 1500 }, 16);
  const days = plan.weeks.flatMap((w) => w.sessions);
  const easy = days.find((s) => s.workoutId === "END-035")!;
  for (const s of days.filter((x) => /^TRL-0(03|04|19)$/.test(x.workoutId))) expect(s.estimatedDurationMin / s.targetDistanceKm!, s.workoutId).toBeGreaterThan(easy.estimatedDurationMin / easy.targetDistanceKm! * 0.97);
  const rehearsals = plan.weeks.filter((w) => w.sessions.some((s) => s.notesEn?.includes("at the effort of your race")));
  expect(rehearsals.map((w) => w.sessions.find((s) => s.notesEn?.includes("at the effort of your race"))!.notesEn!.match(/take (\d+) min/)![1])).toEqual(["10", "15"]);
  const race = plan.weeks.findIndex((w) => w.sessions.some((s) => s.workoutId === "__race_day__"));
  expect(race - plan.weeks.indexOf(rehearsals[1])).toBeGreaterThanOrEqual(3);
  const toFinish = await make({ runnerLevel: "advanced", daysPerWeek: 5, trainingGoal: "finish", elevationGain: 1500 }, 16);
  expect(toFinish.weeks.flatMap((w) => w.sessions).some((s) => s.notesEn?.includes("at the effort of your race"))).toBe(false);
});
