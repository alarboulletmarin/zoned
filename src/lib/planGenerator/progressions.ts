import type { Difficulty } from "@/types";
import type { AssistedPlanConfig, PhaseRange, PlanSession, PlanWeek, RaceDistance } from "@/types/plan";
import { EASY_RUN, LEVEL_TYPICAL_WEEKLY_KM } from "./constants";
import { computeBlockLoad } from "./paceEngine";
import { getPhaseForWeek } from "./phases";
import { OPENER_MIN, RACE_WEEK_JOG, RACE_WEEK_MAX_SESSION_MIN } from "./raceWeek";
import { BY_EFFORT_ALONE, BY_FEEL, isTrailDistance } from "./sessionBuilder";
import type { WeekVolume } from "./volume";
import type { WeekSlot } from "./weekTemplate";

/**
 * Every plan is written, not drawn.
 *
 * Each slot used to draw a session from the catalogue. That meant a new name
 * almost every day and no thread from one week to the next: compared blind with
 * a published plan, it came last eight times out of eight. Here the runner
 * meets one easy run, one long run and a harder session that is the previous
 * one plus a step. The volume, the long run and the taper still come from the
 * shared model.
 */

/** The one long run of these plans, as EASY_RUN is their one easy run */
export const LONG_RUN = "LR-021";
/** The same long run with a minute of walking every ten, to drink and eat as on race day */
export const LONG_RUN_WALK = "LR-022";
/** On trails it goes over the hills, and the steep ones are walked */
const TRAIL_LONG_RUN = "SL-006";
/** The same for a beginner: run the flat and the gentle descents, walk the climbs */
const FIRST_TRAIL_LONG_RUN = "TRL-012";
/** Beyond this the long run takes the breaks */
const WALK_BREAKS_OVER_MIN = 90;
/** Two long runs this long have a shorter one between them, as in the published novice marathons */
export const LONG_LONG_RUN_MIN = 165;
const MARATHON_PACE_LONG_RUNS = ["LR-023 x2", "LR-023 x3", "LR-023 x4"]; // times 15 min
/** From 40 km a week, the blocks grow to 25 min: a three-hour marathon is not learnt a quarter of an hour at a time. The long runs of the elite are too short for three */
const LONGER_MARATHON_PACE_LONG_RUNS = ["LR-023 x2", "LR-024 x2", "LR-024 x3"];
const blockMinutes = (step: string) => (idOf(step) === "LR-024" ? 25 : 15);
const blockCount = (step: string) => Number(step.split(" x")[1]);
/** What such a run lasts with its easy start, its easy end and the breaks */
const minutesWithBlocks = (step: string) => 45 + (blockMinutes(step) + 5) * blockCount(step);
/** The same work on a weekday, in blocks of ten minutes: easier legs, less of it */
const weekdayBlocks = (step: string) => Math.min(4, Math.round((blockMinutes(step) * blockCount(step)) / 15));
/** Its easy start and end may give up ten minutes, its blocks none */
const SHORTER_EASY_ENDS = 10;
export const hasRoomFor = (step: string, minutes: number) => minutes >= minutesWithBlocks(step) - SHORTER_EASY_ENDS;
/** The same pace on a weekday, in the taper and in race week */
const MARATHON_PACE = "RP-027";

/** The first harder sessions: 6 x 30 s, 6 x 1 min, 8 x 1 min */
const PICK_UPS = ["FAR-017", "FAR-018", "FAR-019"];

/**
 * The harder sessions of each race, in order. A step is a session of the
 * catalogue, and " x4" the times it repeats its effort when that is what grows.
 */
type RoadDistance = Exclude<RaceDistance, "trail_short" | "trail" | "ultra">;
type Steps = Record<RoadDistance, string[]>;

/** What grows from week to week in a written plan */
export interface Program {
  /** The harder day of the week */
  main: string[];
  /** How many of its first steps a short plan may do without */
  intro: number;
  /** A second harder day, short and fast */
  second?: string[];
  /** What the second day becomes once race pace has entered the long runs, in the weeks whose long run is easy */
  between?: string[];
  /** Blocks at race pace inside every other long run, which is shorter for it */
  long?: string[];
  /** The harder day follows a day without running */
  onFreshLegs?: boolean;
  /** The one harder session of the taper, when it is not an earlier step */
  taper?: string;
  /** Its long run, when it is not the one of the road */
  longRun?: string;
  /** Performing runs this many steps further from the first week: more weeks at the biggest ones, none above them */
  ahead?: number;
}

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

/** Someone who runs 20 to 40 km a week: longer blocks, and more of them */
const INTERMEDIATE_TO_FINISH: Steps = {
  "5K": ["FAR-018", "FAR-019", "THR-002 x2", "THR-002 x3"], // times 8 min at threshold
  "10K": ["FAR-018", "FAR-019", "THR-002 x2", "THR-002 x3"],
  semi: ["FAR-018", "FAR-019", "RP-024 x2", "RP-024 x3"],
  marathon: ["FAR-018", "FAR-019", "RP-027 x2", "RP-027 x3"], // times 10 min at marathon pace
};
const FAST_MINUTES = ["FAR-018", "VMA-006 x8", "VMA-006 x10"]; // times 1 min
const INTERMEDIATE_FOR_A_TIME: Steps = {
  "5K": ["RP-017 x4", "RP-017 x5", "RP-031 x3", "RP-031 x4"], // times 3, then 5 min: five would be the whole race
  "10K": ["RP-018 x3", "RP-018 x4", "RP-018 x5", "RP-025 x3", "RP-025 x4"], // times 5, then 8 min
  semi: ["RP-024 x3", "RP-024 x4", "RP-026 x4", "RP-030 x3"], // times 8, 10, then 15 min
  marathon: ["FAR-018", "THR-002 x2", "THR-002 x3", "THR-002 x4"],
};
/** Someone who runs 40 km a week or more: the same sessions, met further on */
const ADVANCED_TO_FINISH = ["THR-002 x2", "THR-002 x3", "THR-002 x4"];
/** A 5K wants both: longer blocks at threshold, and minutes faster than the race */
const THRESHOLD_AND_SPEED = ["THR-002 x2", "VMA-006 x8", "THR-002 x3", "VMA-006 x10"];
const LONGER_FAST_MINUTES = ["VMA-006 x8", "VMA-006 x10", "VMA-006 x12"];
const ADVANCED: Steps = {
  "5K": ["RP-017 x4", "RP-017 x5", "RP-017 x6", "RP-031 x4"],
  "10K": ["RP-018 x4", "RP-018 x5", "RP-025 x3", "RP-025 x4"],
  semi: ["RP-024 x3", "RP-024 x4", "RP-026 x4", "RP-030 x3"],
  marathon: ["THR-002 x2", "THR-002 x3", "THR-002 x4", "THR-002 x5"],
};
const ELITE: Steps = {
  "5K": ["RP-017 x5", "RP-017 x6", "RP-031 x4"],
  "10K": ["RP-018 x5", "RP-018 x6", "RP-025 x4"],
  semi: ["RP-024 x4", "RP-026 x4", "RP-030 x3"],
  marathon: ["THR-002 x3", "THR-002 x4", "THR-002 x5", "THR-002 x6"],
};
/** Without a race there is no pace to learn: minutes at speed, then longer blocks at threshold */
const TO_BUILD_A_BASE: Record<PastBeginner, string[]> = {
  intermediate: ["FAR-018", "VMA-006 x8", "THR-002 x2", "THR-002 x3"],
  advanced: ["THR-002 x2", "THR-002 x3", "THR-002 x4"],
  elite: ["THR-002 x3", "THR-002 x4", "THR-002 x5"],
};
/**
 * On trails nothing is learnt at a pace: a minute uphill, then climbs that last
 * longer, 3, 8, then 10 min. The published plans do the same, whatever the goal.
 * A beginner keeps to short gentle hills, the long run holds the climbing.
 */
const SHORT_HILLS = ["TRL-002 x8", "TRL-002 x10", "TRL-002 x12"];
const FIRST_HILLS = ["FAR-017", "HIL-008 x6", "HIL-008 x8", "HIL-008 x10", "HIL-008 x12"]; // times 60 m
const CLIMBS: Record<PastBeginner, string[]> = {
  intermediate: ["TRL-003 x4", "TRL-003 x5", "TRL-019 x2", "TRL-019 x3"],
  advanced: ["TRL-003 x5", "TRL-003 x6", "TRL-004 x3", "TRL-004 x4"],
  elite: ["TRL-003 x6", "TRL-004 x3", "TRL-004 x4"],
};
/** Beyond 30 km the climbs of the race last longer still */
const LONG_CLIMBS: Partial<Record<Difficulty, string[]>> = { advanced: ["TRL-019 x3"], elite: ["TRL-019 x4"] };
/** The week before a trail race, the long run is no longer than this */
export const LAST_TRAIL_LONG_RUN_MIN = 90;
function trailProgram(level: Difficulty, isLong: boolean, hasRoomForTwo: boolean): Program {
  if (level === "beginner") return { main: FIRST_HILLS, intro: 0, taper: FIRST_HILLS[1], longRun: FIRST_TRAIL_LONG_RUN };
  const climbs = [...CLIMBS[level], ...(isLong ? LONG_CLIMBS[level] ?? [] : [])];
  return hasRoomForTwo
    ? { main: climbs, intro: 1, second: SHORT_HILLS, taper: SHORT_HILLS[0], longRun: TRAIL_LONG_RUN }
    : { main: ["TRL-002 x6", SHORT_HILLS[0], ...climbs], intro: 1, taper: SHORT_HILLS[0], longRun: TRAIL_LONG_RUN };
}
/** A time is prepared with two harder days from this many runs a week, and only when they are not short ones */
const TWO_HARD_DAYS_FROM = 5;
/** What an intermediate runs at a time, on average: below it, neither two harder days, nor a start at race pace, nor the sessions of the levels above */
const INTERMEDIATE_KM_PER_RUN = 7;

const idOf = (step: string) => step.split(" x")[0];

export const stepSlot = (step: string, dayOfWeek: number): WeekSlot =>
  ({ dayOfWeek, slotType: "key_quality", workoutId: idOf(step), repetitions: Number(step.split(" x")[1]) || undefined });

/** The step a session of the plan stands for */
export const stepOf = (s: PlanSession): string => s.scaledRepetitions ? `${s.workoutId} x${s.scaledRepetitions}` : s.workoutId;

type Goal = Partial<Pick<AssistedPlanConfig, "runnerLevel" | "trainingGoal" | "targetPaceMinKm">>;

/** "A time" is the form's default: without the time itself a beginner has no pace to prepare */
const aimsAtTime = ({ runnerLevel = "beginner", trainingGoal, targetPaceMinKm }: Goal): boolean =>
  trainingGoal !== "finish" && (runnerLevel !== "beginner" || !!targetPaceMinKm);

/**
 * What this plan is made of. Coming back from
 * an injury is easy running at every level, with the pick-ups of a beginner
 * after four weeks.
 */
export function writtenProgram(config: Partial<AssistedPlanConfig>): Program {
  const isPerforming = config.trainingGoal === "compete" && (config.planPurpose ?? "race") === "race" && (config.runnerLevel ?? "intermediate") !== "beginner";
  return { ...baseProgram(config), ...(isPerforming && { ahead: 1 }) };
}

function baseProgram(
  { planPurpose = "race", practice = "road", raceDistance = "10K", daysPerWeek = 4, currentWeeklyKm, currentLongRunKm = Infinity, ...goal }: Partial<AssistedPlanConfig>,
): Program {
  const timed = aimsAtTime(goal);
  // The longest pick-ups would outlast the long run, and leave the easy runs nothing to grow with
  if (planPurpose === "return_from_injury") return { main: PICK_UPS.slice(0, 2), intro: 0, onFreshLegs: true };
  if (planPurpose === "beginner_start") return { main: PICK_UPS, intro: 0 };
  const isBase = planPurpose === "base_building";
  const isTrail = isBase ? practice !== "road" : isTrailDistance(raceDistance);
  const { runnerLevel = "intermediate" } = goal;
  if (runnerLevel === "beginner") {
    if (isTrail) return trailProgram("beginner", !isBase && raceDistance !== "trail_short", false);
    if (isBase) return { main: PICK_UPS, intro: 0 };
    return { main: (timed ? FOR_A_TIME : TO_FINISH)[raceDistance as RoadDistance], intro: timed ? 1 : 0 };
  }
  // Without the week, the longest run says it: nobody averages more than that
  const kmPerRun = currentWeeklyKm !== undefined ? currentWeeklyKm / daysPerWeek
    : Math.min(LEVEL_TYPICAL_WEEKLY_KM[runnerLevel] / daysPerWeek, currentLongRunKm);
  const runsFar = kmPerRun >= INTERMEDIATE_KM_PER_RUN;
  const hasRoomForTwo = daysPerWeek >= TWO_HARD_DAYS_FROM && runsFar;
  // A fast runner who runs little these days comes back through the sessions of an intermediate
  const level = runsFar ? runnerLevel : "intermediate";
  if (isTrail) return trailProgram(level, !isBase && raceDistance !== "trail_short", hasRoomForTwo);
  if (isBase) {
    const main = TO_BUILD_A_BASE[level];
    if (!hasRoomForTwo) return { main, intro: 0 };
    // The minutes at speed then have a day of their own
    return { main: main.filter((step) => step.startsWith("THR-")), intro: 1, second: level === "intermediate" ? FAST_MINUTES : LONGER_FAST_MINUTES };
  }
  if (level !== "intermediate") {
    const main = (level === "elite" ? ELITE : ADVANCED)[raceDistance as RoadDistance];
    if (!timed) return { main: ADVANCED_TO_FINISH, intro: 0 };
    const long = raceDistance === "marathon" ? LONGER_MARATHON_PACE_LONG_RUNS.slice(0, level === "elite" ? 2 : 3) : undefined;
    if (hasRoomForTwo) return { main, intro: 1, second: raceDistance === "5K" ? THRESHOLD_AND_SPEED : LONGER_FAST_MINUTES, between: long && ["RP-027 x2", "RP-027 x3"], long };
    return long ? { main, intro: 1, long } : { main: ["VMA-006 x8", "VMA-006 x10", ...main], intro: 2 };
  }
  const main = (timed ? INTERMEDIATE_FOR_A_TIME : INTERMEDIATE_TO_FINISH)[raceDistance as RoadDistance];
  if (!timed) return { main, intro: 0 };
  if (raceDistance === "marathon") return { main, intro: 1, long: MARATHON_PACE_LONG_RUNS };
  return hasRoomForTwo
    ? { main, intro: 1, second: FAST_MINUTES }
    : { main: ["FAR-018", "VMA-006 x8", ...main], intro: 3 };
}

/** Race pace once more in race week, two short blocks, for whoever has run at it to aim at a time */
export function paceReminder(placed: Placed, goal: Goal, dayOfWeek: number): WeekSlot | null {
  if (!aimsAtTime(goal)) return null;
  const atRacePace = [...placed.main.values()].find((step) => step.startsWith("RP-")) ?? (placed.long.size > 0 ? MARATHON_PACE : undefined);
  return atRacePace ? stepSlot(`${idOf(atRacePace)} x2`, dayOfWeek) : null;
}

/**
 * Weeks of taper, race week included, where it differs from the shared table: at
 * under twenty kilometres a week, whoever wants to finish a 10K builds up to the
 * last week but one. From 40 km a week, the biggest week does not come right
 * before the week of a 5K.
 */
export const writtenTaperWeeks = (raceDistance: RaceDistance, goal: Goal): number | undefined =>
  raceDistance === "10K" && goal.runnerLevel === "beginner" && !aimsAtTime(goal) ? 1
    : raceDistance === "5K" && (goal.runnerLevel === "advanced" || goal.runnerLevel === "elite") ? 2 : undefined;

/**
 * Share of the week the long run may take. The published novice plans give it
 * 53 % for a 10K and 50 % for a marathon; a 5K does not need as much.
 */
export const WRITTEN_LONG_RUN_SHARE: Partial<Record<RaceDistance, number>> = { "10K": 0.5, semi: 0.5, marathon: 0.5 };

/**
 * Whoever already runs 30 km a week does not need all the shared model would
 * give: the week never doubles (the published plans go from 39 to 71 km for a
 * marathon), and only a marathon asks for more than two hours in a row.
 */
type PastBeginner = Exclude<Difficulty, "beginner">;
const MAX_GROWTH: Record<PastBeginner, { marathon: number; other: number }> = {
  intermediate: { marathon: 1.85, other: 1.5 },
  advanced: { marathon: 1.6, other: 1.3 },
  elite: { marathon: 1.45, other: 1.3 },
};
export const maxGrowthOf = (level: PastBeginner, raceDistance: RaceDistance): number =>
  MAX_GROWTH[level][raceDistance === "marathon" || raceDistance === "trail" || raceDistance === "ultra" ? "marathon" : "other"];
/** The faster the runner, the less time the same long run takes */
export const LONG_RUN_MIN_OF: Record<PastBeginner, Partial<Record<RaceDistance, number>>> = {
  intermediate: { "5K": 80, "10K": 95, semi: 120, trail_short: 150 },
  advanced: { "5K": 90, "10K": 100, semi: 125, marathon: 170 },
  elite: { "5K": 90, "10K": 100, semi: 120, marathon: 155 },
};
export const writtenLongRunShare = (raceDistance: RaceDistance, daysPerWeek: number): number =>
  (raceDistance === "marathon" || isTrailDistance(raceDistance) || daysPerWeek <= 4 ? 0.5 : 0.45);
/** The long run that holds blocks at race pace: shorter than the longest one so far, with room for four blocks and no more */
export const racePaceLongRunKm = (longestKm: number, easyPace: number): number =>
  Math.min(longestKm * 0.85, 140 / easyPace);

/** A beginner's first two weeks are easy running only, one when there is a pace to learn */
export const firstStepWeek = (goal: Goal): number => (goal.runnerLevel !== "beginner" || aimsAtTime(goal) ? 2 : 3);
/** A step comes back this many weeks at most, a longer plan opens on more easy weeks */
const MAX_WEEKS_PER_STEP = 3;
/** Whoever runs this far at a time opens a plan too short for every step at race pace */
const introFromKm = (level: Difficulty) => (level === "beginner" ? 5 : INTERMEDIATE_KM_PER_RUN);

/**
 * The step of each week that has one. A long plan repeats steps and a short one
 * stops before the last: never two steps up in a week, never one left out, save
 * the first ones of a race for a time (`intro`). The taper goes back down. A 5K
 * tapers over race week alone, so its last step can be new ten days before the race.
 */
export function placeSteps(
  steps: string[],
  volumes: WeekVolume[],
  phases: PhaseRange[],
  weeksWithout: number[] = [],
  firstWeek = 3,
  intro = 0,
  ahead = 0,
  opensAhead = true,
): Map<number, string> {
  const placed = new Map<number, string>();
  const isTaper = (v: WeekVolume) => getPhaseForWeek(v.weekNumber, phases) === "taper";
  const weeks = volumes
    .filter((v) => !v.isRecoveryWeek && !isTaper(v) && v.weekNumber >= firstWeek && !weeksWithout.includes(v.weekNumber))
    .slice(-steps.length * MAX_WEEKS_PER_STEP);
  if (weeks.length === 0) return placed;
  const first = Math.max(0, Math.min(intro, steps.length - weeks.length));
  const count = steps.length - first;
  const evenly = (i: number) => first + Math.floor((i * count) / Math.max(count, weeks.length));
  // Opening on a bigger step is for who runs far enough at a time, in a plan with room for every step. The others get there on the way, one step a week
  const stepAt = (i: number) => Math.min(steps.length - 1, evenly(i) + ahead, opensAhead && weeks.length >= steps.length ? Infinity : first + i);
  weeks.forEach((v, i) => placed.set(v.weekNumber, steps[stepAt(i)]));
  const reached = stepAt(weeks.length - 1);
  const down = Math.floor(steps.length / 3);
  volumes.filter(isTaper).slice(0, -1)
    .forEach((v, i) => placed.set(v.weekNumber, steps[Math.max(first, reached - down * (i + 1))]));
  return placed;
}

/** The step of each week, for each thing that grows */
export type Placed = Record<"main" | "second" | "long", Map<number, string>>;

/**
 * Race pace goes inside a long run that a longer one follows, all easy, the week
 * after: it is shorter for it, and the only harder session of its week. The last
 * weeks of the plan are the ones used, as long as the run has room for the blocks.
 */
export function placeProgram(
  { main, intro, second, between: midweek = [], long = [], taper: easier, ahead }: Program,
  volumes: WeekVolume[],
  phases: PhaseRange[],
  raceWeeks: number[] = [],
  { runnerLevel = "beginner", kmPerRun = 0, firstWeek = 3 }: { runnerLevel?: Difficulty; kmPerRun?: number; firstWeek?: number } = {},
  longRunMinutes: (week: number) => number = () => Infinity,
): Placed {
  const beforeTaper = volumes.filter((v) => getPhaseForWeek(v.weekNumber, phases) !== "taper");
  const isFull = (week: number) => beforeTaper.some((v) => v.weekNumber === week && !v.isRecoveryWeek) && !raceWeeks.includes(week);
  // Two weeks after a half marathon (its own week and the next one are both listed), blocks are fine again
  const justRaced = (week: number) => raceWeeks.includes(week - 1) && !raceWeeks.includes(week - 2);
  const between: number[] = [];
  for (let week = beforeTaper.length - 1; week > 1 && between.length < long.length; week--) {
    if (isFull(week) && isFull(week + 1) && between[0] !== week + 1 && !justRaced(week)) between.unshift(week);
  }
  const inLongRuns = new Map<number, string>();
  let next = 0;
  for (const week of between) {
    const fits = (step?: string) => !!step && minutesWithBlocks(step) <= longRunMinutes(week);
    const step = fits(long[next]) ? long[next++] : fits(long[next - 1]) ? long[next - 1] : undefined;
    if (step) inLongRuns.set(week, step);
  }
  // Plans too short for every step end on one more, two weeks before the race.
  // The levels above run at that pace on that day whatever the length, as the published ones do.
  const taper = volumes.slice(beforeTaper.length, -1).map((v) => v.weekNumber);
  const lastOnes = next === 0 || taper.length < 2 ? []
    : runnerLevel === "intermediate" ? long.slice(next, next + 1) : long.slice(0, next + 1).reverse();
  const inTaper = lastOnes.find((step) => minutesWithBlocks(step) <= toFive(longRunMinutes(taper[0])));
  if (inTaper) inLongRuns.set(taper[0], inTaper);
  const runsFar = kmPerRun >= introFromKm(runnerLevel);
  const steps = placeSteps(main, volumes, phases, [...raceWeeks, ...inLongRuns.keys()], firstWeek, runsFar ? intro : 0, ahead, runsFar);
  // The taper keeps that pace, on a weekday and a block less each time
  const last = [...inLongRuns.values()].at(-1);
  const blocks = last ? weekdayBlocks(last) : 0;
  if (blocks) taper.forEach((week, i) => steps.set(week, `${MARATHON_PACE} x${Math.max(2, blocks - i)}`));
  if (inTaper) steps.delete(taper[0]);
  if (easier) for (const week of taper) if (steps.has(week)) steps.set(week, easier);
  const firstBlocks = midweek.length > 0 ? Math.min(...inLongRuns.keys()) : Infinity;
  const atRacePace = beforeTaper.map((v) => v.weekNumber).filter((week) => week > firstBlocks && !inLongRuns.has(week));
  const others = beforeTaper.map((v) => v.weekNumber).filter((week) => !atRacePace.includes(week));
  return {
    main: steps,
    second: new Map([
      ...(second ? placeSteps(second, beforeTaper, phases, [...raceWeeks, ...atRacePace], 1, 0, ahead, runsFar) : []),
      // Three weeks after a half marathon the longest run is back: one hard session is enough beside it
      ...placeSteps(midweek, beforeTaper, phases, [...raceWeeks, ...others, ...raceWeeks.filter((w) => raceWeeks.includes(w - 1)).map((w) => w + 2)], 1),
    ]),
    long: inLongRuns,
  };
}

/** The blocks of this week move to the next long run that has some, and so on, or to a weekday in the taper */
export function postponeBlocks({ main, long }: Placed, week: number, isTaper: boolean): void {
  if (isTaper) main.set(week, `${MARATHON_PACE} x${weekdayBlocks(long.get(week)!)}`);
  const later = [...long].filter(([w]) => w >= week);
  long.delete(week);
  later.slice(1).forEach(([w], i) => long.set(w, later[i][1]));
}

/** Without a word on the runner's longest run, the first one is not half of the week */
export const FIRST_LONG_RUN_SHARE = 0.4;

/** Running days counted from the long run: rest the next day, room around the harder ones. */
interface RunDays { easy: number[]; main: number; second?: number }
const RUN_DAYS: Record<number, RunDays> = {
  3: { easy: [2], main: 4 },
  4: { easy: [2, 5], main: 3 },
  5: { easy: [2, 4, 6], main: 3 },
  6: { easy: [2, 4, 5, 6], main: 3 },
  7: { easy: [1, 2, 4, 5, 6], main: 3 },
};
/** Four runs put two of them on consecutive days: after an injury, never the pick-ups second */
const FRESH_LEGS_DAYS: Record<number, RunDays> = { 4: { easy: [2, 3], main: 5 } };
const TWO_HARD_DAYS: Record<number, RunDays> = {
  5: { easy: [3, 6], main: 2, second: 4 },
  6: { easy: [3, 5, 6], main: 2, second: 4 },
  7: { easy: [1, 3, 5, 6], main: 2, second: 4 },
};

export function writtenWeek(program: Program, placed: Placed, weekNumber: number, daysPerWeek: number, longRunDay: number): WeekSlot[] {
  const { easy, main, second } = (program.second && TWO_HARD_DAYS[daysPerWeek]) || (program.onFreshLegs && FRESH_LEGS_DAYS[daysPerWeek]) || RUN_DAYS[daysPerWeek] || RUN_DAYS[4];
  const on = (gap: number) => (longRunDay + gap) % 7;
  const easyRun = (gap: number): WeekSlot => ({ dayOfWeek: on(gap), slotType: "easy", workoutId: EASY_RUN });
  const hard = (step: string | undefined, gap: number) => (step ? stepSlot(step, on(gap)) : easyRun(gap));
  const atRacePace = placed.long.get(weekNumber);
  const slots: WeekSlot[] = [
    { ...(atRacePace ? stepSlot(atRacePace, longRunDay) : { dayOfWeek: longRunDay, workoutId: program.longRun ?? LONG_RUN }), slotType: "long_run" },
    hard(placed.main.get(weekNumber), main),
    ...(second === undefined ? [] : [hard(placed.second.get(weekNumber), second)]),
    ...easy.map(easyRun),
  ];
  return slots.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
}

/** Past the first races, with a small week: there is no room for every step of the program */
export const runsLittle = ({ runnerLevel, currentWeeklyKm, daysPerWeek = 4 }: Partial<AssistedPlanConfig>): boolean =>
  runnerLevel !== "beginner" && currentWeeklyKm !== undefined && currentWeeklyKm / daysPerWeek < INTERMEDIATE_KM_PER_RUN;

/** Less than this of the long run the week was meant to have is another long run. A marathon learns its pace there: it gives nothing up */
const leastOfLongRun = (raceDistance: RaceDistance) => (raceDistance === "marathon" ? 0.95 : 0.9);
/** The harder session left the long run shorter than itself, or well short of what the week was meant to have */
export function crowdsLongRun(sessions: PlanSession[], wantedKm: number, raceDistance: RaceDistance): boolean {
  const longRun = sessions.find((s) => s.sessionType === "long_run")!;
  return longRun.targetDistanceKm! < wantedKm * leastOfLongRun(raceDistance)
    || sessions.some((s) => s.isKeySession && s !== longRun && s.estimatedDurationMin > longRun.estimatedDurationMin);
}

const MIN_RUN_MIN = 20;
/** Light, taper and race weeks shorten the easy runs, not below this for whoever runs longer ones */
const LIGHT_RUN_MIN = 25;
/** They last longer for a beginner, and when there are few of them: they hold most of the week */
const maxEasyMin = (level: Difficulty, easyRuns: number) => (level === "elite" ? 80 : level === "beginner" || level === "advanced" || easyRuns < 2 ? 75 : 60);
/** Next to a harder session, an easy run stays well short of the long one */
const EASY_SHARE_OF_LONG = 0.6;
/** And in any week, an easy run is clearly shorter than the long one */
const MOST_OF_LONG = 0.8;
/** The most a full week holds of the biggest one so far, and a light or taper one */
const fullWeekShare = (level: Difficulty) => (level === "beginner" ? 1.15 : level === "intermediate" ? 1.1 : 1.07);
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
 * From 40 km a week the easy runs give way first, by a fifth at most: a marathon
 * needs its long run more than ten minutes of each of them.
 */
export function fitWrittenWeek(sessions: PlanSession[], targetKm: number, easyPace: number, isFullWeek: boolean, before?: WeeksBefore, level: Difficulty = "beginner", longRunPace = easyPace, longestMin = Infinity): void {
  const longRun = sessions.find((s) => s.sessionType === "long_run")!;
  const wantedKm = longRun.targetDistanceKm!;
  const easy = sessions.filter((s) => s.workoutId === EASY_RUN);
  const stepKm = sessions.reduce((sum, s) => sum + (s.isKeySession ? s.targetDistanceKm! : 0), 0);
  const minutesOf = (km: number) => Math.max(MIN_RUN_MIN, toFive(km * longRunPace));
  const easyFirst = level === "advanced" || level === "elite";
  if (easyFirst && before && isFullWeek) {
    targetKm = Math.min(targetKm, before.weekKm * fullWeekShare(level));
    longRun.targetDistanceKm = Math.min(longRun.targetDistanceKm!, Math.max(before.longRunKm, Math.floor(targetKm) / 2));
  }
  const usualMin = before?.easyMin ?? MIN_RUN_MIN;
  const least = !isFullWeek ? Math.min(usualMin, LIGHT_RUN_MIN) : easyFirst ? Math.max(MIN_RUN_MIN, toFive(usualMin * 0.8)) : usualMin;
  const most = Math.min(maxEasyMin(level, easy.length), Math.max(
    toFive(minutesOf(longRun.targetDistanceKm!) * (stepKm && before ? EASY_SHARE_OF_LONG : 1)),
    easyFirst && isFullWeek ? usualMin : 0,
  ));
  let minutes = Math.max(least, Math.min(toFive((targetKm - stepKm - longRun.targetDistanceKm!) / easy.length * easyPace), most));
  const total = () => stepKm + longRun.targetDistanceKm! + easy.length * easyFor(minutes, easyPace).targetDistanceKm!;
  // Rounded up five times over, a six-day week jumped by a fifth
  while (minutes > least && total() > targetKm * 1.05) minutes -= 5;
  if (before) {
    const tooMuch = total() - before.weekKm * (isFullWeek ? fullWeekShare(level) : LIGHT_WEEK_SHARE);
    const blocksKm = longRun.scaledRepetitions ? (minutesWithBlocks(stepOf(longRun)) - SHORTER_EASY_ENDS) / easyPace : 0;
    const floor = Math.max(isFullWeek ? before.longRunKm : 0, easyFor(minutes, easyPace).targetDistanceKm!, Math.ceil(blocksKm * 2) / 2);
    if (tooMuch > 0) longRun.targetDistanceKm = Math.min(longRun.targetDistanceKm!, Math.max(floor, Math.floor((longRun.targetDistanceKm! - tooMuch) * 2) / 2));
  }
  // The longest run of the week has to feel like it: it takes over what the easy runs give up, up to its own limit
  while (easy.length && minutes > minutesOf(longRun.targetDistanceKm!) * MOST_OF_LONG) {
    const clearKm = Math.ceil((Math.ceil(Math.max(MIN_RUN_MIN, minutes - 5) / MOST_OF_LONG / 5) * 5 / longRunPace) * 2) / 2;
    if (minutes === MIN_RUN_MIN) { longRun.targetDistanceKm = clearKm; break; }
    const spareKm = easy.length * (easyFor(minutes, easyPace).targetDistanceKm! - easyFor(minutes - 5, easyPace).targetDistanceKm!);
    minutes -= 5;
    longRun.targetDistanceKm = Math.max(longRun.targetDistanceKm!, Math.min(longRun.targetDistanceKm! + spareKm, clearKm, Math.max(wantedKm, Math.floor((longestMin / longRunPace) * 2) / 2)));
  }
  longRun.estimatedDurationMin = longRun.targetDurationMin = minutesOf(longRun.targetDistanceKm!);
  if (level === "beginner" && longRun.workoutId === LONG_RUN && longRun.estimatedDurationMin > WALK_BREAKS_OVER_MIN) longRun.workoutId = LONG_RUN_WALK;
  for (const s of easy) Object.assign(s, easyFor(minutes, easyPace));
}

/**
 * Back from an injury, five more minutes on every easy run is more than a
 * tenth of the week: they stayed at twenty minutes for months. They grow one
 * after the other instead, up to the target and below the long run.
 */
export function growOneByOne(sessions: PlanSession[], targetKm: number, easyPace: number): void {
  const longMin = sessions.find((s) => s.sessionType === "long_run")!.estimatedDurationMin;
  let total = sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0);
  for (const s of sessions.filter((s) => s.workoutId === EASY_RUN)) {
    const longer = easyFor(s.estimatedDurationMin + 5, easyPace);
    const grownKm = total + longer.targetDistanceKm! - s.targetDistanceKm!;
    if (grownKm > targetKm || longer.estimatedDurationMin! > longMin) return;
    Object.assign(s, longer);
    total = grownKm;
  }
}

const { steady, steadyBlocks, hour, race, reminder, fast } = BY_EFFORT_ALONE;
const EFFORT_OF: Record<string, typeof steady> = {
  "RP-024": steady, "RP-026": steady, "RP-030": steady, "RP-027": steady, "RP-028": steady, "RP-029": steady,
  "RP-017": race, "RP-018": race, "RP-025": race, "RP-031": race,
  "LR-023": steadyBlocks, "LR-024": steadyBlocks, "THR-002": hour, "THR-022": hour, "THR-023": hour, "VMA-006": fast, "VMA-001": fast, "VMA-013": fast, "TMP-012": steady,
};

/**
 * Pick-ups are always run by feel. So is every harder session of a runner who
 * gave neither a time nor a VMA: the pace of their level is a guess, and a
 * number on the page reads as an order.
 */
export function runByEffort(s: PlanSession, knowsPace: boolean, isRaceWeek = false): PlanSession {
  const effort = PICK_UPS.includes(s.workoutId) || s.workoutId === "FAR-010" ? BY_FEEL : knowsPace ? undefined : EFFORT_OF[s.workoutId];
  return effort ? { ...s, ...(isRaceWeek && effort === race ? reminder : effort) } : s;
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

/** Longest easy run in the three days before a tune-up race, in minutes */
const CLOSE_TO_RACE_MIN = 35;

/**
 * Tune-up races are laid over every plan alike. The jogs they bring in become
 * the plan's own easy run, a step they took out is made up for at the next one,
 * and a step they cut short is the one before it, as written. A long run they
 * cut short is easy all the way. `built` holds each step as it was before them.
 */
export function keepWritten(weeks: PlanWeek[], program: Program, placed: Placed, built: Map<string, PlanSession>, easyPace: number): void {
  const threads = ([[program.main, placed.main], [program.second ?? [], placed.second], [program.between ?? [], placed.second]] as const)
    .map(([steps, at]) => ({ steps: steps.filter((step) => built.has(step)), at, reached: -1 }));
  const inLongRuns = (program.long ?? []).filter((step) => built.has(step));
  let longReached = -1;
  /** The easy run of the last full week, in minutes: a race week never asks for a longer one */
  let usualMin = Infinity;
  const run = new Set<string>();
  for (const week of weeks) {
    const planned = threads.filter((t) => t.at.has(week.weekNumber));
    let changed = false;
    week.sessions = week.sessions.map((s) => {
      if (s.workoutId.startsWith("__")) return s;
      if (s.sessionType === "long_run") {
        const wanted = s.scaledRepetitions ? inLongRuns.indexOf(stepOf(s)) : -1;
        if (wanted < 0) return s;
        const { dayOfWeek, estimatedDurationMin, targetDurationMin, targetDistanceKm, loadScore } = s;
        const at = Math.min(wanted, longReached + 1);
        const cut = !hasRoomFor(inLongRuns[at], estimatedDurationMin);
        if (!cut) run.add(MARATHON_PACE);
        if (!cut) longReached = Math.max(longReached, at);
        return { ...built.get(cut ? LONG_RUN : inLongRuns[at])!, dayOfWeek, estimatedDurationMin, targetDurationMin, targetDistanceKm, loadScore };
      }
      // Race week has no step: only the reminder of a pace the runner has met
      if (s.isKeySession && planned.length === 0 && run.has(s.workoutId)) return s;
      const thread = s.isKeySession
        ? planned.find((t) => t.steps.includes(t.at.get(week.weekNumber)!) && idOf(t.at.get(week.weekNumber)!) === s.workoutId) ?? planned[0] : undefined;
      if (!thread) {
        changed ||= s.isKeySession;
        return { ...s, workoutId: EASY_RUN, sessionType: "endurance", isKeySession: false, ...(s.isKeySession && easyFor(s.estimatedDurationMin, easyPace)), ...((week.intermediateRace || s.isKeySession) && RACE_WEEK_JOG) };
      }
      const { steps, at: placedAt, reached } = thread;
      const wanted = steps.indexOf(placedAt.get(week.weekNumber)!);
      if (wanted < 0) {
        // Marathon pace in the taper: cut short, it is the reminder of race week
        run.add(s.workoutId);
        const reminder = built.get(`${MARATHON_PACE} x2`);
        return reminder && s.estimatedDurationMin < reminder.estimatedDurationMin ? { ...reminder, dayOfWeek: s.dayOfWeek } : s;
      }
      const cut = s.estimatedDurationMin < built.get(steps[wanted])!.estimatedDurationMin;
      const at = Math.max(0, cut ? Math.min(wanted - 1, reached) : Math.min(wanted, reached + 1));
      thread.reached = Math.max(reached, at);
      const step = at === wanted && !cut ? s : { ...built.get(steps[at])!, dayOfWeek: s.dayOfWeek };
      run.add(step.workoutId);
      changed ||= step !== s;
      return step;
    });
    // A race, tune-up or not, may have cut the long run below the easy runs around it.
    // Before a tune-up race they stay as usual, and short in the last three days.
    const race = week.sessions.find((s) => s.workoutId === "__intermediate_race__")?.dayOfWeek;
    const longMin = week.sessions.find((s) => s.sessionType === "long_run")?.estimatedDurationMin ?? Infinity;
    week.sessions = week.sessions.map((s) => {
      if (s.workoutId !== EASY_RUN || s.sessionType === "long_run") return s;
      const isClose = race !== undefined && s.dayOfWeek < race && race - s.dayOfWeek <= 3;
      const most = Math.min(longMin, race === undefined ? Infinity : usualMin, isClose ? CLOSE_TO_RACE_MIN : Infinity);
      if (s.estimatedDurationMin <= most) return s;
      changed = true;
      return { ...s, ...easyFor(most, easyPace) };
    });
    if (race === undefined && !week.isRecoveryWeek && week.phase !== "taper") {
      usualMin = Math.max(0, ...week.sessions.filter((s) => s.workoutId === EASY_RUN).map((s) => s.estimatedDurationMin)) || usualMin;
    }
    if (changed) week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
  }
}
