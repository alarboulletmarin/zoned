import { describe, expect, test } from "bun:test";
import { loadAllWorkouts } from "@/data/workouts";
import { addDaysToDate } from "@/lib/planDates";
import { planSessionWorkout, withRepetitions } from "@/lib/planSessionWorkout";
import { getStructuredWorkoutDurationSeconds, getWorkoutPhaseSteps } from "@/lib/workoutStructure";
import type { Difficulty } from "@/types";
import type { AssistedPlanConfig, PlanPurpose, PlanSession, PlanWeek, RaceDistance, TrainingPlan } from "@/types/plan";
import { auditPlan } from "./audit";
import { EASY_RUN } from "./constants";
import { generatePlan as generate } from "./index";
import { LONG_RUN, LONG_RUN_WALK, fitWrittenWeek, stepOf, writtenProgram } from "./progressions";
import { applyPlanVma } from "./sessionBuilder";

const START = "2027-01-04";
const byId = new Map((await loadAllWorkouts()).map((w) => [w.id, w]));

/** The plan as it is written, each session back to the step it stands for: variety.test.ts looks at the forms they take */
async function generatePlan(config: AssistedPlanConfig): Promise<TrainingPlan> {
  const [plan, sample] = [await generate(config), new Map<string, PlanSession>()];
  const all = plan.weeks.flatMap((w) => w.sessions);
  for (const s of all) if (!s.standsFor && !sample.has(stepOf(s))) sample.set(stepOf(s), s);
  for (const w of plan.weeks) w.sessions = w.sessions.map((s) => {
    if (!s.standsFor) return s;
    // Beside the longest runs of a marathon the step may never be run as it is written
    const [id, count] = s.standsFor.split(" x");
    const { workoutId, sessionType, scaledRepetitions, paceNotes, notes, notesEn, notesIt, notesEs, notesDe } = sample.get(s.standsFor) ?? { ...s, workoutId: id, scaledRepetitions: Number(count) || undefined };
    // A threshold cut short on purpose gets the length of its step back too: variety.test.ts checks its own
    const full = id.startsWith("THR-") ? Math.round(getStructuredWorkoutDurationSeconds(withRepetitions(byId.get(id)!, Number(count))) / 60) : 0;
    return { ...s, estimatedDurationMin: Math.max(s.estimatedDurationMin, full), workoutId, sessionType, scaledRepetitions, paceNotes, notes, notesEn, notesIt, notesEs, notesDe, standsFor: undefined };
  });
  return plan;
}

function configFor(raceDistance: RaceDistance, weeks: number, over: Partial<AssistedPlanConfig> = {}): AssistedPlanConfig {
  return {
    id: "written", createdAt: `${START}T00:00:00.000Z`, startDate: START, raceDate: addDaysToDate(START, weeks * 7 - 1),
    raceDistance, runnerLevel: "beginner", daysPerWeek: 3, longRunDay: 6, trainingGoal: "finish", raceRecovery: false, ...over,
  };
}

const isRun = (s: PlanSession) => s.sessionType !== "strength" && !s.workoutId.startsWith("__");
const runs = (w: PlanWeek) => w.sessions.filter(isRun);
const raceDay = (w: PlanWeek) => w.sessions.find((s) => s.workoutId === "__race_day__")?.dayOfWeek;
const km = (w: PlanWeek) => runs(w).reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0);
const longest = (p: TrainingPlan) => Math.max(...p.weeks.flatMap((w) => runs(w).map((s) => s.targetDistanceKm ?? 0)));

interface Shape { distance: RaceDistance; weeks: number; days: number; goal: "finish" | "time" | "compete"; km?: number; longRunDay: number; planPurpose: PlanPurpose }
/** Every shape of plan the form lets a road beginner ask for */
const SHAPES: Shape[] = [];
for (const [distance, lengths, planPurpose] of [
  ["5K", [4, 5, 6, 8, 12, 16, 30], "race"], ["10K", [4, 6, 8, 10, 14, 20, 52], "race"],
  ["semi", [4, 6, 10, 12, 16, 24], "race"], ["marathon", [4, 8, 12, 16, 18, 24, 30, 52], "race"],
  ["5K", [4, 8, 12, 16], "beginner_start"], ["10K", [6, 12, 24], "base_building"],
] as const) {
  for (const weeks of lengths) for (const days of [3, 4, 5, 6, 7]) for (const goal of ["finish", "time", "compete"] as const) {
    SHAPES.push({ distance, weeks, days, goal, planPurpose, km: [undefined, 12, 25, 40][(weeks + days) % 4], longRunDay: (weeks * days) % 2 ? 5 : 6 });
  }
}
/** What a beginner may aim at, in minutes per km. "Compete" is left without a time, as the form allows. */
const TARGET: Partial<Record<RaceDistance, number>> = { "5K": 6, "10K": 6, semi: 6.4, marathon: 6.75 };
const build = (shapes: Shape[], runnerLevel: Difficulty, target: typeof TARGET) => Promise.all(shapes.map(async (s) => {
  const config = configFor(s.distance, s.weeks, {
    runnerLevel, daysPerWeek: s.days, trainingGoal: s.goal, targetPaceMinKm: s.goal === "time" ? target[s.distance] : undefined, currentWeeklyKm: s.km, longRunDay: s.longRunDay, planPurpose: s.planPurpose, totalWeeksOverride: s.weeks,
  });
  const program = writtenProgram(config);
  return {
    ...s,
    label: `${runnerLevel} ${s.planPurpose} ${s.distance} ${s.weeks} weeks, ${s.days} days, ${s.goal}, ${s.km ?? "no"} km`,
    program,
    steps: program.main,
    plan: await generatePlan(config),
  };
}));
type Built = Awaited<ReturnType<typeof build>>[number];
const plans = await build(SHAPES, "beginner", TARGET);

/** Every shape of race plan the form lets the levels above ask for, and what they aim at */
const LEVELS = {
  intermediate: { km: [undefined, 20, 35, 55], target: { "5K": 5, "10K": 5, semi: 5, marathon: 5.5 }, growth: [1.5, 1.85], longest: { "5K": 80, "10K": 95, semi: 120, marathon: 175 } },
  advanced: { km: [undefined, 40, 55, 75], target: { "5K": 4.2, "10K": 4.2, semi: 4.3, marathon: 4.5 }, growth: [1.3, 1.6], longest: { "5K": 90, "10K": 100, semi: 125, marathon: 170 } },
  elite: { km: [undefined, 70, 90, 120], target: { "5K": 3.3, "10K": 3.4, semi: 3.6, marathon: 3.8 }, growth: [1.3, 1.45], longest: { "5K": 90, "10K": 100, semi: 120, marathon: 155 } },
};
type PastBeginner = keyof typeof LEVELS;
type Road = keyof typeof LEVELS.elite.target;
const racesOf = (level: PastBeginner) => build(
  (["5K", "10K", "semi", "marathon"] as const).flatMap((distance) => [4, 6, 8, 10, 12, 16, 18, 24, 40].flatMap((weeks) =>
    [3, 4, 5, 6, 7].flatMap((days) => (["finish", "time", "compete"] as const).map((goal): Shape =>
      ({ distance, weeks, days, goal, planPurpose: "race", km: LEVELS[level].km[(weeks / 2 + days) % 4], longRunDay: (weeks / 2 + days) % 3 ? 6 : 5 }))))),
  level, LEVELS[level].target,
);
const RACES = { intermediate: await racesOf("intermediate"), advanced: await racesOf("advanced"), elite: await racesOf("elite") };
const allPlans = [...plans, ...Object.values(RACES).flat()];
const isFull = (w: PlanWeek) => !w.isRecoveryWeek && w.phase !== "taper" && raceDay(w) === undefined;
const longRun = (w: PlanWeek) => runs(w).find((s) => s.sessionType === "long_run");
const isHard = (s: PlanSession) => s.isKeySession || /^LR-02[345]$/.test(s.workoutId);

/** The first run after a beginner's long run of more than two and a half hours lasts 50 minutes at most, on purpose */
const isShortAfterLong = (plan: TrainingPlan, w: PlanWeek) =>
  plan.config.runnerLevel === "beginner" && (longRun(plan.weeks[w.weekNumber - 2])?.estimatedDurationMin ?? 0) > 150
  && runs(w).find((s) => s.workoutId === EASY_RUN)?.estimatedDurationMin === 50;

/** Fails on the first plan that breaks the rule, and says which */
const everyPlan = (rule: (p: Built) => unknown[], list = plans) => {
  expect(list.flatMap((p) => rule(p).map((x) => `${p.label}: ${JSON.stringify(x)}`)).slice(0, 5)).toEqual([]);
};

describe("a road beginner's plan is written, not drawn", () => {
  test("one easy run, one long run, and the steps of the distance", () => {
    everyPlan(({ plan, steps, weeks }) => plan.weeks.flatMap((w) => runs(w).map(stepOf)
      .filter((id) => ![EASY_RUN, LONG_RUN, LONG_RUN_WALK, ...steps].includes(id))
      .filter((id) => w.weekNumber < weeks || !/^RP-0(17|18|24|27) x2$/.test(id))));
  });

  test("one harder session a week at most, none to start with or in a recovery week, and only race pace in race week", () => {
    everyPlan(({ plan, goal }) => plan.weeks.filter((w) => {
      const hard = runs(w).filter((s) => s.isKeySession);
      const none = w.weekNumber <= (goal === "time" ? 1 : 2) || w.isRecoveryWeek || (raceDay(w) !== undefined && !hard[0]?.workoutId.startsWith("RP-"));
      return hard.length > (none ? 0 : 1);
    }).map((w) => w.weekNumber));
  });

  test("the steps climb one at a time up to the taper, then go back down", () => {
    everyPlan(({ plan, steps }) => {
      let last = -1;
      return plan.weeks.flatMap((w) => {
        const step = runs(w).find((s) => s.isKeySession);
        if (!step || raceDay(w) !== undefined) return [];
        const at = steps.indexOf(stepOf(step));
        const isFirst = last < 0 && at === (steps[1].startsWith("RP-") ? 1 : 0); // too short for the pick-ups
        const ok = w.phase === "taper" ? at <= last : isFirst || (at >= last && at <= last + 1);
        last = at;
        return ok ? [] : [{ week: w.weekNumber, at }];
      });
    });
  });

  test("a plan of the recommended length reaches the last step, a shorter one stops before", async () => {
    const reached = async (distance: RaceDistance, weeks: number, trainingGoal: "finish" | "time") => {
      const goal = { trainingGoal, targetPaceMinKm: TARGET[distance] };
      const steps = writtenProgram({ raceDistance: distance, runnerLevel: "beginner", ...goal }).main;
      const plan = await generatePlan(configFor(distance, weeks, goal));
      return [Math.max(-1, ...plan.weeks.flatMap(runs).map((s) => steps.indexOf(stepOf(s)))) + 1, steps.length];
    };
    for (const [distance, weeks] of [["5K", 10], ["10K", 10], ["semi", 12], ["marathon", 16]] as const) {
      for (const goal of ["finish", "time"] as const) {
        const [at, of] = await reached(distance, weeks, goal);
        expect(`${distance} ${goal} ${at}`).toBe(`${distance} ${goal} ${of}`);
      }
    }
    expect((await reached("semi", 6, "finish"))[0]).toBeLessThan(3);
    expect((await reached("marathon", 4, "finish"))[0]).toBe(0);
  });

  test("no run the day after the long run up to six days a week, and the harder session never touches it", () => {
    everyPlan(({ plan, days }) => {
      const all = plan.weeks.flatMap((w) => runs(w).map((s) => ({ s, raceWeek: raceDay(w) !== undefined, day: w.weekNumber * 7 + s.dayOfWeek })));
      return all.filter(({ s, day }) => s.sessionType === "long_run" && all.some((o) =>
        (days < 7 && !(days >= 6 && o.raceWeek) && o.day === day + 1) || (o.s.isKeySession && Math.abs(o.day - day) === 1))).map(({ day }) => day);
    });
  });

  test("a step is run as written, and every announced length is the sum of its parts", () => {
    everyPlan(({ plan }) => plan.weeks.flatMap(runs).filter((s) => {
      const template = withRepetitions(byId.get(s.workoutId)!, s.scaledRepetitions);
      const shown = planSessionWorkout(byId.get(s.workoutId)!, s);
      const minutes = getStructuredWorkoutDurationSeconds(shown) / 60;
      const same = JSON.stringify(getWorkoutPhaseSteps(shown, "main")) === JSON.stringify(getWorkoutPhaseSteps(template, "main"));
      return Math.abs(minutes - s.estimatedDurationMin) > 1 || (s.isKeySession && !same);
    }));
  });

  test("pick-ups go by feel, race pace blocks quote the time asked for, by feel without one, easy days the easy pace", () => {
    const byFeel = (s: PlanSession) => s.paceNotes === undefined && !/\d:\d\d/.test(s.notes ?? "") && !!s.notes && !!s.notesIt && !!s.notesEs && !!s.notesDe;
    everyPlan(({ plan, goal }) => plan.weeks.flatMap((w) => (raceDay(w) === undefined ? runs(w) : [])).filter((s) => {
      if (s.workoutId.startsWith("FAR-") || (isHard(s) && goal !== "time")) return !byFeel(s);
      return !(s.workoutId.startsWith("THR-") ? /^Threshold pace/ : s.workoutId.startsWith("VMA-") ? /^VO2max pace/ : isHard(s) ? /^(Race|Marathon) pace/ : /^(Endurance|Easy) pace/).test(s.notesEn?.split("\n")[0] ?? "");
    }).map((s) => [s.workoutId, s.notesEn]), allPlans);
  });

  test("a VMA alone is enough to quote paces", async () => {
    const plan = await generatePlan(configFor("10K", 10, { runnerLevel: "intermediate", trainingGoal: "time", daysPerWeek: 5, vma: 14 }));
    expect(plan.weeks.flatMap(runs).filter((s) => s.isKeySession && !s.workoutId.startsWith("FAR-") && !s.paceNotes?.length).map(stepOf)).toEqual([]);
  });

  test("a new VMA leaves the pick-ups by feel and gives every other hard session its pace", () => {
    const pickUps = (p: TrainingPlan) => p.weeks.flatMap((w) => w.sessions).filter((s) => s.isKeySession && !s.workoutId.startsWith("__"));
    everyPlan(({ plan }) => {
      const updated = pickUps(applyPlanVma(plan, 14, START));
      return pickUps(plan).filter((s, i) => s.workoutId.startsWith("FAR-") ? JSON.stringify(s) !== JSON.stringify(updated[i]) : !updated[i].paceNotes?.length);
    }, allPlans);
  });

  test("a long run past an hour and a half takes walk breaks, a shorter one does not", () => {
    // The last one before a marathon rehearses them, however short it is
    everyPlan(({ plan, distance }) => plan.weeks.filter((w) => !w.intermediateRace && !(distance === "marathon" && w === plan.weeks.at(-2))).flatMap(runs)
      .filter((s) => s.sessionType === "long_run" && s.workoutId !== (s.estimatedDurationMin > 90 ? LONG_RUN_WALK : LONG_RUN))
      .map((s) => [s.workoutId, s.estimatedDurationMin]));
    for (const distance of ["semi", "marathon"] as const) {
      expect(plans.filter((p) => p.distance === distance && p.weeks >= 12).every((p) => p.plan.weeks.flatMap(runs).some((s) => s.workoutId === LONG_RUN_WALK))).toBe(true);
    }
  });

  test("easy and long runs last a multiple of five minutes, from twenty, and the long run is the longest", () => {
    everyPlan(({ plan, days }) => plan.weeks.filter((w) => {
      const long = runs(w).find((s) => s.sessionType === "long_run");
      return runs(w).some((s) => !s.isKeySession && (s.estimatedDurationMin % 5 !== 0 || s.estimatedDurationMin < (days >= 5 && raceDay(w) !== undefined ? 15 : 20)
        || (long && s.estimatedDurationMin > long.estimatedDurationMin)));
    }).map((w) => w.weekNumber));
    // Next to a harder session, well short of the long run
    everyPlan(({ plan }) => {
      const easy = (w: PlanWeek) => runs(w).find((s) => s.workoutId === EASY_RUN)?.estimatedDurationMin ?? 0;
      return plan.weeks.slice(1).filter((w) => {
        const long = runs(w).find((s) => s.sessionType === "long_run")?.estimatedDurationMin;
        return long && runs(w).some((s) => s.isKeySession) && easy(w) > Math.max(easy(plan.weeks[0]), long * 0.6 + 2.5);
      }).map((w) => [w.weekNumber, easy(w)]);
    });
  });

  test("the week never climbs by more than 15 % over the biggest one so far, or by three kilometres", () => {
    everyPlan(({ plan }) => {
      let peak = km(plan.weeks[0]);
      return plan.weeks.slice(1).flatMap((w) => {
        const now = km(w);
        const ok = now <= Math.max(peak * 1.15 + 1, peak + 3); // runs are rounded to half a kilometre
        peak = Math.max(peak, now);
        return ok ? [] : [{ week: w.weekNumber, now, peak }];
      });
    });
  });

  test("full weeks: the easy runs never shrink below the first week's, nor the long run, save one between two of close to three hours", () => {
    everyPlan(({ plan }) => {
      const full = plan.weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper" && raceDay(w) === undefined);
      const easy = (w: PlanWeek) => runs(w).find((s) => s.workoutId === EASY_RUN)!.estimatedDurationMin;
      const long = (w: PlanWeek) => runs(w).find((s) => s.sessionType === "long_run")!.estimatedDurationMin;
      return full.slice(1).filter((w, i) => (easy(w) < easy(full[0]) && !isShortAfterLong(plan, w))
        // Two weeks before a half marathon, the longest run is not done again
        || (long(w) < long(full[i]) && !(plan.config.raceDistance === "semi" && w.weekNumber === plan.weeks.length - 2) && (long(full[i]) < 165 || !full[i + 2] || long(full[i + 2]) < long(full[i]))))
        .map((w) => [w.weekNumber, easy(w), long(w)]);
    });
    // Not three weekends in a row, as the judges of the previous version pointed out
    everyPlan(({ plan }) => plan.weeks.slice(2).filter((_, i) => plan.weeks.slice(i, i + 3)
      .every((w) => runs(w).some((s) => s.sessionType === "long_run" && s.estimatedDurationMin >= 165))).map((w) => w.weekNumber));
  });

  test("a race for a time peaks two weeks out, save the 5K, and its first long run is not half of the week", () => {
    everyPlan(({ plan, distance, goal, weeks, planPurpose }) => {
      if (goal !== "time" || planPurpose !== "race" || weeks < 6) return [];
      const lastButOne = plan.weeks.at(-2)!;
      const peak = Math.max(...plan.weeks.map(km));
      const first = plan.weeks[0];
      return [
        ...(distance !== "5K" && km(lastButOne) > peak * 0.85 ? [["taper", km(lastButOne), peak]] : []),
        ...(longest({ ...plan, weeks: [first] }) > km(first) * 0.45 ? [["first long run", km(first)]] : []),
      ];
    });
  });

  test("five easy runs rounded up do not take the week past its volume", () => {
    const run = (workoutId: string, targetDistanceKm: number): PlanSession =>
      ({ dayOfWeek: 0, workoutId, sessionType: "endurance", isKeySession: false, estimatedDurationMin: 0, targetDistanceKm });
    const sessions: PlanSession[] = [{ ...run(LONG_RUN, 10), sessionType: "long_run" }, ...[1, 2, 3, 4, 5].map(() => run(EASY_RUN, 0))];
    fitWrittenWeek(sessions, 42.5, 6.6, true);
    expect(sessions.reduce((sum, s) => sum + s.targetDistanceKm!, 0)).toBeLessThanOrEqual(42.5 * 1.05);
  });

  test("whoever runs 25 km in three runs does not open with a 6 km long run", async () => {
    const first = async (daysPerWeek: number, currentWeeklyKm: number) =>
      longest({ weeks: [(await generatePlan(configFor("semi", 8, { daysPerWeek, currentWeeklyKm }))).weeks[0]] } as TrainingPlan);
    expect(await first(3, 25)).toBeGreaterThanOrEqual(9);
    expect(await first(3, 60)).toBeLessThanOrEqual(15);
  });

  test("race week: short easy runs, rest on the last day, and race pace at least four days before for whoever has run at it", () => {
    everyPlan(({ plan, planPurpose, days }) => {
      const week = plan.weeks.at(-1)!;
      if (planPurpose !== "race") return [];
      const race = raceDay(week)!;
      const known = new Set(plan.weeks.slice(0, -1).flatMap(runs).map((s) => s.workoutId));
      return runs(week).filter((s) => s.estimatedDurationMin > 50 || (s.isKeySession
        ? !known.has(s.workoutId) || s.scaledRepetitions !== 2 || s.dayOfWeek > race - 4
        : s.workoutId !== EASY_RUN || s.dayOfWeek > race - (days >= 5 ? 1 : 2)));
    });
  });
});

for (const level of Object.keys(LEVELS) as PastBeginner[]) describe(`the road race plan of an ${level} runner is written too`, () => {
  const races = RACES[level];
  const { target, growth, longest: longestMin } = LEVELS[level];

  test("one easy run, one long run, and the steps of the race", () => {
    everyPlan(({ plan, program, weeks }) => plan.weeks.flatMap((w) => runs(w).map(stepOf)
      .filter((id) => ![EASY_RUN, LONG_RUN, ...program.main, ...program.second ?? [], ...program.between ?? [], ...program.beside ?? [], ...program.long ?? [], ...program.faster ? [program.faster] : []].includes(id))
      .filter((id) => !(w.phase === "taper" && (id === program.taper || (program.long && /^RP-027 x[2-5]$/.test(id)))))
      // The second week in a row of the same half marathon session goes to the threshold
      .filter((id) => !(plan.config.raceDistance === "semi" && id === "THR-002 x3"))
      // Six fast minutes keep the taper of a 5K awake
      .filter((id) => !(plan.config.raceDistance === "5K" && w.phase === "taper" && id === "VMA-006 x6"))
      // Once, in a light week: the test that gives a VMA to whoever has none
      .filter((id) => !(w.isRecoveryWeek && id === "ASS-001" && !plan.config.vma))
      .filter((id) => w.weekNumber < weeks || !/^RP-0\d\d x2$/.test(id))), races);
  });

  test("the taper of a marathon keeps its pace, a block less each week", () => {
    const blocks = (p: Built) => p.plan.weeks.filter((w) => w.phase === "taper").map((w) => runs(w).find(isHard)).map((s) => s && stepOf(s));
    expect(blocks(races.find((p) => p.distance === "marathon" && p.weeks === 18 && p.days === 5 && p.goal === "time")!))
      .toEqual(level === "intermediate" ? ["RP-027 x4", "RP-027 x3", "RP-027 x2"] : ["LR-024 x2", "RP-027 x2", "RP-027 x2"]);
    everyPlan((p) => (p.program.long && p.plan.weeks.flatMap(runs).some((s) => /^LR-02[345]$/.test(s.workoutId)) && blocks(p).some((step, i) => !(step && (i === 0 ? /^(LR-02[345]|RP-027) / : /^RP-027 /).test(step))) ? [blocks(p)] : []), races);
  });

  test("two harder days at most, from five runs a week, never side by side, none in a light week", () => {
    everyPlan(({ plan, days, program }) => {
      const all = plan.weeks.flatMap((w) => runs(w).map((s) => ({ s, day: w.weekNumber * 7 + s.dayOfWeek })));
      const hard = all.filter(({ s }) => isHard(s)).map(({ day }) => day);
      const long = all.filter(({ s }) => s.sessionType === "long_run").map(({ day }) => day);
      return [
        ...plan.weeks.filter((w) => runs(w).filter(isHard).length > (w.isRecoveryWeek ? 0 : (isFull(w) || (plan.config.raceDistance === "5K" && w.phase === "taper")) && program.second && days >= 5 ? 2 : 1)).map((w) => w.weekNumber),
        ...hard.filter((day) => hard.includes(day + 1) || (!long.includes(day) && (long.includes(day - 1) || long.includes(day + 1)))),
      ];
    }, races);
    const twice = (daysPerWeek: number, currentWeeklyKm?: number) =>
      !!writtenProgram({ raceDistance: "10K", runnerLevel: level, trainingGoal: "time", daysPerWeek, currentWeeklyKm }).second;
    expect([twice(4, 60), twice(5, 34), twice(5, 35), twice(6, 41), twice(6, 42), twice(5)]).toEqual([false, false, true, false, true, level !== "intermediate"]); // the level says how far they run
    expect(!!writtenProgram({ raceDistance: "10K", runnerLevel: level, trainingGoal: "time", daysPerWeek: 5, currentLongRunKm: 3 }).second).toBe(false);
  });

  test("each thing that grows climbs one step at a time, the first ones aside when the plan is short", () => {
    everyPlan(({ plan, program, days, longRunDay }) => {
      const alternating = plan.config.raceDistance === "5K" && program.second?.some((step) => step.startsWith("THR-"));
      const secondary = alternating ? [program.second!.filter((s) => s.startsWith("THR-")), program.second!.filter((s) => s.startsWith("VMA-"))] : [program.second ?? []];
      return [program.main, ...secondary, program.between ?? [], program.long ?? []].flatMap((steps, thread) => {
        let last = -1;
        let replaced = 0;
        return plan.weeks.filter(isFull).flatMap((w) => {
          const mainDay = (longRunDay + (program.second && days >= 5 ? 2 : days === 3 ? 4 : 3)) % 7;
          const sessions = runs(w).filter(isHard).filter((s) => thread === 0 ? s.dayOfWeek === mainDay : s.dayOfWeek !== mainDay || thread > secondary.length);
          if (thread === 0 && program.faster && sessions.some((s) => stepOf(s) === program.faster)) { replaced++; return []; }
          const step = sessions.map(stepOf).find((id) => steps.includes(id));
          if (!step) return [];
          const at = steps.indexOf(step);
          const ok = last < 0 ? at <= Math.max(thread === 0 ? program.intro : 0, thread <= secondary.length ? program.ahead ?? 0 : 0) + replaced : at >= last && at <= last + 1 + replaced;
          last = at;
          replaced = 0;
          return ok ? [] : [{ week: w.weekNumber, step }];
        });
      });
    }, races);
  });

  test("a plan of the published length reaches the last step", async () => {
    for (const [raceDistance, weeks] of [["5K", 8], ["10K", 8], ["semi", 10], ["marathon", 16]] as const) for (const daysPerWeek of [4, 5]) {
      const config = configFor(raceDistance, weeks, { runnerLevel: level, trainingGoal: "time", daysPerWeek, currentWeeklyKm: { intermediate: 8, advanced: 13, elite: 16 }[level] * daysPerWeek });
      const { main, long } = writtenProgram(config);
      const met = (await generatePlan(config)).weeks.flatMap(runs).map(stepOf);
      // With an hour at marathon pace in the long run, the week of the longest one is not the first to hold the most threshold
      if (!(long && main.at(-1) === "THR-002 x4" && met.includes(long.at(-1)!))) expect(met).toContain(main.at(-1)!);
      if (long) expect(met).toContain(long.at(-1)!);
    }
  });

  test("the week climbs by a tenth over the biggest one so far, give or take the rounding, or by the first harder session", () => {
    everyPlan(({ plan }) => {
      let peak = km(plan.weeks[0]);
      return plan.weeks.slice(1).flatMap((w) => {
        const now = km(w);
        const ok = now <= Math.max(peak * 1.1 + 2.5, peak + (w.weekNumber === 2 && level !== "intermediate" ? 11.5 : 4.5));
        peak = Math.max(peak, now);
        return ok ? [] : [{ week: w.weekNumber, now, peak }];
      });
    }, races);
  });

  test("the biggest week stays within what the level can add to the first", () => {
    everyPlan(({ plan, distance, goal }) => {
      const [first, ...others] = plan.weeks.map(km);
      const most = first * Math.min(1.95, growth[distance === "marathon" ? 1 : 0] * (goal === "compete" ? 1.12 : 1)) + 11; // below 40 km, a harder session and a long run last what they last
      return others.filter((now) => first >= 30 && now > most).map((now) => ({ first, now }));
    }, races);
  });

  test("only a marathon asks for more than two hours, and marathon pace goes inside a long run that a longer easy one follows", () => {
    everyPlan(({ plan, distance }) => plan.weeks.filter((w) =>
      (longRun(w)?.estimatedDurationMin ?? 0) > longestMin[distance as Road]).map((w) => w.weekNumber), races);
    everyPlan(({ plan, program }) => plan.weeks.filter((w, i) => {
      const run = longRun(w);
      if (!run || !isHard(run) || w.phase === "taper") return false;
      const next = longRun(plan.weeks[i + 1])!;
      return runs(w).filter((s) => s.isKeySession).length > (program.second ? 1 : 0) || next.workoutId !== LONG_RUN || next.estimatedDurationMin <= run.estimatedDurationMin
        || run.estimatedDurationMin < 35 + (run.workoutId === "LR-024" ? 30 : 20) * run.scaledRepetitions! || run.estimatedDurationMin >= 165;
    }).map((w) => [w.weekNumber, longRun(w)!.scaledRepetitions, longRun(w)!.estimatedDurationMin]), races);
  });

  test("a step is run as written, and every announced length is the sum of its parts", () => {
    everyPlan(({ plan }) => plan.weeks.flatMap(runs).filter((s) => {
      const template = withRepetitions(byId.get(s.workoutId)!, s.scaledRepetitions);
      const shown = planSessionWorkout(byId.get(s.workoutId)!, s);
      const hard = (w: typeof shown) => JSON.stringify(getWorkoutPhaseSteps(w, "main").filter((x) => x.kind === "repeat"));
      return Math.abs(getStructuredWorkoutDurationSeconds(shown) / 60 - s.estimatedDurationMin) > 1 || (isHard(s) && hard(shown) !== hard(template));
    }), races);
  });

  test("race pace is the one asked for, and it comes back in race week", () => {
    everyPlan(({ plan, goal, distance }) => {
      const atPace = plan.weeks.flatMap(runs).filter((s) => /^(RP-|LR-02[345])/.test(s.workoutId));
      if (goal !== "time") return [];
      return atPace.map((s) => s.paceNotes!.find((n) => n.race)!).filter((n) => !(n.paceMinKm < target[distance as Road] && n.paceMaxKm > target[distance as Road]));
    }, races);
    everyPlan(({ plan, goal }) => {
      const before = plan.weeks.slice(0, -1).flatMap(runs).some((s) => /^(RP-|LR-02[345])/.test(s.workoutId));
      const last = runs(plan.weeks.at(-1)!).filter((s) => s.isKeySession);
      return last.length === (goal !== "finish" && before ? 1 : 0) && last.every((s) => s.scaledRepetitions === 2) ? [] : [last.map(stepOf)];
    }, races);
  });
});

describe("performing", () => {
  test("above beginner it asks for more than a time does, from the same volume when it is given", async () => {
    for (const runnerLevel of ["intermediate", "advanced", "elite"] as const) for (const [raceDistance, weeks] of [["5K", 10], ["10K", 12], ["semi", 14], ["marathon", 18]] as const) {
      for (const daysPerWeek of [3, 4, 5, 6]) for (const perRun of [undefined, 9, 12]) {
        const of = async (trainingGoal: "time" | "compete") =>
          (await generatePlan(configFor(raceDistance, weeks, { runnerLevel, daysPerWeek, trainingGoal, currentWeeklyKm: perRun && perRun * daysPerWeek }))).weeks;
        const [time, compete] = [await of("time"), await of("compete")];
        const label = `${runnerLevel} ${raceDistance} ${daysPerWeek} days ${perRun}`;
        const all = (list: PlanWeek[]) => list.reduce((sum, w) => sum + km(w), 0);
        const hardMin = (list: PlanWeek[]) => list.flatMap(runs).filter((s) => isHard(s) || s.scaledRepetitions).reduce((sum, s) => sum + s.estimatedDurationMin, 0);
        expect(`${label} ${all(compete) > all(time) || hardMin(compete) > hardMin(time)}`).toBe(`${label} true`);
        // Rounded to five minutes a run, the total may lose a few kilometres to the harder sessions, no more
        expect(all(compete) / all(time)).toBeGreaterThan(0.96);
        // Half a kilometre more on a 5K, whose minutes are run faster than the race
        if (perRun) expect(km(compete[0])).toBeLessThanOrEqual(km(time[0]) + 3.5);
      }
    }
  });
});

describe("from 40 km a week", () => {
  const planOf = async (distance: RaceDistance, weeks: number, over: Partial<AssistedPlanConfig>) => (await generatePlan(configFor(distance, weeks, { trainingGoal: "time", ...over }))).weeks;

  test("the week climbs slowly, and the easy runs shorten before the long run of a marathon does", async () => {
    for (const [runnerLevel, currentWeeklyKm, currentLongRunKm, targetPaceMinKm] of [["advanced", 70, 22, 4.27], ["elite", 90, 26, 3.9]] as const) {
      const weeks = await planOf("marathon", 10, { runnerLevel, daysPerWeek: 6, currentWeeklyKm, currentLongRunKm, targetPaceMinKm });
      expect(Math.max(...weeks.map(km)) / km(weeks[0])).toBeLessThan(1.25);
      expect(Math.max(...weeks.map((w) => longRun(w)?.targetDistanceKm ?? 0))).toBeGreaterThan(30);
    }
  });

  test("once marathon pace is in the long runs, it comes back on a weekday when the long run is easy", async () => {
    const weeks = (await planOf("marathon", 10, { runnerLevel: "advanced", daysPerWeek: 6, currentWeeklyKm: 70, currentLongRunKm: 22, targetPaceMinKm: 4.27 })).slice(0, 7);
    expect(weeks.map((w) => runs(w).filter(isHard).map((s) => s.workoutId).filter((id) => !id.startsWith("THR-"))))
      .toEqual([["VMA-006"], ["LR-023"], ["RP-027"], [], ["RP-027"], ["LR-024"], ["RP-027"]]);
  });

  test("the long run keeps to half of the week, or to what it was", async () => {
    // Coming back from very little is where it would swallow the week
    for (const [runnerLevel, weeks] of [["advanced", 20], ["elite", 26]] as const) {
      let longest = 0;
      for (const w of (await planOf("marathon", weeks, { runnerLevel, daysPerWeek: 4, currentWeeklyKm: 25 })).filter(isFull)) {
        const run = longRun(w)!.targetDistanceKm!;
        if (w.weekNumber > 1) expect(`S${w.weekNumber} ${run <= Math.max(longest, km(w) * 0.54)}`).toBe(`S${w.weekNumber} true`);
        longest = Math.max(longest, run);
      }
    }
  });

  test("a tune-up race never leaves blocks in a long run too short for them", async () => {
    for (const runnerLevel of ["intermediate", "advanced", "elite"] as const) for (let week = 3; week <= 12; week++) for (const raceDistance of ["10K", "semi"] as const) {
      const goal = { id: "g", raceDistance, priority: "B" as const, raceDate: addDaysToDate(START, week * 7 + 6) };
      const weeks = await planOf("marathon", 16, { runnerLevel, daysPerWeek: 5, intermediateGoals: [goal] });
      const short = weeks.flatMap(runs).filter((s) => /^LR-02[345]$/.test(s.workoutId) && s.estimatedDurationMin < 35 + (s.workoutId === "LR-024" ? 30 : 20) * s.scaledRepetitions!);
      expect(short.map((s) => [runnerLevel, week, stepOf(s), s.estimatedDurationMin])).toEqual([]);
    }
  });

  test("a 5K tapers over two weeks, below it over one", async () => {
    const taper = async (runnerLevel: "intermediate" | "advanced" | "elite") => (await planOf("5K", 8, { runnerLevel, daysPerWeek: 5 })).filter((w) => w.phase === "taper").length;
    expect([await taper("intermediate"), await taper("advanced"), await taper("elite")]).toEqual([1, 2, 2]);
  });

  test("who runs less than seven kilometres at a time gets the sessions of an intermediate", () => {
    const programOf = (runnerLevel: "intermediate" | "advanced" | "elite", currentWeeklyKm: number) => writtenProgram({ raceDistance: "10K", trainingGoal: "time", daysPerWeek: 5, runnerLevel, currentWeeklyKm });
    for (const level of ["advanced", "elite"] as const) {
      expect(programOf(level, 34)).toEqual(programOf("intermediate", 34));
      expect(programOf(level, 35)).not.toEqual(programOf("intermediate", 35));
    }
  });
});

describe("without a race", () => {
  const LEVELS = ["beginner", "intermediate", "advanced", "elite"] as const;
  const shapes = LEVELS.flatMap((runnerLevel) => [4, 6, 8, 10, 12, 16].flatMap((weeks) => [3, 4, 5].flatMap((daysPerWeek) => [undefined, 12, 25, 45].map((currentWeeklyKm) =>
    ({ runnerLevel, weeks, daysPerWeek, currentWeeklyKm })))));
  const generate = (planPurpose: PlanPurpose, { weeks, ...config }: (typeof shapes)[number]) =>
    generatePlan(configFor("10K", weeks, { ...config, planPurpose, totalWeeksOverride: weeks, raceDate: undefined, raceDistance: undefined }));
  const loadWeeks = (plan: TrainingPlan) => plan.weeks.filter((w) => !w.isRecoveryWeek);

  test("after an injury, four easy weeks, then pick-ups at most, and a week never grows by more than a tenth or two km", async () => {
    // Four runs at most, as the form asks
    for (const shape of shapes.filter((s) => s.daysPerWeek < 5)) {
      const plan = await generate("return_from_injury", shape);
      const said = JSON.stringify(shape);
      for (const w of plan.weeks) {
        const others = runs(w).map((s) => s.workoutId).filter((id) => ![EASY_RUN, LONG_RUN, LONG_RUN_WALK].includes(id));
        expect(others.every((id) => ["FAR-017", "FAR-018"].includes(id)) && others.length <= (w.weekNumber > 4 ? 1 : 0), `${said} S${w.weekNumber} ${others}`).toBe(true);
      }
      for (const w of plan.weeks) {
        const long = runs(w).find((s) => s.sessionType === "long_run")!.estimatedDurationMin;
        expect(runs(w).filter((s) => s.workoutId === EASY_RUN && s.estimatedDurationMin > long), `${said} S${w.weekNumber}`).toEqual([]);
        for (const s of runs(w).filter((s) => s.isKeySession)) expect(runs(w).some((o) => (o.dayOfWeek + 1) % 7 === s.dayOfWeek), `${said} S${w.weekNumber}`).toBe(false);
      }
      // The long run comes back with the rest, not ahead of it
      for (const w of loadWeeks(plan)) expect(Math.max(...runs(w).map((s) => s.targetDistanceKm ?? 0)) / km(w), `${said} S${w.weekNumber}`).toBeLessThan(shape.daysPerWeek > 3 ? 0.48 : 0.55);
      const load = loadWeeks(plan).map(km);
      // Easy runs stuck at twenty minutes held the whole week back
      if (shape.weeks >= 12 && (shape.currentWeeklyKm ?? 0) / shape.daysPerWeek < (shape.runnerLevel === "beginner" ? 5 : 7)) expect(load.at(-1)! / load[0], `${said} ${load}`).toBeGreaterThan(1.2);
      if (shape.runnerLevel === "elite" && shape.weeks === 16 && shape.currentWeeklyKm === 25) expect(load[5] / load[0], `${said} ${load}`).toBeGreaterThan(1.3);
      load.forEach((x, i) => {
        const most = Math.max(...load.slice(0, i));
        if (i) expect(x - most, `${said} ${load.map(Math.round)}`).toBeLessThanOrEqual(Math.max(2, most * 0.1) + 1); // runs go by five minutes
      });
    }
  });

  test("a base is minutes at speed and threshold blocks, never a race pace, and ends above where it began", async () => {
    for (const shape of shapes.filter((s) => s.weeks >= 8 && s.runnerLevel !== "beginner")) {
      const plan = await generate("base_building", shape);
      const said = JSON.stringify(shape);
      expect(plan.weeks.flatMap(runs).filter((s) => /^RP-|^LR-02[345]/.test(s.workoutId)), said).toEqual([]);
      expect(plan.weeks.some((w) => runs(w).some((s) => s.workoutId === "THR-002")), said).toBe(true);
      expect(plan.weeks.filter((w) => new Set(runs(w).filter((s) => s.isKeySession).map((s) => s.workoutId)).size !== runs(w).filter((s) => s.isKeySession).length), said).toEqual([]);
      expect(km(loadWeeks(plan).at(-1)!), said).toBeGreaterThan(km(plan.weeks[0]));
    }
  });
});

describe("on trails", () => {
  const LEVELS = ["beginner", "intermediate", "advanced", "elite"] as const;
  const HILLS = /^(HIL-008|TRL-00[234]|TRL-019)$/;

  test("one easy run, one long run counted with its climb, and hills that grow, never a pace to hold", async () => {
    for (const runnerLevel of LEVELS) for (const raceDistance of ["trail_short", "trail"] as const) for (const daysPerWeek of [3, 5]) for (const elevationGain of [undefined, 1500]) {
      const currentWeeklyKm = { beginner: 20, intermediate: 38, advanced: 55, elite: 85 }[runnerLevel];
      const plan = await generatePlan(configFor(raceDistance, 16, { runnerLevel, daysPerWeek, currentWeeklyKm, elevationGain, trainingGoal: "time" }));
      const said = `${raceDistance} ${runnerLevel} ${daysPerWeek} ${elevationGain}`;
      const longId = runnerLevel === "beginner" ? "TRL-012" : "SL-006";
      const steps = new Map<string, number>();
      for (const w of plan.weeks.slice(0, -1)) {
        const long = runs(w).find((s) => s.sessionType === "long_run")!;
        expect(long.workoutId, said).toBe(longId);
        expect(long.estimatedDurationMin, `${said} S${w.weekNumber}`).toBeLessThanOrEqual(raceDistance === "trail" ? 240 : 165);
        for (const s of runs(w).filter((s) => s !== long && s.workoutId !== EASY_RUN)) {
          if (runnerLevel === "beginner" && s.workoutId === "FAR-017") continue;
          expect(s.workoutId, `${said} S${w.weekNumber}`).toMatch(HILLS);
          expect(writtenProgram(plan.config as AssistedPlanConfig).main.concat(writtenProgram(plan.config as AssistedPlanConfig).second ?? []), said).toContain(stepOf(s));
          // One step less in the last full week, two weeks before the race
          if (w.phase !== "taper" && plan.weeks[w.weekNumber]?.phase !== "taper") {
            expect(s.scaledRepetitions!, `${said} S${w.weekNumber} ${s.workoutId}`).toBeGreaterThanOrEqual(steps.get(s.workoutId) ?? 0);
            steps.set(s.workoutId, s.scaledRepetitions!);
          }
        }
      }
      const minPerKm = (p: TrainingPlan) => { const s = runs(p.weeks[5]).find((x) => x.sessionType === "long_run")!; return s.estimatedDurationMin / s.targetDistanceKm!; };
      if (elevationGain) {
        const flat = await generatePlan(configFor(raceDistance, 16, { runnerLevel, daysPerWeek, currentWeeklyKm, trainingGoal: "time" }));
        expect(minPerKm(plan), said).toBeGreaterThan(minPerKm(flat) * 1.08);
      }
    }
  });

  test("fresh for race day, with the climb of the race in the long run and no pace on a hill", async () => {
    for (const [runnerLevel, daysPerWeek, hills] of [["beginner", 4, "HIL-008 x6"], ["intermediate", 4, "TRL-002 x8"], ["elite", 6, "TRL-002 x8"]] as const) {
      const plan = await generatePlan(configFor("trail", 14, { runnerLevel, daysPerWeek, currentWeeklyKm: { beginner: 25, intermediate: 38, elite: 85 }[runnerLevel], elevationGain: 2400, trainingGoal: "time" }));
      const [taper] = plan.weeks.slice(-2);
      const last = runs(taper).find((s) => s.sessionType === "long_run")!;
      expect(last.estimatedDurationMin, runnerLevel).toBeGreaterThanOrEqual(80);
      expect(last.estimatedDurationMin, runnerLevel).toBeLessThanOrEqual(90);
      expect(runs(taper).filter((s) => s !== last && s.workoutId !== EASY_RUN).map(stepOf), runnerLevel).toEqual([hills]);
      // 2,400 m over 60 km is 40 m per km
      expect(last.notes, runnerLevel).toContain(`~${Math.round((last.targetDistanceKm! * 40) / 50) * 50} m D+`);
      for (const s of plan.weeks.flatMap(runs).filter((s) => HILLS.test(s.workoutId))) expect(s.paceNotes, s.workoutId).toBeUndefined();
    }
  });

  test("longer climbs beyond 30 km, and no warning about a long run as long as the published ones", async () => {
    const hardest = async (raceDistance: "trail_short" | "trail") => {
      const plan = await generatePlan(configFor(raceDistance, 14, { runnerLevel: "elite", daysPerWeek: 6, currentWeeklyKm: 85, elevationGain: 2400, trainingGoal: "time" }));
      return plan.weeks.flatMap(runs).map(stepOf);
    };
    expect(await hardest("trail")).toContain("TRL-019 x4");
    expect(await hardest("trail_short")).not.toContain("TRL-019 x4");
    // 2 h 50 with 1,500 m of climb is under 19 km: short on the flat, enough here
    const plan = await generatePlan(configFor("trail_short", 12, { runnerLevel: "intermediate", daysPerWeek: 4, currentWeeklyKm: 35, elevationGain: 1500, trainingGoal: "time" }));
    expect(Math.max(...plan.weeks.flatMap(runs).map((s) => s.targetDistanceKm ?? 0))).toBeLessThan(19);
    expect(auditPlan(plan).map((x) => x.code)).not.toContain("LONG_RUN_TOO_SHORT_FOR_DISTANCE");
  });

  test("the same time on the hills as the longest run declared, and never two shorter weeks in a row", async () => {
    const plan = await generatePlan(configFor("trail_short", 12, { runnerLevel: "intermediate", daysPerWeek: 5, currentWeeklyKm: 40, currentLongRunKm: 18, elevationGain: 1200, trainingGoal: "finish" }));
    const long = plan.weeks.map((w) => runs(w).find((s) => s.sessionType === "long_run")?.estimatedDurationMin ?? 0);
    expect(long[0]).toBeLessThanOrEqual(125);
    expect(Math.max(...long)).toBe(160);
    const gentle = await generatePlan(configFor("trail_short", 12, { runnerLevel: "intermediate", daysPerWeek: 5, currentWeeklyKm: 40, currentLongRunKm: 18, elevationGain: 500, trainingGoal: "finish" }));
    expect(Math.max(...gentle.weeks.flatMap(runs).map((s) => s.estimatedDurationMin))).toBeLessThanOrEqual(150);
    const far = await generatePlan(configFor("trail", 14, { runnerLevel: "elite", daysPerWeek: 6, currentWeeklyKm: 85, elevationGain: 3000, trainingGoal: "compete" }));
    const load = far.weeks.filter((w) => w.phase !== "taper" && !w.isRecoveryWeek).map(km);
    load.forEach((x, i) => { if (i > 1) expect(Math.max(x, load[i - 1]), `${load}`).toBeGreaterThanOrEqual(load[i - 2]); });
  });
});

test("a half marathon on the way to a marathon does not cost the longest runs", async () => {
  const plan = await generatePlan(configFor("marathon", 16, { runnerLevel: "advanced", daysPerWeek: 5, currentWeeklyKm: 60, trainingGoal: "time", intermediateGoals: [{ raceDistance: "semi", priority: "B", raceDate: addDaysToDate(START, 9 * 7 + 6) }] }));
  const long = plan.weeks.map((w) => runs(w).find((s) => s.sessionType === "long_run")?.targetDistanceKm ?? 0);
  expect(Math.max(...long.slice(10)), `${long}`).toBeGreaterThanOrEqual(27);
  expect(long[10], `${long}`).toBeLessThan(18); // the week after stays short
});

test("what the last session and the long runs say: a reminder, and something to drink", async () => {
  const plan = await generatePlan(configFor("10K", 12, { runnerLevel: "intermediate", daysPerWeek: 4, trainingGoal: "time" }));
  const last = plan.weeks.at(-1)!.sessions.find((s) => s.workoutId.startsWith("RP-"));
  expect(last?.notes).toContain("simple rappel");
  expect(plan.weeks.slice(0, -1).flatMap((w) => w.sessions).some((s) => s.notes?.includes("simple rappel"))).toBe(false);
  const marathon = await generatePlan(configFor("marathon", 18, { runnerLevel: "intermediate", daysPerWeek: 5, trainingGoal: "time" }));
  for (const s of marathon.weeks.flatMap(runs).filter((x) => x.sessionType === "long_run")) expect(!!s.notes?.includes("Emporte à boire")).toBe(s.estimatedDurationMin >= 90);
});

test("a shared link gives everyone the same plan, whenever they open it", async () => {
  const config = configFor("10K", 12, { runnerLevel: "intermediate", daysPerWeek: 4, trainingGoal: "time" });
  const there = await generatePlan({ ...config, id: "another", createdAt: "2027-02-02" });
  expect(there.weeks).toEqual((await generatePlan(config)).weeks);
});

test("a tune-up race never leaves an easy run longer than the long run it cut", async () => {
  const plan = await generatePlan(configFor("semi", 16, { runnerLevel: "advanced", daysPerWeek: 5, currentWeeklyKm: 47, vma: 16, trainingGoal: "compete" }));
  const start = plan.config.startDate!;
  const tuned = await generatePlan({ ...plan.config, intermediateGoals: [{ raceDistance: "5K", priority: "C", raceDate: addDaysToDate(start, 16) }] } as AssistedPlanConfig);
  const week = tuned.weeks[2];
  expect(week.intermediateRace).toBeDefined();
  const long = runs(week).find((s) => s.sessionType === "long_run")!;
  for (const s of runs(week).filter((s) => s.workoutId === EASY_RUN)) expect(s.estimatedDurationMin).toBeLessThanOrEqual(long.estimatedDurationMin);
});

test("the pace reminder of race week weighs more than a jog, minute for minute", () => {
  const weight = (s: PlanSession) => (s.loadScore ?? 0) / s.estimatedDurationMin;
  let seen = 0;
  everyPlan(({ plan }) => plan.weeks.filter((w) => raceDay(w) !== undefined).flatMap((w) => {
    const reminder = runs(w).find((s) => s.isKeySession);
    const jog = runs(w).find((s) => s.workoutId === EASY_RUN);
    if (!reminder || !jog) return [];
    seen++;
    return weight(reminder) > weight(jog) ? [] : [[stepOf(reminder), weight(reminder), weight(jog)]];
  }), allPlans);
  expect(seen).toBeGreaterThan(10);
});

describe("what the goal changes", () => {
  test("race pace is for a runner who says which time they want", () => {
    for (const raceDistance of ["5K", "10K", "marathon"] as const) {
      const pace = (trainingGoal?: "finish" | "time" | "compete", targetPaceMinKm?: number) =>
        writtenProgram({ raceDistance, runnerLevel: "beginner", trainingGoal, targetPaceMinKm }).main.some((id) => id.startsWith("RP-"));
      expect([pace("finish", 6), pace("time", 6), pace("compete", 6), pace(undefined, 6)]).toEqual([false, true, true, true]);
      expect([pace("time"), pace("compete"), pace()]).toEqual([false, false, false]);
    }
  });

  test("whoever aims at a time runs at that pace, a little longer each time, and once more in race week", async () => {
    /** Minutes at race pace, load week after load week */
    for (const [distance, weeks, expected, days = [3, 4, 5]] of [
      ["5K", 6, [9, 12, 15]], ["5K", 8, [9, 12, 15, 15, 20]],
      ["10K", 8, [15, 20, 24, 32]], ["10K", 14, [15, 15, 20, 20, 24, 24, 32]],
      ["semi", 12, [16, 24, 30, 40, 45]],
      // Beside a marathon's long runs of two and a half hours it is easy running: on three days they come later
      ["marathon", 18, [20, 30, 40, 40, 45, 60], [3]], ["marathon", 18, [20, 30, 40, 45, 60], [4, 5]],
    ] as [RaceDistance, number, number[], number[]?][]) {
      for (const daysPerWeek of days) {
        const plan = await generatePlan(configFor(distance, weeks, { trainingGoal: "time", daysPerWeek, currentWeeklyKm: 6 * daysPerWeek, targetPaceMinKm: TARGET[distance] }));
        const atPace = (w: PlanWeek) => runs(w).filter((s) => s.workoutId.startsWith("RP-")).map((s) => {
          const [, times, minutes] = s.notes!.split("\n")[1].match(/(\d+) fois (\d+)/)!;
          const [slow, fast] = [1.02, 0.98].map((f) => TARGET[distance]! * f);
          expect(s.paceNotes![0].paceMinKm).toBeGreaterThan(fast);
          expect(s.paceNotes![0].paceMaxKm).toBeLessThan(slow);
          return Number(times) * Number(minutes);
        });
        const load = plan.weeks.filter((w) => w.phase !== "taper");
        expect(load.flatMap(atPace)).toEqual([...expected]);
        const taper = plan.weeks.filter((w) => w.phase === "taper").flatMap(atPace);
        expect(taper).toHaveLength(plan.weeks.filter((w) => w.phase === "taper").length);
        expect([expected.at(-1)!, ...taper]).toEqual([expected.at(-1)!, ...taper].sort((a, b) => b - a));
        expect(plan.weeks.at(-1)!.sessions.find((s) => s.isKeySession)!.notes).toContain("2 fois");
      }
    }
  });

  test("the easy runs never shrink to make room for a bigger step", () => {
    everyPlan(({ plan }) => {
      const easy = (w: PlanWeek) => runs(w).find((s) => s.workoutId === EASY_RUN)?.estimatedDurationMin;
      const first = easy(plan.weeks[0]);
      return plan.weeks.slice(1).filter((w) => !w.isRecoveryWeek && w.phase !== "taper" && first && (easy(w) ?? first) < first && !isShortAfterLong(plan, w)).map((w) => [w.weekNumber, easy(w), first]);
    });
  });

  test("after the walk-run steps the same plan takes over", async () => {
    const plan = await generatePlan(configFor("10K", 13, { currentWeeklyKm: 5 }));
    const names = plan.weeks.slice(8, -1).map((w) => [...new Set(runs(w).map((s) => s.workoutId))]);
    expect(names.flat().every((id) => [EASY_RUN, LONG_RUN, "FAR-017", "FAR-018", "FAR-019"].includes(id))).toBe(true);
  });

  test("a tune-up race inside the plan brings no other session", async () => {
    for (const [raceDistance, priority, week] of [["5K", "C", 6], ["10K", "B", 6], ["semi", "A", 9]] as const) {
      const plan = await generatePlan(configFor("marathon", 18, {
        daysPerWeek: 4, currentWeeklyKm: 24,
        intermediateGoals: [{ id: "g", raceDistance, priority, raceDate: addDaysToDate(START, week * 7 - 1) }] as AssistedPlanConfig["intermediateGoals"],
      }));
      const steps = writtenProgram({ raceDistance: "marathon", runnerLevel: "beginner", trainingGoal: "finish" }).main;
      expect(plan.weeks.flatMap(runs).map(stepOf).filter((id) => ![EASY_RUN, LONG_RUN, LONG_RUN_WALK, ...steps].includes(id))).toEqual([]);
    }
  });

  test("a step lost to a tune-up race is made up for, never skipped", async () => {
    const skipped: string[] = [];
    for (const [distance, weeks] of [["5K", 8], ["10K", 10], ["semi", 12], ["marathon", 16]] as const) {
      const goal = { trainingGoal: "time", targetPaceMinKm: TARGET[distance] } as const;
      const steps = writtenProgram({ raceDistance: distance, runnerLevel: "beginner", ...goal }).main;
      for (const longRunDay of [0, 1, 2, 3, 4, 5, 6]) for (const raceDistance of ["5K", "10K", "semi"] as const) for (const day of [0, 2, 6]) {
        const plan = await generatePlan(configFor(distance, weeks, {
          longRunDay, daysPerWeek: 4, ...goal,
          intermediateGoals: [{ raceDistance, priority: "B", raceDate: addDaysToDate(START, 4 * 7 + day) }],
        }));
        let reached = -1;
        for (const w of plan.weeks) for (const s of runs(w).filter((s) => s.isKeySession)) {
          const step = steps.indexOf(stepOf(s));
          const written = getStructuredWorkoutDurationSeconds(withRepetitions(byId.get(s.workoutId)!, s.scaledRepetitions)) / 60;
          const isReminder = raceDay(w) !== undefined && reached >= steps.findIndex((x) => x.startsWith(s.workoutId));
          if ((step > reached + 1 && !isReminder) || Math.abs(written - s.estimatedDurationMin) > 1)
            skipped.push(`${distance}, long run on day ${longRunDay}, ${raceDistance} on day ${day}: ${stepOf(s)}, ${s.estimatedDurationMin} min in week ${w.weekNumber}`);
          reached = Math.max(reached, step);
        }
      }
    }
    expect(skipped).toEqual([]);
  });

  test("race week never brings a pace the runner has not met", async () => {
    // The tune-up race takes the weeks at race pace
    for (const [distance, weeks, raceDistance, day] of [["5K", 5, "10K", 19], ["marathon", 8, "semi", 22], ["marathon", 9, "semi", 25]] as const) {
      for (const longRunDay of [1, 2, 5, 6]) {
        const plan = await generatePlan(configFor(distance, weeks, {
          longRunDay, daysPerWeek: 4, trainingGoal: "time", targetPaceMinKm: TARGET[distance],
          intermediateGoals: [{ raceDistance, priority: "A", raceDate: addDaysToDate(START, day) }],
        }));
        const met = plan.weeks.slice(0, -1).flatMap(runs).map((s) => s.workoutId);
        expect(runs(plan.weeks.at(-1)!).filter((s) => s.isKeySession && !met.includes(s.workoutId))).toEqual([]);
      }
    }
  });

  test("around a tune-up race, whoever still walks and runs keeps doing so", async () => {
    for (const [priority, week, day] of [["A", 5, 6], ["A", 8, 5], ["B", 8, 5], ["C", 4, 2]] as const) {
      const plan = await generatePlan(configFor("10K", 20, {
        currentWeeklyKm: 0, intermediateGoals: [{ raceDistance: "5K", priority, raceDate: addDaysToDate(START, (week - 1) * 7 + day) }],
      }));
      expect(plan.weeks.slice(0, 10).flatMap(runs).map((s) => s.workoutId).filter((id) => !/^END-0(2[5-9]|3[0-4])$/.test(id))).toEqual([]);
    }
  });

  test("a race on a Monday leaves its Sunday free, walk-run or not", async () => {
    for (const currentWeeklyKm of [0, 4, 20]) for (const longRunDay of [2, 5, 6]) {
      const plan = await generatePlan(configFor("5K", 8, { currentWeeklyKm, longRunDay, raceDate: addDaysToDate(START, 7 * 7) }));
      expect(raceDay(plan.weeks.at(-1)!)).toBe(0);
      expect(plan.weeks.at(-2)!.sessions.filter((s) => s.dayOfWeek === 6)).toEqual([]);
    }
  });
});

/** Legs, core, hips: none needs equipment */
const [LEGS, CORE, HIPS] = ["STR-006", "STR-008", "STR-014"];
/** What the levels above get instead: bounds once the base is over, a shorter core session */
const [BOUNDS, RUNNER_CORE] = ["STR-013", "STR-010"];

describe("the long run is the longest", () => {
  test("no easy run comes close to it, in any week", async () => {
    const close: string[] = [];
    for (const raceDistance of ["5K", "10K", "semi", "marathon"] as const) for (const weeks of [12, 25]) for (const runnerLevel of ["beginner", "intermediate", "advanced", "elite"] as const)
      for (const daysPerWeek of [3, 4, 6]) for (const currentWeeklyKm of [15, 30, 50]) for (const trainingGoal of ["finish", "compete"] as const) {
        const plan = await generatePlan(configFor(raceDistance, weeks, { runnerLevel, daysPerWeek, currentWeeklyKm, trainingGoal }));
        for (const w of plan.weeks) {
          const longRun = w.sessions.find((s) => s.sessionType === "long_run");
          const easy = Math.max(0, ...w.sessions.filter((s) => s.workoutId === "END-035").map((s) => s.estimatedDurationMin));
          if (longRun && easy > longRun.estimatedDurationMin * 0.8) close.push(`${raceDistance} ${weeks} ${runnerLevel} ${daysPerWeek}d ${currentWeeklyKm}km ${trainingGoal} W${w.weekNumber}: ${easy} / ${longRun.estimatedDurationMin}`);
        }
      }
    expect(close).toEqual([]);
  });
});

describe("little running, a big race", () => {
  const load = (plan: TrainingPlan) => plan.weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper" && w.phase !== "recovery");
  const longest = (plan: TrainingPlan) => Math.max(...load(plan).flatMap((w) => w.sessions.filter((s) => s.sessionType === "long_run").map((s) => s.estimatedDurationMin)));

  test("aiming at a time does not cost the long run, and still meets the pace of the race", async () => {
    for (const [raceDistance, weeks, daysPerWeek, currentWeeklyKm] of [["semi", 10, 3, 15], ["semi", 14, 3, 15], ["marathon", 18, 5, 28]] as const) {
      const make = (trainingGoal: "finish" | "time") => generatePlan(configFor(raceDistance, weeks, { runnerLevel: "intermediate", daysPerWeek, currentWeeklyKm, trainingGoal }));
      const [finish, timed] = [await make("finish"), await make("time")];
      expect(longest(timed)).toBeGreaterThanOrEqual(longest(finish) * 0.85);
      expect(timed.weeks.flatMap((w) => w.sessions).some((s) => /^(RP|LR-023)/.test(s.workoutId) && (s.scaledRepetitions ?? 0) > 2)).toBe(true);
    }
  });

  test("performing does not add a quarter to the second week", async () => {
    for (const [raceDistance, runnerLevel] of [["marathon", "advanced"], ["10K", "elite"], ["semi", "intermediate"]] as const) {
      const { weeks } = await generatePlan(configFor(raceDistance, 16, { runnerLevel, daysPerWeek: 6, currentWeeklyKm: 42, trainingGoal: "compete" }));
      expect(weeks[1].targetKm! / weeks[0].targetKm!).toBeLessThanOrEqual(1.17);
    }
  });

  test("two days after a tune-up race, no hard session yet", async () => {
    for (const [raceDistance, tuneUp] of [["5K", "5K"], ["10K", "5K"], ["semi", "10K"]] as const) for (const day of [5, 6]) {
      const config = configFor(raceDistance, 12, { runnerLevel: "advanced", daysPerWeek: 5, currentWeeklyKm: 50, trainingGoal: "time" });
      const plan = await generatePlan({ ...config, intermediateGoals: [{ id: "t", raceDistance: tuneUp, raceDate: addDaysToDate(config.startDate!, 4 * 7 + day), priority: "B" }] });
      const at = plan.weeks.flatMap((w) => w.sessions.map((s) => ({ s, day: w.weekNumber * 7 + s.dayOfWeek })));
      const race = at.find(({ s }) => s.workoutId === "__intermediate_race__")!.day;
      expect(at.filter(({ s, day: d }) => s.isKeySession && d > race && d - race <= 2)).toEqual([]);
      expect(at.some(({ s, day: d }) => s.isKeySession && d - race > 2 && d - race <= 7)).toBe(true);
    }
  });
});

describe("strength is written too", () => {
  const cases: [string, AssistedPlanConfig][] = [
    ...([["5K", 8, 3], ["10K", 10, 4], ["semi", 14, 5], ["marathon", 18, 6], ["semi", 12, 7]] as const)
      .map(([d, weeks, daysPerWeek]): [string, AssistedPlanConfig] => [`${d}, ${daysPerWeek} days`, configFor(d, weeks, { daysPerWeek })]),
    ["trail", configFor("trail_short", 14, { daysPerWeek: 4 })],
    ["back from an injury", configFor("5K", 8, { planPurpose: "return_from_injury", totalWeeksOverride: 8 })],
    ["walk-run", configFor("5K", 10, { currentWeeklyKm: 0 })],
    ["walk-run, a tune-up race on a Sunday", configFor("10K", 20, { currentWeeklyKm: 0, intermediateGoals: [{ raceDistance: "5K", priority: "C", raceDate: addDaysToDate(START, 5 * 7 - 1) }] })],
    ["walk-run, a tune-up race on a Monday", configFor("10K", 20, { currentWeeklyKm: 0, intermediateGoals: [{ raceDistance: "5K", priority: "A", raceDate: addDaysToDate(START, 5 * 7) }] })],
    ["a race on a Monday", configFor("5K", 12, { raceDate: addDaysToDate(START, 11 * 7) })],
    ["tune-up races on a Monday", configFor("5K", 10, { daysPerWeek: 5, longRunDay: 1, intermediateGoals: [7, 35].map((day) => ({ raceDistance: "5K", priority: "C", raceDate: addDaysToDate(START, day) })) })],
    ["a tune-up race on a Tuesday", configFor("5K", 10, { currentWeeklyKm: 20, intermediateGoals: [{ raceDistance: "5K", priority: "A", raceDate: addDaysToDate(START, 2 * 7 + 1) }] })],
    // Whatever the level: no jumps after an injury
    ...(["intermediate", "advanced", "elite"] as const).map((runnerLevel): [string, AssistedPlanConfig] =>
      [`back from an injury, ${runnerLevel}`, configFor("5K", 12, { runnerLevel, planPurpose: "return_from_injury", totalWeeksOverride: 12, daysPerWeek: 4, currentWeeklyKm: 25 })]),
    ...(["intermediate", "advanced", "elite"] as const).flatMap((runnerLevel) =>
      ([["5K", 8, 3], ["10K", 10, 4], ["semi", 12, 5], ["marathon", 18, 6], ["trail_short", 14, 5]] as const).map(([d, weeks, daysPerWeek]): [string, AssistedPlanConfig] =>
        [`past beginner, ${runnerLevel}, ${d}, ${daysPerWeek} days`, configFor(d, weeks, { runnerLevel, daysPerWeek, currentWeeklyKm: (runnerLevel === "elite" ? 14 : 8) * daysPerWeek })])),
  ];
  for (const [name, config] of cases) for (const strengthFrequency of [1, 2] as const) {
    test(`${name}, ${strengthFrequency} a week: the same three sessions, never the legs on tired legs or before a hard day`, async () => {
      const plan = await generate({ ...config, includeStrength: true, strengthFrequency });
      const dayOf = (w: PlanWeek, s: PlanSession) => w.weekNumber * 7 + s.dayOfWeek;
      const on = (day: number) => plan.weeks.flatMap((w) => w.sessions.filter((s) => dayOf(w, s) === day));
      // Bounds come twice or not at all
      const bounds = plan.weeks.flatMap((w) => w.sessions).filter((s) => s.workoutId === "STR-013").length;
      expect(bounds).not.toBe(1);
      const hasBounds = bounds > 0;
      for (const w of plan.weeks) {
        const strength = w.sessions.filter((s) => s.sessionType === "strength");
        const light = w.isRecoveryWeek || w.phase === "taper";
        const isPastBeginner = name.startsWith("past beginner");
        const [legsOf, core] = isPastBeginner ? [w.phase === "base" || (w.phase === "build" && plan.weeks.slice(0, w.weekNumber - 1).findLast((x) => !x.isRecoveryWeek)?.phase === "base") ? LEGS : BOUNDS, RUNNER_CORE] : [LEGS, CORE];
        // With a long run of an hour and a half within two days, the plain session takes the place of the bounds
        const nearLong = (s: PlanSession) => Math.max(0, ...[1, 2].flatMap((d) => on(dayOf(w, s) + d).filter((x) => x.sessionType === "long_run").map((x) => x.estimatedDurationMin)));
        expect(strength.filter((s) => s.workoutId === "STR-013" && nearLong(s) >= 90)).toEqual([]);
        const allowed = light ? [HIPS] : [legsOf, core, HIPS, ...(isPastBeginner && (strengthFrequency === 2 || !hasBounds || strength.some((s) => s.workoutId === LEGS && nearLong(s) >= 90 && nearLong(s) < 120)) ? [LEGS] : [])];
        expect(strength.map((s) => s.workoutId).filter((id) => !allowed.includes(id))).toEqual([]);
        // Between two hard days and a long run no day is fresh: the plain session comes after the last of them
        const isPlainOne = (s: PlanSession) => isPastBeginner && strengthFrequency === 2 && s.workoutId === LEGS && on(dayOf(w, s) - 1).some((x) => x.isKeySession && x.sessionType !== "long_run");
        for (const legs of strength.filter((s) => s.workoutId === legsOf && !isPlainOne(s))) {
          expect(on(dayOf(w, legs) - 1).some((s) => s.isKeySession || s.sessionType === "long_run" || s.workoutId.startsWith("__"))).toBe(false);
          expect(on(dayOf(w, legs) + 1).some((s) => s.isKeySession || s.sessionType === "long_run")).toBe(false);
        }
        // One a week is the legs, two add the core, bar the last days before a race
        const raceIsNext = plan.weeks.some((x) => x.weekNumber === w.weekNumber + 1 && raceDay(x) === 0);
        // Descents tire the thighs too: that week of a trail plan, the legs may give their day up to them
        const descents = w.sessions.find((s) => s.workoutId === "TRL-021");
        if (descents) expect(on(dayOf(w, descents))).toEqual([descents]);
        else if (!light && !raceIsNext && !isPastBeginner) expect(strength.map((s) => s.workoutId).sort()).toEqual([LEGS, CORE].slice(0, strengthFrequency));
      }
    });
  }
});

/**
 * Hal Higdon's novice plans, as published in December 2026 (halhigdon.com):
 * kilometres of each week before race week, longest run, runs a week. The
 * yardstick a plan for the same runner is read against, so that "good" is not
 * only what this repository measures about itself.
 */
const PUBLISHED = {
  "5K": { days: 3, start: 10, weeks: [7.2, 8, 9.6, 9.6, 11.2, 12, 12.8], longRun: [2.4, 2.8, 3.2, 3.6, 4, 4.4, 4.8] },
  "10K": { days: 3, start: 12, weeks: [12, 13.1, 13.6, 14.4, 15.3, 16.1, 16.9], longRun: [4.8, 5.9, 6.4, 6.4, 7.3, 8.1, 8.9] },
  semi: { days: 4, start: 19, weeks: [19.2, 19.2, 22.5, 22.5, 25.7, 21, 30.7, 32.3, 31, 35.5, 37.1], longRun: [6.4, 6.4, 8.1, 8.1, 9.7, 5, 11.3, 12.9, 10, 14.5, 16.1] },
  marathon: { days: 4, start: 24, weeks: [24.1, 25.7, 24.1, 30.5, 33.8, 29, 38.6, 40.4, 38.6, 46.6, 51.4, 46.7, 58, 53.2, 64.5, 46.7, 33.8], longRun: [9.7, 11.3, 8.1, 14.5, 16.1, 11.3, 19.3, 21.1, 16.1, 24.1, 25.7, 19.3, 29, 22.5, 32.2, 19.3, 12.9] },
} as const;

describe("against the published novice plans", () => {
  for (const [distance, ref] of Object.entries(PUBLISHED) as [keyof typeof PUBLISHED, (typeof PUBLISHED)[keyof typeof PUBLISHED]][]) {
    test(`${distance}: same runs a week, a comparable peak and long run`, async () => {
      const plan = await generatePlan(configFor(distance, ref.weeks.length + 1, { daysPerWeek: ref.days, currentWeeklyKm: ref.start }));
      const prep = plan.weeks.slice(0, -1);
      expect(prep.every((w) => runs(w).length === ref.days)).toBe(true);
      const peak = Math.max(...prep.map(km)) / Math.max(...ref.weeks);
      expect(peak).toBeGreaterThan(0.7);
      expect(peak).toBeLessThan(1.35);
      // The three-hour cap holds the marathon long run below the published 32 km.
      expect(longest(plan) / Math.max(...ref.longRun)).toBeGreaterThan(distance === "marathon" ? 0.65 : 0.8);
      // As easy to read: the runner meets at most two names a week, three with the harder session.
      expect(Math.max(...prep.map((w) => new Set(runs(w).map((s) => s.workoutId)).size))).toBeLessThanOrEqual(3);
    });

    test(`${distance}: the checks shown on a plan find nothing wrong with the published one`, () => {
      const pace = 7.9;
      const session = (dayOfWeek: number, distanceKm: number, long = false): PlanSession => ({
        dayOfWeek, workoutId: long ? LONG_RUN : EASY_RUN, sessionType: long ? "long_run" : "endurance", isKeySession: false,
        estimatedDurationMin: Math.round(distanceKm * pace), targetDistanceKm: distanceKm,
      });
      const weeks: PlanWeek[] = ref.weeks.map((total, i) => ({
        // A lighter week is the plan's step back
        weekNumber: i + 1, phase: "base", isRecoveryWeek: i > 0 && total < ref.weeks[i - 1], volumePercent: 0, targetKm: total,
        sessions: [...[1, 2, 3].slice(0, ref.days - 1).map((d) => session(d, (total - ref.longRun[i]) / (ref.days - 1))), session(6, ref.longRun[i], true)],
      }));
      weeks.push({ weekNumber: weeks.length + 1, phase: "taper", isRecoveryWeek: false, volumePercent: 0, targetKm: 8, sessions: [session(1, 4.8), session(3, 3.2),
        { dayOfWeek: 6, workoutId: "__race_day__", sessionType: "race_specific", isKeySession: true, estimatedDurationMin: 0 }] });
      const plan: TrainingPlan = {
        id: "published", name: "", nameEn: "", config: configFor(distance, weeks.length, { daysPerWeek: ref.days, currentWeeklyKm: ref.start }),
        weeks, totalWeeks: weeks.length, phases: [{ phase: "base", startWeek: 1, endWeek: weeks.length - 1 }, { phase: "taper", startWeek: weeks.length, endWeek: weeks.length }],
      };
      expect(auditPlan(plan).filter((f) => f.severity !== "info").map((f) => `${f.weekNumber} ${f.code}`)).toEqual([]);
    });
  }
});
