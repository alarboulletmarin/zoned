import type { Difficulty } from "@/types";
import type { AssistedPlanConfig, PlanSession, PlanWeek } from "@/types/plan";
import { EASY_RUN } from "./constants";
import { LONG_RUN, type Program, stepOf } from "./progressions";
import { isTrailDistance } from "./sessionBuilder";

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
  "FAR-018": ["FAR-010 x8", "HIL-008 x8"],
  "FAR-019": ["HIL-008 x10", "FAR-010 x10"],
  // Minutes at threshold: 16, 24, 32, 40, 48
  "THR-002 x2": ["THR-022 x4"],
  "THR-002 x3": ["THR-022 x6"],
  "THR-002 x4": ["THR-022 x8", "THR-023 x3"],
  "THR-002 x5": ["THR-023 x4", "THR-022 x10"],
  "THR-002 x6": ["THR-023 x5", "THR-022 x12"],
  // Minutes at speed: 8, 10, 12
  "VMA-006 x8": ["VMA-013 x4", "VMA-001 x8"],
  "VMA-006 x10": ["VMA-013 x5", "VMA-001 x10"],
  "VMA-006 x12": ["VMA-013 x6", "VMA-001 x12"],
  // Minutes at the pace of the race
  "RP-017 x3": ["RP-031 x2"],
  "RP-017 x4": ["RP-017 x4", "RP-031 x2"],
  "RP-017 x6": ["RP-017 x6", "RP-031 x3"],
  "RP-017 x5": ["RP-031 x3"],
  "RP-031 x3": ["RP-017 x5"],
  "RP-031 x4": ["RP-017 x6"],
  "RP-018 x3": ["RP-025 x2"],
  "RP-018 x4": ["THR-022 x5", "RP-018 x4", "RP-025 x2"],
  "RP-018 x5": ["RP-025 x3"],
  "RP-018 x6": ["RP-025 x4"],
  "RP-025 x3": ["RP-018 x5"],
  "RP-025 x4": ["RP-018 x6"],
  "RP-024 x2": ["RP-026 x2"],
  "RP-024 x3": ["THR-022 x6", "RP-024 x3", "RP-026 x2"],
  "RP-024 x4": ["RP-026 x3"],
  "RP-026 x3": ["RP-030 x2"],
  "RP-026 x4": ["RP-024 x5"],
  "RP-030 x3": ["RP-030 x3", "RP-026 x4"],
  "RP-027 x2": ["RP-027 x2", "RP-028 x1"],
  "RP-027 x3": ["RP-028 x2"],
  "RP-029 x2": ["RP-027 x4"],
  "RP-029 x3": ["RP-028 x4"],
  // Minutes uphill
  "TRL-002 x6": ["HIL-002 x6"],
  "TRL-002 x8": ["HIL-002 x8"],
  "TRL-002 x10": ["HIL-002 x10"],
  "TRL-002 x12": ["HIL-002 x12"],
  "TRL-003 x4": ["TRL-004 x2", "TRL-002 x10"],
  "TRL-003 x5": ["TRL-004 x2", "TRL-002 x12"],
  "TRL-003 x6": ["TRL-004 x3"],
  "TRL-004 x3": ["TRL-019 x2"],
  "TRL-004 x4": ["TRL-019 x3"],
  "TRL-019 x2": ["TRL-003 x6"],
  "TRL-019 x3": ["TRL-004 x4", "TRL-003 x8"],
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
const LEAST_FOR_MORE_MIN = 30;
/** The faster end grows with the run: past two hours it would be a hard session */
const FASTER_FINISH_MIN = [70, 120];
/** A beginner runs easy, and only easy, for this many weeks */
const BEGINNER_EASY_WEEKS = 6;

export function varyWritten(
  weeks: PlanWeek[],
  { runnerLevel = "beginner", planPurpose = "race", raceDistance = "10K", practice }: Partial<AssistedPlanConfig>,
  { second, long }: Program,
  /** Null when the session asks for more than the level of the runner */
  build: (step: string, slotType: "key_quality" | "easy" | "long_run", dayOfWeek: number) => PlanSession | null,
): void {
  // Two plans that are simple on purpose
  if (planPurpose === "return_from_injury" || planPurpose === "beginner_start") return;
  const isTrail = planPurpose === "base_building" ? practice !== undefined && practice !== "road" : isTrailDistance(raceDistance);
  const swap = (s: PlanSession, step: string, slotType: "key_quality" | "easy" | "long_run"): PlanSession => {
    const other = build(step, slotType, s.dayOfWeek);
    if (!other) return s;
    const { workoutId, sessionType, scaledRepetitions, notes, notesEn, notesIt, notesEs, notesDe } = other;
    // Twenty seconds of a relaxed stride have no pace to hold
    const paceNotes = slotType === "easy" ? other.paceNotes?.filter((n) => n.zone === "E") : other.paceNotes;
    return { ...s, workoutId, sessionType, scaledRepetitions, paceNotes, notes, notesEn, notesIt, notesEs, notesDe, standsFor: stepOf(s) };
  };

  const times = new Map<string, number>();
  let full = 0;
  weeks.forEach((week, i) => {
    const isLast = i === weeks.length - 1;
    const isFull = !week.isRecoveryWeek && week.phase !== "taper" && !week.intermediateRace && !isLast;
    // The taper and the weeks around a race keep to what the runner knows
    if (!isFull) return;
    full++;
    week.sessions = week.sessions.map((s) => {
      const forms = s.isKeySession && s.sessionType !== "long_run" ? SAME_EFFORT[stepOf(s)] : undefined;
      if (!forms) return s;
      const all = [s, ...forms.flatMap((step) => {
        if (step === stepOf(s)) return [s];
        const form = swap(s, step, "key_quality");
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
        week.sessions = week.sessions.map((s) => (s === longRun ? swap(s, FASTER_FINISH, "long_run") : s));
      }
    }

    const easy = pickEasy(week, runnerLevel, full);
    if (easy) week.sessions = week.sessions.map((s) => (s === easy ? swap(s, full % 2 ? STRIDES : HILLY_RUN, "easy") : s));
  });
}

/** One easy run of the week, never the day before a harder one. A beginner has one or the other */
function pickEasy(week: PlanWeek, level: Difficulty, full: number): PlanSession | undefined {
  const isHard = (s: PlanSession) => s.isKeySession || s.sessionType === "long_run";
  if (level === "beginner" && (full <= BEGINNER_EASY_WEEKS || week.sessions.some((s) => s.isKeySession))) return undefined;
  const easy = week.sessions.filter((s) => s.workoutId === EASY_RUN && s.estimatedDurationMin >= LEAST_FOR_MORE_MIN);
  return easy.reverse().find((s) => !week.sessions.some((x) => isHard(x) && (x.dayOfWeek - s.dayOfWeek + 7) % 7 === 1));
}
