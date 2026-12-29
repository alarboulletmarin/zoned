import type { Difficulty } from "@/types";
import type { AssistedPlanConfig, PlanSession, PlanWeek } from "@/types/plan";
import { EASY_RUN } from "./constants";
import { LONG_RUN, MOST_OF_LONG, type Program, stepOf } from "./progressions";
import { DOWNHILL, TEST_NOTES, isTrailDistance } from "./sessionBuilder";
import { BOUNDS, LEGS } from "./strengthIntegration";

/**
 * The same plan, without the same session every week.
 *
 * A step comes back up to three weeks in a row, and a marathon plan of 25 weeks
 * held three to seven different sessions in all. Once the weeks are written, some
 * of them take another form with the same effort: as many minutes at the same
 * intensity, cut differently. The length, the distance and the load of the
 * session stay, so nothing the plan is built on moves. `standsFor` keeps the step
 * behind it, for whatever follows the progression afterwards.
 */

/**
 * What a step can turn into the second and the third time it comes back. Never
 * for less than nine tenths of its effort, except behind the step itself: a
 * lighter form only comes once the step has been run twice.
 */
export const SAME_EFFORT: Record<string, string[]> = {
  "FAR-017": ["HIL-008 x6"],
  "FAR-018": ["HIL-008 x8"],
  "FAR-019": ["HIL-008 x10"],
  // Minutes at threshold: 16, 24, 32, 40, 48
  "THR-002 x2": ["THR-022 x4"],
  "THR-002 x3": ["THR-022 x6"],
  "THR-002 x4": ["THR-022 x8", "THR-023 x3"],
  "THR-002 x5": ["THR-023 x4", "THR-022 x10"],
  "THR-002 x6": ["THR-023 x5", "THR-022 x12"],
  "THR-023 x3": ["THR-002 x4"],
  // Minutes at speed: 8, 10, 12
  "VMA-006 x8": ["VMA-013 x4", "VMA-001 x8"],
  "VMA-006 x10": ["VMA-013 x5", "VMA-001 x10"],
  "VMA-006 x12": ["VMA-013 x6", "VMA-001 x12"],
  "VMA-013 x6": ["VMA-006 x12"],
  // Minutes at the pace of the race
  "RP-017 x3": ["RP-031 x2"],
  "RP-017 x4": ["RP-017 x4", "RP-031 x2"],
  "RP-017 x6": ["RP-032 x6"],
  "RP-017 x5": ["RP-031 x3"],
  "RP-031 x3": ["RP-017 x5"],
  // When these minutes come back, the recovery is shorter
  "RP-031 x4": ["RP-032 x7"],
  "RP-018 x3": ["RP-025 x2"],
  "RP-018 x4": ["THR-022 x5", "RP-018 x4", "RP-025 x2"],
  "RP-018 x5": ["RP-025 x3"],
  "RP-018 x6": ["RP-025 x4"],
  "RP-025 x3": ["RP-033 x5"],
  "RP-025 x4": ["RP-033 x6"],
  "RP-024 x2": ["RP-026 x2"],
  "RP-024 x3": ["RP-024 x3", "RP-026 x2"],
  "RP-024 x4": ["RP-026 x3"],
  "RP-026 x3": ["RP-030 x2"],
  "RP-026 x4": ["RP-024 x5"],
  "RP-030 x3": ["RP-030 x3", "RP-026 x4"],
  "RP-027 x3": ["RP-028 x2"],
  "RP-029 x2": ["RP-027 x4"],
  "RP-029 x3": ["RP-028 x4"],
  // Minutes uphill
  "TRL-002 x6": ["HIL-002 x6"],
  "TRL-002 x8": ["HIL-002 x8"],
  "TRL-002 x10": ["HIL-002 x10"],
  // Every fast minute of a trail plan was uphill: these are on the flat, and rest the calves
  "TRL-002 x12": ["VMA-006 x12"],
  "TRL-003 x4": ["TRL-004 x2"],
  "TRL-003 x5": ["TRL-004 x2"],
  "TRL-003 x6": ["TRL-004 x3"],
  "TRL-004 x3": ["TRL-019 x2"],
  "TRL-004 x4": ["TRL-019 x3"],
  "TRL-019 x2": ["TRL-004 x3"],
  "TRL-019 x3": ["TRL-004 x4"],
  "TRL-019 x4": ["TRL-004 x5"],
  // A beginner's gentle hills give way to pick-ups on the flat
  "HIL-008 x6": ["FAR-017"],
  "HIL-008 x8": ["FAR-018"],
  "HIL-008 x10": ["FAR-010 x10"],
  "HIL-008 x12": ["FAR-019"],
};

const STRIDES = "END-036";
/** On the road, one week in two and never the long run: hills everywhere put a runner off her plan */
const HILLY_RUN = "END-004";
const FASTER_FINISH = "LR-018";
/** Below this an easy run has no room for anything else */
const LEAST_FOR_MORE_MIN = 30, LEAST_BEFORE_RACE_MIN = 25;
/** The faster end grows with the run: past two hours it would be a hard session */
const FASTER_FINISH_MIN = [70, 120];
/** A beginner runs easy, and only easy, for this many weeks */
const BEGINNER_EASY_WEEKS = 6;

/** Short relaxed descents inside an easy run: the thighs learn to go down before the race asks it of them */
const DESCENTS = "TRL-021";
/** How many weeks of a trail plan have some, and how many descents each time */
const DESCENTS_OF = (level: Difficulty) => (level === "beginner" ? { weeks: 2, step: `${DESCENTS} x4`, more: `${DESCENTS} x4` } : { weeks: 4, step: `${DESCENTS} x6`, more: `${DESCENTS} x8` });
/** The last ones, in days before the race */
const DESCENTS_UNTIL = 21;

/** Null when the session asks for more than the level of the runner */
type Build = (step: string, slotType: "key_quality" | "easy" | "long_run", dayOfWeek: number) => PlanSession | null;
type Config = Partial<AssistedPlanConfig>;

const isTrailPlan = ({ planPurpose = "race", raceDistance = "10K", practice }: Config) =>
  (planPurpose === "base_building" ? practice !== undefined && practice !== "road" : isTrailDistance(raceDistance));
/** Two plans that are simple on purpose */
const staysSimple = ({ planPurpose }: Config) => planPurpose === "return_from_injury" || planPurpose === "beginner_start";
/** The taper and the weeks around a race keep to what the runner knows */
const isFull = (week: PlanWeek, i: number, weeks: PlanWeek[]) =>
  !week.isRecoveryWeek && week.phase !== "taper" && !week.intermediateRace && i < weeks.length - 1;
const hillMinutes = (week: PlanWeek) => Math.max(0, ...week.sessions.filter((s) => s.isKeySession && s.sessionType !== "long_run").map((s) => s.estimatedDurationMin));
/** In the weeks of the biggest hill session, the other runs of a trail plan stay flat */
const biggestHills = (weeks: PlanWeek[]) => Math.max(1, ...weeks.filter(isFull).map(hillMinutes));

/**
 * Trail plans only, before the strength takes its days. From the middle of the
 * base on, in weeks spread over the plan, never the day before a harder run:
 * when every easy run is one, the last moves to the free day before it.
 */
export function placeDescents(weeks: PlanWeek[], config: Config, build: Build): PlanSession[] {
  if (staysSimple(config) || !isTrailPlan(config)) return [];
  const { weeks: most, step, more } = DESCENTS_OF(config.runnerLevel ?? "beginner");
  const biggest = biggestHills(weeks);
  // Reached week after week, the biggest hill session is the last of them, or half the plan would have no descent
  const peakOfHills = weeks.map((w, i) => isFull(w, i, weeks) && hillMinutes(w) >= biggest).lastIndexOf(true);
  const middleOfBase = Math.floor(weeks.filter((w) => w.phase === "base").length / 2);
  const race = weeks.at(-1)?.sessions.find((s) => s.workoutId === "__race_day__")?.dayOfWeek;
  const lastDay = race === undefined ? Infinity : (weeks.length - 1) * 7 + race - DESCENTS_UNTIL;
  const on = (i: number, day: number) => (weeks[i + Math.floor(day / 7)]?.sessions ?? []).filter((s) => s.dayOfWeek === day % 7);
  const isFree = (i: number, day: number) => !on(i, day + 1).some((s) => s.isKeySession || s.sessionType === "long_run");
  const suited = weeks.flatMap((week, i) => {
    if (i < middleOfBase || !isFull(week, i, weeks) || i === peakOfHills) return [];
    const easy = week.sessions.filter((s) => s.workoutId === EASY_RUN && s.estimatedDurationMin >= LEAST_FOR_MORE_MIN && i * 7 + s.dayOfWeek <= lastDay).reverse();
    const run = easy.find((s) => isFree(i, s.dayOfWeek));
    if (run) return [{ week, run, day: run.dayOfWeek }];
    const moved = easy.find((s) => s.dayOfWeek > 0 && on(i, s.dayOfWeek - 1).length === 0);
    return moved ? [{ week, run: moved, day: moved.dayOfWeek - 1 }] : [];
  });
  // Spread from the first week to the last, one week in two at most
  const count = Math.min(most, suited.length, Math.max(2, Math.ceil(suited.length / 2)));
  return Array.from({ length: count }, (_, k) => suited[Math.round((k * (suited.length - 1)) / Math.max(1, count - 1))]).flatMap(({ week, run, day }, k) => {
    const form = swap(run, k < count / 2 ? step : more, "easy", build);
    if (form === run) return [];
    const descents = { ...form, ...DOWNHILL, dayOfWeek: day };
    week.sessions = week.sessions.map((s) => (s === run ? descents : s)).sort((a, b) => a.dayOfWeek - b.dayOfWeek);
    return [descents];
  });
}

/**
 * Whoever aims at a time and knows neither a VMA nor a pace trains by effort.
 * Six minutes in a light week, before the weeks at race pace, give the number
 * the app needs to write every pace that follows. It stands for an easy run:
 * after a break, it is one again.
 */
export function placeTest(weeks: PlanWeek[], { runnerLevel = "beginner", trainingGoal, vma, targetPaceMinKm }: Config, build: Build): void {
  if (runnerLevel === "beginner" || trainingGoal === "finish" || vma || targetPaceMinKm || weeks.length < 12) return;
  const isHard = (s: PlanSession) => s.isKeySession || s.sessionType === "long_run";
  const week = weeks.filter((w, i) => w.isRecoveryWeek && !w.intermediateRace && i >= 3 && i < weeks.length * 0.45)[0];
  const run = week?.sessions.find((s) => s.workoutId === EASY_RUN && s.dayOfWeek >= 2 && !week.sessions.some((x) => x !== s && (x.dayOfWeek === s.dayOfWeek || (isHard(x) && x.dayOfWeek === s.dayOfWeek + 1))));
  const test = run && build(VMA_TEST, "key_quality", run.dayOfWeek);
  const longest = Math.max(0, ...(week?.sessions ?? []).filter((s) => s.sessionType === "long_run").map((s) => s.estimatedDurationMin));
  if (week && test && test.estimatedDurationMin <= longest * MOST_OF_LONG) week.sessions = week.sessions.map((s) => (s === run ? { ...test, isKeySession: false, paceNotes: undefined, ...TEST_NOTES, standsFor: EASY_RUN } : s));
}

const VMA_TEST = "ASS-001";
function swap(s: PlanSession, step: string, slotType: Parameters<Build>[1], build: Build): PlanSession {
  const other = build(step, slotType, s.dayOfWeek);
  if (!other) return s;
  const { workoutId, sessionType, scaledRepetitions, notes, notesEn, notesIt, notesEs, notesDe } = other;
  // Twenty seconds of a relaxed stride have no pace to hold
  const paceNotes = slotType === "easy" ? other.paceNotes?.filter((n) => n.zone === "E") : other.paceNotes;
  // At race pace a longer form keeps its own length: squeezed into the other one, it gave up its warm-up
  const size = step.startsWith("RP-") && other.estimatedDurationMin > s.estimatedDurationMin
    ? { estimatedDurationMin: other.estimatedDurationMin, targetDurationMin: other.targetDurationMin, targetDistanceKm: other.targetDistanceKm, loadScore: other.loadScore } : {};
  return { ...s, ...size, workoutId, sessionType, scaledRepetitions, paceNotes, notes, notesEn, notesIt, notesEs, notesDe, standsFor: stepOf(s) };
}

export function varyWritten(
  weeks: PlanWeek[],
  config: Config,
  { second, long }: Program,
  build: Build,
): void {
  if (staysSimple(config)) return;
  const { runnerLevel = "beginner" } = config;
  const isTrail = isTrailPlan(config);
  const biggest = isTrail ? biggestHills(weeks) : Infinity;

  const times = new Map<string, number>();
  let full = 0;
  weeks.forEach((week, i) => {
    if (!isFull(week, i, weeks)) {
      if (i === weeks.length - 1) {
        const awake = pickBeforeRace(week, config);
        if (awake) week.sessions = week.sessions.map((s) => (s === awake ? swap(s, STRIDES, "easy", build) : s));
        return;
      }
      // The taper has fewer hard sessions: a few strides keep the legs awake for whoever aims at a time
      // Nor does a 5K let a whole light week go by at one pace
      const strides = (i === weeks.length - 2 || (week.isRecoveryWeek && week.phase !== "recovery" && config.raceDistance === "5K")) && config.trainingGoal !== "finish" && runnerLevel !== "beginner" ? pickEasy(week, runnerLevel, full) : undefined;
      if (strides) week.sessions = week.sessions.map((s) => (s === strides ? swap(s, STRIDES, "easy", build) : s));
      return;
    }
    full++;
    const staysFlat = hillMinutes(week) >= biggest;
    week.sessions = week.sessions.map((s) => {
      const forms = s.isKeySession && s.sessionType !== "long_run" ? SAME_EFFORT[stepOf(s)] : undefined;
      if (!forms) return s;
      const all = [s, ...forms.flatMap((step) => {
        if (step === stepOf(s)) return [s];
        const form = swap(s, step, "key_quality", build);
        return form === s ? [] : [form];
      })];
      const nth = times.get(stepOf(s)) ?? 0;
      times.set(stepOf(s), nth + 1);
      return all[nth % all.length];
    });

    const longRun = week.sessions.find((s) => s.sessionType === "long_run");
    const hasBlocks = (w?: PlanWeek) => !!w?.sessions.some((s) => s.sessionType === "long_run" && s.scaledRepetitions);
    // A faster end makes the long run a hard session: it counts as one
    const hasRoomForHard = week.sessions.filter((s) => s.isKeySession).length < (second || long ? 2 : 1);
    if (longRun?.workoutId === LONG_RUN && !isTrail && runnerLevel !== "beginner" && !hasBlocks(weeks[i - 1]) && !hasBlocks(weeks[i + 1])) {
      const min = longRun.estimatedDurationMin;
      if (full % 2 === 0 && week.phase !== "base" && hasRoomForHard && min >= FASTER_FINISH_MIN[0] && min <= FASTER_FINISH_MIN[1]) {
        week.sessions = week.sessions.map((s) => (s === longRun ? swap(s, FASTER_FINISH, "long_run", build) : s));
      }
    }

    if (week.sessions.some((s) => s.workoutId === DESCENTS) || (staysFlat && full % 2 === 0)) return;
    const easy = pickEasy(week, runnerLevel, full);
    if (easy) week.sessions = week.sessions.map((s) => (s === easy ? swap(s, full % 2 ? STRIDES : HILLY_RUN, "easy", build) : s));
  });
}

/** Two to four days before the race, when race week has nothing fast, or for a 5K: a few strides in an easy run */
function pickBeforeRace(week: PlanWeek, { runnerLevel = "beginner", trainingGoal, raceDistance }: Config): PlanSession | undefined {
  const race = week.sessions.find((s) => s.workoutId === "__race_day__")?.dayOfWeek;
  const hard = week.sessions.filter((s) => s.isKeySession && s.workoutId !== "__race_day__");
  if (race === undefined || runnerLevel === "beginner" || trainingGoal === "finish" || (hard.length > 0 && raceDistance !== "5K")) return undefined;
  return week.sessions.filter((s) => s.workoutId === EASY_RUN && s.estimatedDurationMin >= LEAST_BEFORE_RACE_MIN && race - s.dayOfWeek >= 2 && race - s.dayOfWeek <= 4
    && !hard.some((x) => Math.abs(x.dayOfWeek - s.dayOfWeek) <= 1)).at(-1);
}

/** Strides and hills keep away from the days whose strength works the legs */
const WORKS_THE_LEGS = new Set([LEGS, BOUNDS]);

/** One easy run of the week, never the day before a harder one. A beginner has one or the other */
function pickEasy(week: PlanWeek, level: Difficulty, full: number): PlanSession | undefined {
  const isHard = (s: PlanSession) => s.isKeySession || s.sessionType === "long_run";
  if (level === "beginner" && (full <= BEGINNER_EASY_WEEKS || week.sessions.some((s) => s.isKeySession))) return undefined;
  const easy = week.sessions.filter((s) => s.workoutId === EASY_RUN && s.estimatedDurationMin >= LEAST_FOR_MORE_MIN
    && !week.sessions.some((x) => WORKS_THE_LEGS.has(x.workoutId) && x.dayOfWeek === s.dayOfWeek));
  return easy.reverse().find((s) => !week.sessions.some((x) => isHard(x) && (x.dayOfWeek - s.dayOfWeek + 7) % 7 === 1));
}
