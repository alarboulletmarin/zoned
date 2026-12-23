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
/** Two long runs this long have a shorter one between them, as in the published novice marathons */
export const LONG_LONG_RUN_MIN = 165;

/** The first harder sessions: 6 x 30 s, 6 x 1 min, 8 x 1 min */
const PICK_UPS = ["FAR-017", "FAR-018", "FAR-019"];

/**
 * The harder sessions of each race, in order. A step is a session of the
 * catalogue, and " x4" the times it repeats its effort when that is what grows.
 */
type Steps = Partial<Record<RaceDistance, string[]>>;

/** Whoever wants to finish keeps to the pick-ups, or gets to know a half's pace late */
const TO_FINISH: Steps = {
  "5K": PICK_UPS,
  "10K": PICK_UPS,
  semi: ["FAR-017", "FAR-018", "RP-024 x2", "RP-024 x3"], // times 8 min at half marathon pace
  marathon: PICK_UPS, // run at the pace of the long runs: there is no other one to learn
};

/** Whoever aims at a given time needs its pace early, and a little more of it each time */
const FOR_A_TIME: Steps = {
  "5K": ["FAR-017", "RP-017 x3", "RP-017 x4", "RP-017 x5", "RP-031 x3", "RP-031 x4"], // times 3, then 5 min
  "10K": ["FAR-017", "RP-018 x3", "RP-018 x4", "RP-025 x3", "RP-025 x4"], // times 5, then 8 min
  semi: ["FAR-017", "RP-024 x2", "RP-024 x3", "RP-026 x3", "RP-026 x4", "RP-030 x3"], // times 8, 10, then 15 min
  marathon: ["FAR-017", "RP-027 x2", "RP-027 x3", "RP-029 x2", "RP-028 x3", "RP-029 x3"], // times 10, 20, 15, then 20 min
};

const idOf = (step: string) => step.split(" x")[0];

const stepSlot = (step: string, dayOfWeek: number): WeekSlot =>
  ({ dayOfWeek, slotType: "key_quality", sessionTypes: ["fartlek"], workoutId: idOf(step), repetitions: Number(step.split(" x")[1]) || undefined });

/** The step a session of the plan stands for */
export const stepOf = (s: PlanSession): string => s.scaledRepetitions ? `${s.workoutId} x${s.scaledRepetitions}` : s.workoutId;

type Goal = Partial<Pick<AssistedPlanConfig, "trainingGoal" | "targetPaceMinKm">>;

/** "A time" is the form's default: without the time itself there is no pace to prepare */
const aimsAtTime = ({ trainingGoal, targetPaceMinKm }: Goal): boolean => trainingGoal !== "finish" && !!targetPaceMinKm;

/**
 * The steps of this plan, or null when it is not a road beginner's. Without a
 * race there is no pace to learn. Coming back from an injury follows its own
 * rules.
 */
export function writtenSteps(
  { planPurpose = "race", practice = "road", runnerLevel, raceDistance, ...goal }: Partial<AssistedPlanConfig>,
): string[] | null {
  if (runnerLevel !== "beginner" || planPurpose === "return_from_injury") return null;
  if (planPurpose !== "race") return practice === "road" ? PICK_UPS : null;
  return (raceDistance && (aimsAtTime(goal) ? FOR_A_TIME : TO_FINISH)[raceDistance]) ?? null;
}

/** Race pace once more in race week, two short blocks, for whoever has run at it to aim at a time */
export function paceReminder(placed: Map<number, string>, goal: Goal, dayOfWeek: number): WeekSlot | null {
  const atRacePace = aimsAtTime(goal) && [...placed.values()].find((step) => step.startsWith("RP-"));
  return atRacePace ? stepSlot(`${idOf(atRacePace)} x2`, dayOfWeek) : null;
}

/**
 * Weeks of taper, race week included, where it differs from the shared table: at
 * under twenty kilometres a week, whoever wants to finish a 10K builds up to the
 * last week but one.
 */
export const writtenTaperWeeks = (raceDistance: RaceDistance, goal: Goal): number | undefined =>
  raceDistance === "10K" && !aimsAtTime(goal) ? 1 : undefined;

/**
 * Share of the week the long run may take. The published novice plans give it
 * 53 % for a 10K and 50 % for a marathon; a 5K does not need as much.
 */
export const WRITTEN_LONG_RUN_SHARE: Partial<Record<RaceDistance, number>> = { "10K": 0.5, semi: 0.5, marathon: 0.5 };

/** The first two weeks are easy running only, one when there is a pace to learn */
export const firstStepWeek = (goal: Goal): number => (aimsAtTime(goal) ? 2 : 3);
/** A step comes back this many weeks at most, a longer plan opens on more easy weeks */
const MAX_WEEKS_PER_STEP = 3;
/** Whoever runs this far at a time opens a plan too short for every step at race pace */
const NO_PICK_UPS_FROM_KM = 5;

/**
 * The step of each week that has one. A long plan repeats steps and a short one
 * stops before the last: never two steps up in a week, never one left out, save
 * the pick-ups that open a race for a time. The taper goes back down. A 5K tapers
 * over race week alone, so its last step can be new ten days before the race.
 */
export function placeSteps(
  steps: string[],
  volumes: WeekVolume[],
  phases: PhaseRange[],
  raceWeeks: number[] = [],
  firstWeek = 3,
  kmPerRun = 0,
): Map<number, string> {
  const placed = new Map<number, string>();
  const isTaper = (v: WeekVolume) => getPhaseForWeek(v.weekNumber, phases) === "taper";
  const weeks = volumes
    .filter((v) => !v.isRecoveryWeek && !isTaper(v) && v.weekNumber >= firstWeek && !raceWeeks.includes(v.weekNumber))
    .slice(-steps.length * MAX_WEEKS_PER_STEP);
  if (weeks.length === 0) return placed;
  const skipPickUps = weeks.length < steps.length && steps[1].startsWith("RP-") && kmPerRun >= NO_PICK_UPS_FROM_KM;
  const first = skipPickUps ? 1 : 0;
  const count = steps.length - first;
  const stepAt = (i: number) => first + Math.floor((i * count) / Math.max(count, weeks.length));
  weeks.forEach((v, i) => placed.set(v.weekNumber, steps[stepAt(i)]));
  const reached = stepAt(weeks.length - 1);
  const down = Math.floor(steps.length / 3);
  volumes.filter(isTaper).slice(0, -1)
    .forEach((v, i) => placed.set(v.weekNumber, steps[Math.max(first, reached - down * (i + 1))]));
  return placed;
}

/** Without a word on the runner's longest run, the first one is not half of the week */
export const FIRST_LONG_RUN_SHARE = 0.4;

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
    step ? stepSlot(step, on(stepDay)) : easyRun(stepDay),
    ...easy.map(easyRun),
  ];
  return slots.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
}

const MIN_RUN_MIN = 20;
/** Light, taper and race weeks shorten the easy runs, not below this for whoever runs longer ones */
const LIGHT_RUN_MIN = 25;
const MAX_EASY_MIN = 75;
/** Next to a harder session, an easy run stays well short of the long one */
const EASY_SHARE_OF_LONG = 0.6;
/** The most a full week holds of the biggest one so far, and a light or taper one */
const FULL_WEEK_SHARE = 1.15;
const LIGHT_WEEK_SHARE = 0.8;
const toFive = (minutes: number) => Math.round(minutes / 5) * 5;

function easyFor(minutes: number, easyPace: number): Pick<PlanSession, "estimatedDurationMin" | "targetDurationMin" | "targetDistanceKm" | "loadScore"> {
  return {
    estimatedDurationMin: minutes,
    targetDurationMin: minutes,
    targetDistanceKm: Math.round((minutes / easyPace) * 2) / 2,
    loadScore: computeBlockLoad(minutes, 2),
  };
}

/** The last full week, and how long the easy runs were in the first one */
export interface WeeksBefore {
  easyMin: number;
  weekKm: number;
  longRunKm: number;
}

/**
 * The easy runs share what the long run and the step leave of the week, all the
 * same length. In a full week they do not shrink below those of the first week
 * to make room for a bigger step. When it is still too much, the long run gives
 * way: down to the last one in a full week, to an easy run in a light one.
 */
export function fitWrittenWeek(sessions: PlanSession[], targetKm: number, easyPace: number, isFullWeek: boolean, before?: WeeksBefore): void {
  const longRun = sessions.find((s) => s.workoutId === LONG_RUN)!;
  const easy = sessions.filter((s) => s.workoutId === EASY_RUN);
  const stepKm = sessions.find((s) => s.isKeySession)?.targetDistanceKm ?? 0;
  const minutesOf = (km: number) => Math.max(MIN_RUN_MIN, toFive(km * easyPace));
  const usualMin = before?.easyMin ?? MIN_RUN_MIN;
  const least = isFullWeek ? usualMin : Math.min(usualMin, LIGHT_RUN_MIN);
  const most = Math.min(MAX_EASY_MIN, toFive(minutesOf(longRun.targetDistanceKm!) * (stepKm && before ? EASY_SHARE_OF_LONG : 1)));
  let minutes = Math.max(least, Math.min(toFive((targetKm - stepKm - longRun.targetDistanceKm!) / easy.length * easyPace), most));
  const total = () => stepKm + longRun.targetDistanceKm! + easy.length * easyFor(minutes, easyPace).targetDistanceKm!;
  // Rounded up five times over, a six-day week jumped by a fifth
  while (minutes > least && total() > targetKm * 1.05) minutes -= 5;
  if (before) {
    const tooMuch = total() - before.weekKm * (isFullWeek ? FULL_WEEK_SHARE : LIGHT_WEEK_SHARE);
    const floor = Math.max(isFullWeek ? before.longRunKm : 0, easyFor(minutes, easyPace).targetDistanceKm!);
    if (tooMuch > 0) longRun.targetDistanceKm = Math.min(longRun.targetDistanceKm!, Math.max(floor, Math.floor((longRun.targetDistanceKm! - tooMuch) * 2) / 2));
  }
  longRun.estimatedDurationMin = longRun.targetDurationMin = minutesOf(longRun.targetDistanceKm!);
  if (longRun.estimatedDurationMin > WALK_BREAKS_OVER_MIN) longRun.workoutId = LONG_RUN_WALK;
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
  const minutes = Math.max(Math.min(usual, LIGHT_RUN_MIN), Math.min(share, usual, RACE_WEEK_MAX_SESSION_MIN[raceDistance]));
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
 * the plan's own easy run, a step they took out is made up for at the next one,
 * and a step they cut short is the one before it, as written. `built` holds each
 * step as it was before them.
 */
export function keepWritten(weeks: PlanWeek[], allSteps: string[], placed: Map<number, string>, built: Map<string, PlanSession>): void {
  const steps = allSteps.filter((step) => built.has(step));
  const run = new Set<string>();
  let reached = -1;
  for (const week of weeks) {
    const planned = steps.indexOf(placed.get(week.weekNumber) ?? "");
    let changed = false;
    week.sessions = week.sessions.map((s) => {
      if (s.workoutId.startsWith("__") || s.workoutId === LONG_RUN || s.workoutId === LONG_RUN_WALK) return s;
      // Race week has no step: only the reminder of a pace the runner has met
      if (s.isKeySession && planned < 0 && run.has(s.workoutId)) return s;
      if (!s.isKeySession || planned < 0) {
        changed ||= s.isKeySession;
        return { ...s, workoutId: EASY_RUN, sessionType: "endurance", isKeySession: false, ...((week.intermediateRace || s.isKeySession) && RACE_WEEK_JOG) };
      }
      const cut = s.estimatedDurationMin < built.get(steps[planned])!.estimatedDurationMin;
      const at = Math.max(0, cut ? Math.min(planned - 1, reached) : Math.min(planned, reached + 1));
      reached = Math.max(reached, at);
      const step = at === planned && !cut ? s : { ...built.get(steps[at])!, dayOfWeek: s.dayOfWeek };
      run.add(step.workoutId);
      changed ||= step !== s;
      return step;
    });
    if (changed) week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
  }
}
