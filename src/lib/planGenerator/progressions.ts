import type { AssistedPlanConfig, PhaseRange, PlanSession, PlanWeek, RaceDistance } from "@/types/plan";
import { EASY_RUN } from "./constants";
import { computeBlockLoad } from "./paceEngine";
import { getPhaseForWeek } from "./phases";
import { OPENER_MIN, RACE_WEEK_JOG, RACE_WEEK_MAX_SESSION_MIN } from "./raceWeek";
import { BY_FEEL } from "./sessionBuilder";
import type { WeekVolume } from "./volume";
import type { WeekSlot } from "./weekTemplate";

/**
 * A road beginner's plan is written, not drawn.
 *
 * Elsewhere each slot draws a session from the catalogue. For someone starting
 * out that meant a new name almost every day and no thread from one week to the
 * next: compared blind with a published plan, it came last eight times out of
 * eight. Here the runner meets one easy run, one long run and, once a week at
 * most, a harder session that is the previous one plus a step. The volume, the
 * long run and the taper still come from the shared model.
 */

/** The one long run of these plans, as EASY_RUN is their one easy run */
export const LONG_RUN = "LR-021";
/** The same long run with a minute of walking every ten, to drink and eat as on race day */
export const LONG_RUN_WALK = "LR-022";
/** Beyond this the long run takes the breaks */
const WALK_BREAKS_OVER_MIN = 90;

/** The first harder sessions, whatever the plan: 6 x 30 s, 6 x 1 min, 8 x 1 min */
const PICK_UPS = ["FAR-017", "FAR-018", "FAR-019"];

/** The harder sessions of each race, in order */
const STEPS: Partial<Record<RaceDistance, string[]>> = {
  "5K": [...PICK_UPS, "RP-017"], // 3 x 3 min at 5K pace
  "10K": [...PICK_UPS, "RP-018"], // 3 x 5 min at 10K pace
  semi: [
    ...PICK_UPS.slice(0, 2),
    "RP-024", // 2 x 8 min at half marathon pace
    "RP-025", // 3 x 8 min
    "RP-026", // 3 x 10 min
  ],
  marathon: [
    ...PICK_UPS.slice(0, 2),
    "RP-027", // 2 x 10 min at marathon pace
    "RP-028", // 2 x 15 min
    "RP-029", // 2 x 20 min
  ],
};

/**
 * The steps of this plan, or null when it is not a road beginner's. Whoever only
 * wants to finish stops one short; without a race there is no pace to learn.
 * Coming back from an injury follows its own rules.
 */
export function writtenSteps(
  { planPurpose = "race", practice = "road", runnerLevel, trainingGoal, raceDistance }: Partial<AssistedPlanConfig>,
): string[] | null {
  if (runnerLevel !== "beginner" || planPurpose === "return_from_injury") return null;
  if (planPurpose !== "race") return practice === "road" ? PICK_UPS : null;
  const steps = raceDistance && STEPS[raceDistance];
  if (!steps) return null;
  return trainingGoal === "finish" ? steps.slice(0, -1) : steps;
}

/**
 * Weeks of taper, race week included, where it differs from the shared table: at
 * under twenty kilometres a week the 10K builds up to its last week but one.
 */
export const WRITTEN_TAPER_WEEKS: Partial<Record<RaceDistance, number>> = { "10K": 1 };

/**
 * Share of the week the long run may take. The published novice plans give it
 * 53 % for a 10K and 50 % for a marathon; a 5K does not need as much.
 */
export const WRITTEN_LONG_RUN_SHARE: Partial<Record<RaceDistance, number>> = { "10K": 0.5, semi: 0.5, marathon: 0.5 };

/** The first two weeks are easy running only */
const FIRST_STEP_WEEK = 3;
/** A step comes back this many weeks at most, a longer plan opens on more easy weeks */
const MAX_WEEKS_PER_STEP = 3;

/**
 * The step of each week that has one. A long plan repeats steps and a short one
 * stops before the last: never two steps up in a week, never one left out. The
 * taper goes back down. A 5K or 10K tapers over race week alone, so its last step
 * can be new ten days before the race.
 */
export function placeSteps(
  steps: string[],
  volumes: WeekVolume[],
  phases: PhaseRange[],
  raceWeeks: number[] = [],
  firstWeek = 1,
): Map<number, string> {
  const placed = new Map<number, string>();
  const isTaper = (v: WeekVolume) => getPhaseForWeek(v.weekNumber, phases) === "taper";
  const weeks = volumes
    .filter((v) => !v.isRecoveryWeek && !isTaper(v) && v.weekNumber >= Math.max(FIRST_STEP_WEEK, firstWeek) && !raceWeeks.includes(v.weekNumber))
    .slice(-steps.length * MAX_WEEKS_PER_STEP);
  if (weeks.length === 0) return placed;
  const stepAt = (i: number) => Math.floor((i * steps.length) / Math.max(steps.length, weeks.length));
  weeks.forEach((v, i) => placed.set(v.weekNumber, steps[stepAt(i)]));
  const reached = stepAt(weeks.length - 1);
  volumes.filter(isTaper).slice(0, -1)
    .forEach((v, i) => placed.set(v.weekNumber, steps[Math.max(0, reached - 1 - i)]));
  return placed;
}

/** Running days counted from the long run: rest the next day, room around the step. */
const RUN_DAYS: Record<number, { easy: number[]; step: number }> = {
  3: { easy: [2], step: 4 },
  4: { easy: [2, 5], step: 3 },
  5: { easy: [2, 4, 6], step: 3 },
  6: { easy: [2, 4, 5, 6], step: 3 },
  7: { easy: [1, 2, 4, 5, 6], step: 3 },
};

export function writtenWeek(daysPerWeek: number, longRunDay: number, step?: string): WeekSlot[] {
  const { easy, step: stepDay } = RUN_DAYS[daysPerWeek] ?? RUN_DAYS[4];
  const on = (gap: number) => (longRunDay + gap) % 7;
  const easyRun = (gap: number): WeekSlot => ({ dayOfWeek: on(gap), slotType: "easy", sessionTypes: ["endurance"], workoutId: EASY_RUN });
  const slots: WeekSlot[] = [
    { dayOfWeek: longRunDay, slotType: "long_run", sessionTypes: ["long_run"], workoutId: LONG_RUN },
    step ? { dayOfWeek: on(stepDay), slotType: "key_quality", sessionTypes: ["fartlek"], workoutId: step } : easyRun(stepDay),
    ...easy.map(easyRun),
  ];
  return slots.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
}

const MIN_RUN_MIN = 20;
const MAX_EASY_MIN = 75;
const toFive = (minutes: number) => Math.round(minutes / 5) * 5;

function easyFor(minutes: number, easyPace: number): Pick<PlanSession, "estimatedDurationMin" | "targetDurationMin" | "targetDistanceKm" | "loadScore"> {
  return {
    estimatedDurationMin: minutes,
    targetDurationMin: minutes,
    targetDistanceKm: Math.round((minutes / easyPace) * 2) / 2,
    loadScore: computeBlockLoad(minutes, 2),
  };
}

/** The easy runs share what the long run and the step leave of the week, all the same length. */
export function fitWrittenWeek(sessions: PlanSession[], targetKm: number, easyPace: number): void {
  const longRun = sessions.find((s) => s.workoutId === LONG_RUN)!;
  longRun.estimatedDurationMin = longRun.targetDurationMin = Math.max(MIN_RUN_MIN, toFive(longRun.estimatedDurationMin));
  if (longRun.estimatedDurationMin > WALK_BREAKS_OVER_MIN) longRun.workoutId = LONG_RUN_WALK;
  const easy = sessions.filter((s) => s.workoutId === EASY_RUN);
  const taken = sessions.filter((s) => s.workoutId !== EASY_RUN).reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0);
  // Rounded up five times over, a six-day week jumped by a fifth: past 5 % of its target it rounds down.
  const share = (targetKm - taken) / easy.length * easyPace;
  const over = (toFive(share) - share) * easy.length / easyPace > targetKm * 0.05;
  const minutes = Math.max(MIN_RUN_MIN, Math.min(over ? toFive(share) - 5 : toFive(share), MAX_EASY_MIN, longRun.estimatedDurationMin));
  for (const s of easy) Object.assign(s, easyFor(minutes, easyPace));
  for (const s of sessions) if (PICK_UPS.includes(s.workoutId)) Object.assign(s, BY_FEEL);
}

/**
 * The runs of race week: the same easy run, none longer than the week before,
 * a short one last and two days of rest after the last long run and before the
 * race when the calendar allows.
 */
export function writtenRaceWeek(
  { daysPerWeek, longRunDay }: Pick<AssistedPlanConfig, "daysPerWeek" | "longRunDay">,
  raceDistance: RaceDistance,
  raceDay: number,
  targetKm: number,
  easyPace: number,
  before: PlanWeek | undefined,
): PlanSession[] {
  const free = [0, 1, 2, 3, 4].filter((d) => d <= raceDay - 2 && d + 7 - longRunDay >= 2);
  const count = Math.min(daysPerWeek - 1, 3, free.length);
  const usual = before?.sessions.find((s) => s.workoutId === EASY_RUN)?.estimatedDurationMin ?? OPENER_MIN;
  const share = toFive((targetKm * easyPace - OPENER_MIN) / Math.max(1, count - 1));
  const minutes = Math.max(MIN_RUN_MIN, Math.min(share, usual, RACE_WEEK_MAX_SESSION_MIN[raceDistance]));
  return Array.from({ length: count }, (_, i) => ({
    dayOfWeek: free[Math.floor((i * (free.length - 1)) / Math.max(1, count - 1))],
    workoutId: EASY_RUN,
    sessionType: "endurance",
    isKeySession: false,
    ...easyFor(i === count - 1 ? Math.min(OPENER_MIN, minutes) : minutes, easyPace),
    ...RACE_WEEK_JOG,
  }));
}

/**
 * Tune-up races are laid over every plan alike. The jogs they bring in become
 * the plan's own easy run, and a step they took out is made up for at the next
 * one. `built` holds each step as it was before them.
 */
export function keepWritten(weeks: PlanWeek[], steps: string[], built: Map<string, PlanSession>): void {
  let reached = -1;
  for (const week of weeks) {
    let caughtUp = false;
    week.sessions = week.sessions.map((s) => {
      if (s.workoutId.startsWith("__") || s.workoutId === LONG_RUN || s.workoutId === LONG_RUN_WALK) return s;
      const step = steps.indexOf(s.workoutId);
      if (step < 0) return { ...s, workoutId: EASY_RUN, sessionType: "endurance", ...(week.intermediateRace && RACE_WEEK_JOG) };
      caughtUp ||= step > reached + 1;
      reached = Math.max(reached, Math.min(step, reached + 1));
      return step > reached ? { ...built.get(steps[reached])!, dayOfWeek: s.dayOfWeek } : s;
    });
    if (caughtUp) week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
  }
}
