import { getPrebuiltBySlug } from "@/data/prebuilt-plans";
import type { Difficulty } from "@/types";
import type { PhaseRange, PlanPurpose, PlanWeek } from "@/types/plan";
import { isoDayOfWeek } from "@/lib/planDates";
import { getPhaseForWeek } from "./phases";

/**
 * A made-to-measure start for someone who hardly runs. The volume model cannot
 * go below its weekly floor: declaring 0 km gave 12 km and 41 minutes in a row
 * the first week. Below that floor the plan takes the steps of From Zero to 30
 * Minutes instead, on the days and over the weeks the runner chose.
 */

/** Three outings a week: one more would put two of them on consecutive days. */
export const WALK_RUN_SESSIONS = 3;

/** Minutes of running a week at each step one can enter at (a test holds them to the catalogue). */
export const WALK_RUN_WEEKLY_MIN = [24, 36, 42, 54, 60, 72];

/** Weeks from the first step to thirty minutes in a row. */
export const WALK_RUN_STEPS = 10;

/** The steps of someone who ran before: 1, 2, 4, 8, 12, then 30 minutes in a row. */
export const RETURN_STEPS = [0, 2, 4, 6, 7, 9];

/** What the last step amounts to a week: the usual plan takes over from there. */
export const WALK_RUN_DONE_KM = 12;

/** A runner starting out covers a kilometre in about eight minutes. */
const MIN_PER_KM = 8;

/** Someone who already runs this far in one go has no need of walking breaks. */
const LONG_ENOUGH_KM = 3;

interface Start {
  runnerLevel?: Difficulty;
  planPurpose?: PlanPurpose;
  currentWeeklyKm?: number;
  currentLongRunKm?: number;
}

/**
 * The step (from 0) a runner enters at, or null when the usual generator suits
 * them. A race asks for it at the beginner level only: the others start from
 * 15 km a week, and coming back from nothing is what the return plan is for.
 */
export function walkRunEntry({ planPurpose = "race", runnerLevel, currentWeeklyKm, currentLongRunKm }: Start): number | null {
  if (currentWeeklyKm === undefined || planPurpose === "base_building") return null;
  if (planPurpose === "race" && runnerLevel !== "beginner") return null;
  if ((currentLongRunKm ?? 0) >= LONG_ENOUGH_KM) return null;
  const step = WALK_RUN_WEEKLY_MIN.findIndex((min) => min >= currentWeeklyKm * MIN_PER_KM);
  return step === -1 ? null : step;
}

/** After an injury, or above the beginner level, the body has done this before. */
export const usedToRun = ({ planPurpose = "race", runnerLevel }: Start): boolean =>
  planPurpose === "return_from_injury" || (planPurpose === "beginner_start" && runnerLevel !== "beginner");

/**
 * The weeks from that step on. A long plan repeats steps, a short one stops
 * before the thirty minutes: it never climbs faster than a step a week.
 */
export function buildWalkRunWeeks(
  entry: number,
  config: Start & { longRunDay: number; startDate?: string },
  totalWeeks: number,
  phases: PhaseRange[],
  labelOf: (weekNumber: number) => Partial<PlanWeek>,
): PlanWeek[] {
  const steps = getPrebuiltBySlug("zero-a-30-minutes")!.weeks.filter((_, step) => step >= entry && (!usedToRun(config) || RETURN_STEPS.includes(step)));
  const days = [0, 2, 4].map((gap) => (config.longRunDay + gap) % 7).sort((a, b) => a - b);
  const firstDay = config.startDate ? isoDayOfWeek(config.startDate) : 0;

  const weeks = Array.from({ length: totalWeeks }, (_, w): PlanWeek => {
    const step = steps[Math.floor(w * Math.min(1, steps.length / totalWeeks))];
    const sessions = structuredClone(step.sessions)
      .map((s, i) => ({ ...s, dayOfWeek: days[i] }))
      // Nothing before the day the plan starts
      .filter((s) => w > 0 || s.dayOfWeek >= firstDay);
    return {
      weekNumber: w + 1,
      phase: getPhaseForWeek(w + 1, phases),
      isRecoveryWeek: false,
      volumePercent: 0,
      sessions,
      targetKm: sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0),
      ...labelOf(w + 1),
    };
  });

  const peak = Math.max(...weeks.map((w) => w.targetKm ?? 0));
  return weeks.map((w) => ({ ...w, volumePercent: Math.round(((w.targetKm ?? 0) / peak) * 100) }));
}
