/**
 * Shared plan utilities.
 *
 * getCurrentWeek parses the date string as local midnight to avoid
 * UTC/local timezone mismatches that could shift the result by one day
 * (and therefore one week) near week boundaries.
 *
 * Both take the reference instant as an optional last argument, the clock by
 * default: a pure caller (planCardModel) passes its own `today` and stays
 * testable without mocking Date.
 */

import type { PlanWeek, TrainingPlan } from "@/types/plan";
import { planWeekOfDate } from "@/lib/planDates";

export function getCurrentWeek(dateStr: string, now: Date = new Date()): number {
  // Parse as local date components to avoid UTC offset issues
  const dateOnly = dateStr.split("T")[0];
  const [y, m, d] = dateOnly.split("-").map(Number);
  const start = new Date(y, m - 1, d);

  // Normalize to Monday of that week (same as PlanViewPage parsedPlanStart)
  const jsDay = start.getDay();
  const offset = jsDay === 0 ? -6 : 1 - jsDay;
  start.setDate(start.getDate() + offset);

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const diffMs = today.getTime() - start.getTime();
  // Math.round absorbs potential DST transitions (±1 h)
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return Math.floor(diffDays / 7) + 1;
}

/**
 * Derived state, never stored: a plan is "ended" once today is past its
 * explicit endDate/raceDate. The generator can place the race beyond
 * startDate + totalWeeks, so the explicit date wins over the week count;
 * plans without dates fall back to the week arithmetic (createdAt-based),
 * matching the progress bar.
 */
export function isPlanEnded(plan: TrainingPlan, now: Date = new Date()): boolean {
  const explicitEnd = plan.config.endDate || plan.config.raceDate;
  if (explicitEnd) {
    // Local-midnight parsing, same reasoning as getCurrentWeek
    const [y, m, d] = explicitEnd.split("T")[0].split("-").map(Number);
    const end = new Date(y, m - 1, d);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return today.getTime() > end.getTime();
  }
  return (
    getCurrentWeek(plan.config.startDate || plan.config.createdAt, now) >
    plan.totalWeeks
  );
}

/** How to run the race, from the notes of race day: what follows its first line, which names it. */
export const raceDayAdvice = (notes: string): string[] => notes.split("\n").slice(1).filter(Boolean);

/** What the notes of a session advise, without what its page already shows: the paces, the repetitions, the size of a long run. */
export const sessionAdvice = (notes: string | undefined, hasPaces: boolean): string[] =>
  (notes ?? "").split("\n").slice(hasPaces ? 1 : 0).filter((line) => line && !/^\d+[ -]\D|\(~\d+ min\)$/.test(line));

/**
 * The day of the goal race. A plan without a race (base building, return from
 * injury, first runs) stores its end date in `config.raceDate`: every screen
 * that names a race asks here.
 */
export function raceDateOf(plan: TrainingPlan): string | undefined {
  const { planPurpose = "race", raceDate } = plan.config;
  return planPurpose === "race" ? raceDate?.split("T")[0] : undefined;
}

/** The week holding the goal race: its marker, else the week of its date. */
export function raceWeekNumber(plan: TrainingPlan): number | null {
  const marked = plan.weeks.find((w) => w.sessions.some((s) => s.workoutId === "__race_day__"));
  if (marked) return marked.weekNumber;
  const { startDate, createdAt } = plan.config;
  const raceDate = raceDateOf(plan);
  return raceDate ? planWeekOfDate(startDate || createdAt, raceDate) : null;
}

/** A recovery week that follows the goal race, see planGenerator/raceRecovery.ts. */
export function isRecoveryAfterRace(plan: TrainingPlan, week: PlanWeek): boolean {
  if (week.phase !== "recovery") return false;
  const raceWeek = raceWeekNumber(plan);
  return raceWeek !== null && week.weekNumber > raceWeek;
}

/** The weeks that lead to the race, the recovery after it left out. */
export function preparationWeeks(plan: TrainingPlan): number {
  return plan.weeks.filter((w) => !isRecoveryAfterRace(plan, w)).length;
}
