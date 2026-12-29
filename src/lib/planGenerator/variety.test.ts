import { describe, expect, test } from "bun:test";
import { loadAllWorkouts } from "@/data/workouts";
import { addDaysToDate, getPlanMonday, isoDateOnly } from "@/lib/planDates";
import { planSessionWorkout } from "@/lib/planSessionWorkout";
import { normalizeStoredPlan } from "@/lib/planSchema";
import { getStructuredWorkoutDurationSeconds } from "@/lib/workoutStructure";
import type { AssistedPlanConfig, PlanSession, PlanWeek, TrainingPlan } from "@/types/plan";
import { proposeAdaptation } from "./adaptPlan";
import { EASY_RUN } from "./constants";
import { generatePlan } from "./index";
import { LONG_RUN, stepOf } from "./progressions";
import { SAME_EFFORT, varyWritten } from "./variety";
import { parseZoneSpan } from "@/types";

const START = "2027-01-04";
const byId = new Map((await loadAllWorkouts()).map((w) => [w.id, w]));
const isRun = (s: PlanSession) => s.sessionType !== "strength" && !s.workoutId.startsWith("__");

const plans: { label: string; config: AssistedPlanConfig; plan: TrainingPlan }[] = [];
for (const raceDistance of ["5K", "10K", "semi", "marathon", "trail"] as const) for (const weeks of [12, 25]) for (const runnerLevel of ["beginner", "intermediate", "advanced", "elite"] as const)
  for (const daysPerWeek of [3, 4, 5]) for (const trainingGoal of ["finish", "time", "compete"] as const) for (const vma of [undefined, 14]) {
    const config = { id: "v", createdAt: `${START}T00:00:00.000Z`, startDate: START, raceDate: addDaysToDate(START, weeks * 7 - 1), raceDistance, runnerLevel, daysPerWeek, longRunDay: 6, planPurpose: "race", trainingGoal, vma } as AssistedPlanConfig;
    plans.push({ label: `${raceDistance} ${weeks} ${runnerLevel} ${daysPerWeek}d ${trainingGoal} ${vma ?? "-"}`, config, plan: await generatePlan(config) });
  }
const every = (rule: (plan: TrainingPlan) => unknown[]) => expect(plans.flatMap(({ label, plan }) => rule(plan).map((x) => `${label}: ${JSON.stringify(x)}`)).slice(0, 5)).toEqual([]);
const full = (plan: TrainingPlan) => plan.weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper" && w.phase !== "recovery");

describe("the same effort in another form", () => {
  test("a varied easy run uses another eligible day before giving up variety", () => {
    const easy = (dayOfWeek: number): PlanSession => ({ dayOfWeek, workoutId: EASY_RUN, sessionType: "endurance", isKeySession: false, estimatedDurationMin: 40 });
    const weeks = [{ weekNumber: 1, phase: "base", sessions: [easy(0), easy(2), { ...easy(2), workoutId: "STR-006", sessionType: "strength" }] }, { weekNumber: 2, phase: "taper", sessions: [] }] as PlanWeek[];
    varyWritten(weeks, { runnerLevel: "intermediate" }, { main: [], intro: 0 }, (step, _slot, day) => ({ ...easy(day), workoutId: step }));
    expect(weeks[0].sessions.map((s) => [s.dayOfWeek, s.workoutId])).toEqual([[0, "END-036"], [2, EASY_RUN], [2, "STR-006"]]);
  });

  test("every alternative stays within half a zone of its original effort", () => {
    const intensity = (step: string) => {
      const zone = parseZoneSpan(byId.get(step.split(" x")[0])!.mainSetTemplate[0].zone);
      expect(zone, step).not.toBeNull();
      return (zone!.min + zone!.max) / 2;
    };
    const wrong = Object.entries(SAME_EFFORT).flatMap(([step, forms]) => forms.filter((form) => Math.abs(intensity(form) - intensity(step)) > 0.5).map((form) => `${step} -> ${form}`));
    expect(wrong).toEqual([]);
  });

  test("strength keeps its sessions without sharing strides or hilly easy runs", async () => {
    const wrong: string[] = [];
    for (const { config } of plans) {
      const plan = await generatePlan({ ...config, includeStrength: true });
      for (const week of plan.weeks.filter((w) => !w.isRecoveryWeek && ["base", "build", "peak"].includes(w.phase))) {
        expect(week.sessions.filter((s) => s.sessionType === "strength")).toHaveLength(2);
      }
      for (const week of plan.weeks) for (const s of week.sessions) {
        if (["END-036", "END-004"].includes(s.workoutId) && week.sessions.some((x) => ["STR-006", "STR-013"].includes(x.workoutId) && x.dayOfWeek === s.dayOfWeek)) wrong.push(`${config.raceDistance} ${week.weekNumber}`);
      }
    }
    expect(wrong.slice(0, 5)).toEqual([]);
  });

  test("no form of a road session takes the work back by more than a tenth, a quarter the third time", () => {
    const minutes = (step: string) => {
      const [id, reps] = step.split(" x");
      return (byId.get(id)!.mainSetTemplate[0].durationMin ?? 0) * Number(reps);
    };
    for (const [step, forms] of Object.entries(SAME_EFFORT)) if (/^(THR|RP)-/.test(step)) for (const form of forms) {
      expect(minutes(form) / minutes(step), `${step} -> ${form}`).toBeGreaterThanOrEqual(forms.slice(0, forms.indexOf(form)).includes(step) ? 0.75 : 0.9);
    }
  });

  test("the same hard session never comes three times in a row when an alternative suits the runner", () => {
    every((plan) => {
      const levels = ["beginner", "intermediate", "advanced", "elite"];
      // Some trail alternatives are above the runner's level; keep the safe original.
      const available = (step: string) => SAME_EFFORT[step]?.some((form) => form !== step && levels.indexOf(byId.get(form.split(" x")[0])!.difficulty) <= levels.indexOf(plan.config.runnerLevel!));
      const names = full(plan).map((w) => w.sessions.filter((s) => s.isKeySession).map(stepOf).filter(available));
      return names.flatMap((now, i) => (i > 1 ? now.filter((x) => names[i - 1].includes(x) && names[i - 2].includes(x)) : []));
    });
  });

  test("a marathon in 25 weeks holds at least eight different sessions past beginner, six for one", () => {
    for (const { label, config, plan } of plans.filter((p) => p.config.raceDistance === "marathon" && p.plan.weeks.length > 20)) {
      const names = new Set(plan.weeks.filter((w) => w.phase !== "recovery").flatMap((w) => w.sessions.filter(isRun).map(stepOf)));
      expect(names.size, label).toBeGreaterThanOrEqual(config.runnerLevel === "beginner" ? 6 : 8);
    }
  });

  test("light weeks and the taper stay as they were, and a week holds one varied easy run at most", () => {
    every((plan) => plan.weeks.flatMap((w) => {
      const varied = w.sessions.filter((s) => s.standsFor);
      // Strides stay in the taper of whoever aims at a time, and one light week may hold the test of the VMA
      if (w.isRecoveryWeek) return varied.filter((s) => s.workoutId !== "ASS-001" && !(s.workoutId === "END-036" && plan.config.raceDistance === "5K" && plan.config.trainingGoal !== "finish" && plan.config.runnerLevel !== "beginner"));
      if (w.phase === "taper") return varied.filter((s, i) => i > 0 || s.workoutId !== "END-036" || plan.config.trainingGoal === "finish" || plan.config.runnerLevel === "beginner");
      return varied.filter((s) => s.standsFor === EASY_RUN).slice(1);
    }));
  });

  test("strides and hills never come the day before a hard session or the long run", () => {
    every((plan) => plan.weeks.flatMap((w) => w.sessions.filter((s) => s.standsFor === EASY_RUN
      && w.sessions.some((x) => (x.isKeySession || x.sessionType === "long_run") && x.dayOfWeek === s.dayOfWeek + 1))));
  });

  test("what is shown lasts what is announced, with every repetition of the form", () => {
    every((plan) => plan.weeks.flatMap((w) => w.sessions.filter((s) => {
      if (!s.standsFor) return false;
      if (s.isKeySession && !/^FAR-01[789]$/.test(s.workoutId) && !s.scaledRepetitions) return true;
      return Math.abs(getStructuredWorkoutDurationSeconds(planSessionWorkout(byId.get(s.workoutId)!, s)) / 60 - s.estimatedDurationMin) > 1.5;
    }).map((s) => [w.weekNumber, stepOf(s), s.estimatedDurationMin, getStructuredWorkoutDurationSeconds(planSessionWorkout(byId.get(s.workoutId)!, s)) / 60])));
  });

  test("without a pace, a form is run by feel like the step it stands for", () => {
    for (const { label, config, plan } of plans) if (!config.vma) for (const s of plan.weeks.flatMap((w) => w.sessions)) {
      if (s.standsFor && s.isKeySession) expect(s.paceNotes, `${label} ${stepOf(s)}`).toBeUndefined();
    }
  });

  test("a saved plan remembers the step behind the session", () => {
    const { plan } = plans.find((p) => p.label.startsWith("marathon 25 intermediate 4d time"))!;
    const steps = (p: TrainingPlan) => p.weeks.map((w) => w.sessions.map((s) => s.standsFor));
    expect(steps(normalizeStoredPlan(JSON.parse(JSON.stringify(plan)))!)).toEqual(steps(plan));
  });
});

describe("after a break", () => {
  test("a pain leaves neither hills nor strides in the weeks back, and the steps go on from the last one run", () => {
    const { plan } = plans.find((p) => p.label.startsWith("marathon 25 intermediate 4d time"))!;
    const monday = isoDateOnly(getPlanMonday(plan));
    const from = addDaysToDate(monday, 9 * 7);
    const { updatedPlan, returns } = proposeAdaptation(plan, { reason: "rest", kind: "pain", from, to: addDaysToDate(from, 9) }, from);
    expect(returns.length).toBeGreaterThan(0);
    for (const w of updatedPlan.weeks) for (const s of w.sessions) {
      const date = addDaysToDate(monday, (w.weekNumber - 1) * 7 + s.dayOfWeek);
      if (returns.some((r) => date >= r.from && date <= r.to)) expect([EASY_RUN, LONG_RUN].includes(s.standsFor ?? ""), `S${w.weekNumber} ${s.workoutId}`).toBe(false);
    }
  });
});
