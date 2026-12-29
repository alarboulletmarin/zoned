import { describe, expect, test } from "bun:test";
import { addDaysToDate } from "@/lib/planDates";
import type { AssistedPlanConfig, PlanSession, PlanWeek } from "@/types/plan";
import { generatePlan } from "./index";
import { LONG_RUN_WALK, racePaceMinutes, stepOf, writtenProgram } from "./progressions";

/** What two coaches asked of the marathon plans, held on every kind of runner rather than on the plans they read */
const START = "2027-01-04";
const KM = { beginner: [undefined, 20, 32], intermediate: [undefined, 26, 42], advanced: [undefined, 48, 65], elite: [undefined, 75, 100] } as const;
const PACE = { beginner: 6.75, intermediate: 5.5, advanced: 4.5, elite: 3.8 } as const;

const step = (s: PlanSession) => s.standsFor ?? stepOf(s);
const isRun = (s: PlanSession) => s.sessionType !== "strength" && !s.workoutId.startsWith("__");
const longRun = (w: PlanWeek) => w.sessions.find((s) => s.sessionType === "long_run");
const longMin = (w: PlanWeek) => longRun(w)?.estimatedDurationMin ?? 0;
const weekday = (w: PlanWeek) => w.sessions.filter((s) => isRun(s) && s.sessionType !== "long_run");
const hard = (w: PlanWeek) => weekday(w).filter((s) => s.isKeySession);
const easy = (w: PlanWeek) => weekday(w).filter((s) => !s.isKeySession).map((s) => s.estimatedDurationMin);
const km = (w: PlanWeek) => w.sessions.filter(isRun).reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0);
const isFull = (w: PlanWeek) => !w.isRecoveryWeek && w.phase !== "taper";
const atRacePace = (w: PlanWeek) => Math.max(0, ...w.sessions.filter(isRun).map((s) => racePaceMinutes(step(s))));
const inLongRun = (w: PlanWeek) => (longRun(w) ? racePaceMinutes(step(longRun(w)!)) : 0);
const threshold = (w: PlanWeek) => Math.max(0, ...hard(w).map((s) => {
  const [id, times] = step(s).split(" x");
  return ({ "THR-002": 8, "THR-022": 4, "THR-023": 10 }[id] ?? 0) * Number(times);
}));

const plans: { label: string; config: AssistedPlanConfig; weeks: PlanWeek[] }[] = [];
for (const runnerLevel of ["beginner", "intermediate", "advanced", "elite"] as const) for (const daysPerWeek of [3, 4, 5, 6]) for (const trainingGoal of ["finish", "time", "compete"] as const)
  for (const weeks of [12, 16, 18, 20, 25]) for (const currentWeeklyKm of KM[runnerLevel]) {
    const config: AssistedPlanConfig = {
      id: "m", createdAt: `${START}T00:00:00.000Z`, startDate: START, raceDate: addDaysToDate(START, weeks * 7 - 1), raceDistance: "marathon", runnerLevel, daysPerWeek, trainingGoal,
      currentWeeklyKm, longRunDay: 6, planPurpose: "race", raceRecovery: false, targetPaceMinKm: trainingGoal === "time" ? PACE[runnerLevel] : undefined,
    };
    plans.push({ label: `${runnerLevel} ${daysPerWeek}d ${trainingGoal} ${weeks}w ${currentWeeklyKm ?? "-"} km`, config, weeks: (await generatePlan(config)).weeks });
  }
type Built = (typeof plans)[number];
/** Fails on the first plans that break the rule, and says which */
const every = (list: Built[], rule: (p: Built) => unknown[]) => {
  expect(list.length).toBeGreaterThan(20);
  expect(list.flatMap((p) => rule(p).map((x) => `${p.label}: ${JSON.stringify(x)}`)).slice(0, 5)).toEqual([]);
};
const withBlocks = plans.filter((p) => p.weeks.some((w) => isFull(w) && inLongRun(w)));
const isFast = ({ config }: Built) => config.runnerLevel === "advanced" || config.runnerLevel === "elite";
const beginners = plans.filter((p) => p.config.runnerLevel === "beginner");

describe("marathon plans", () => {
  test("the most minutes at marathon pace come four or five weeks out, and clearly fewer two weeks out", () => {
    every(withBlocks, ({ weeks }) => {
      const most = Math.max(...weeks.map(atRacePace));
      const fourOrFiveOut = Math.max(...[-5, -6].map((at) => atRacePace(weeks.at(at)!)));
      const twoWeeksOut = atRacePace(weeks.at(-3)!);
      return [
        ...(fourOrFiveOut < most ? [["four or five weeks out", fourOrFiveOut, most]] : []),
        ...(twoWeeksOut > 50 || twoWeeksOut >= most ? [["two weeks out", twoWeeksOut, most]] : []),
      ];
    });
  });

  test("from 40 km a week marathon pace opens on a weekday, then reaches an hour in the long runs that have room for it", () => {
    every(withBlocks.filter((p) => isFast(p) && p.config.daysPerWeek >= 5 && p.weeks.length >= 16), ({ weeks }) => {
      const first = weeks.find((w) => inLongRun(w))!.weekNumber;
      const before = weeks.slice(0, first - 1).map(atRacePace).filter(Boolean);
      const room = Math.max(...weeks.filter((w) => inLongRun(w)).map(longMin)) >= 130;
      const most = Math.max(...weeks.map(inLongRun));
      return [...(before[0] === 20 ? [] : [["weekdays before", before]]), ...(room && most !== 60 ? [["most", most]] : [])];
    });
  });

  test("beside a long run at marathon pace, no minutes at speed: a short threshold session or easy running", () => {
    every(withBlocks, ({ weeks }) => weeks.filter((w) => inLongRun(w) && (threshold(w) > 28 || hard(w).some((s) => !step(s).startsWith("THR-")))).map((w) => [w.weekNumber, hard(w).map(step)]));
  });

  test("beside the longest runs, one hard session at most, and never the biggest threshold one", () => {
    every(plans, ({ weeks }) => {
      const longest = Math.max(...weeks.map(longMin));
      return weeks.filter((w) => isFull(w) && longMin(w) >= longest * 0.9 && (hard(w).length > 1 || threshold(w) > 32)).map((w) => [w.weekNumber, hard(w).map(step)]);
    });
  });

  test("on four days the easy runs grow with the long run, within what a week may gain", () => {
    every(plans.filter((p) => p.config.runnerLevel === "intermediate" && p.config.daysPerWeek === 4 && p.weeks.length >= 16 && easy(p.weeks[0])[0] < 50), ({ weeks }) => {
      const full = weeks.filter(isFull);
      const last = Math.max(...full.slice(-3).map((w) => Math.max(...easy(w))));
      // Held for more than half of the plan is what the coaches read as stuck
      const stuck = full.filter((w) => Math.max(...easy(w)) <= easy(full[0])[0]).length;
      return last < Math.min(50, easy(full[0])[0] + 15) || stuck > full.length / 2 ? [[easy(full[0])[0], last, stuck, full.length]] : [];
    });
  });

  test("the same minutes at threshold never come more than twice in a row", () => {
    every(plans, ({ weeks }) => {
      const minutes = weeks.filter(isFull).map(threshold).filter(Boolean);
      return minutes.some((m, i) => i > 1 && m === minutes[i - 1] && m === minutes[i - 2]) ? [minutes] : [];
    });
  });

  test("a beginner runs easy beside a new longest run of two and a half hours, and shortly after it", () => {
    every(beginners, ({ weeks }) => {
      let longest = 0;
      return weeks.flatMap((w, i) => {
        const isRecord = isFull(w) && longMin(w) >= longest;
        longest = Math.max(longest, longMin(w));
        return [
          ...(isRecord && longMin(w) >= 150 && hard(w).length ? [["hard", w.weekNumber]] : []),
          ...(i > 0 && longMin(weeks[i - 1]) > 150 && easy(w)[0] > 50 ? [["run after", w.weekNumber, easy(w)[0]]] : []),
          ...(isFull(w) && Math.max(longMin(w), i > 0 ? longMin(weeks[i - 1]) : 0) > 150 && easy(w).slice(1).some((min) => min > 65) ? [["other runs", w.weekNumber, easy(w)]] : []),
        ];
      });
    });
  });

  test("a beginner's longest runs stay close to 57 % of the week, and the last one keeps its walk breaks", () => {
    every(beginners, ({ weeks, config }) => [
      // On three days, a short run after one of these long runs leaves too little to hold the next one
      ...weeks.filter((w, i) => isFull(w) && longMin(w) >= 150 && !(config.daysPerWeek === 3 && longMin(weeks[i - 1]) > 150) && longRun(w)!.targetDistanceKm! > km(w) * 0.585).map((w) => [config.daysPerWeek, w.weekNumber, longRun(w)!.targetDistanceKm, km(w)]),
      ...(weeks.some((w) => longRun(w)?.workoutId === LONG_RUN_WALK) && longRun(weeks.at(-2)!)?.workoutId !== LONG_RUN_WALK ? ["walk breaks"] : []),
    ]);
  });

  test("the long runs of the taper are clearly shorter than the longest one before it", () => {
    every(plans, ({ weeks }) => {
      const longest = Math.max(...weeks.filter((w) => w.phase !== "taper").map(longMin));
      return weeks.filter((w) => w.phase === "taper" && longMin(w) > longest * 0.9).map((w) => [w.weekNumber, longMin(w), longest]);
    });
  });

  test("only a marathon has its threshold beside the blocks, and every step of it exists", () => {
    expect(writtenProgram({ raceDistance: "semi", runnerLevel: "advanced", trainingGoal: "time", daysPerWeek: 5 }).beside).toBeUndefined();
    expect(writtenProgram({ raceDistance: "marathon", runnerLevel: "advanced", trainingGoal: "time", daysPerWeek: 5 }).beside?.length).toBeGreaterThan(0);
  });
});
