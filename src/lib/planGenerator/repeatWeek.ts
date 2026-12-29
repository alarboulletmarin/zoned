import type { PlanSession, PlanWeek, TrainingPlan } from "@/types/plan";
import { planLastDay } from "@/lib/planDates";
import { MAX_CONSECUTIVE_LOAD_WEEKS, MAX_PLAN_WEEKS, PURPOSE_CONFIGS } from "./constants";

export function repeatWeekLimit(plan: TrainingPlan): number {
  const purpose = plan.config.planPurpose;
  return purpose && purpose !== "race" ? PURPOSE_CONFIGS[purpose].maxWeeks : MAX_PLAN_WEEKS;
}

/** A recipe with any race cannot gain a week: its calendar dates are fixed. */
export function repeatWeekReason(plan: TrainingPlan, weekNumber: number): "unsupported" | "limit" | "started" | "week" | null {
  if (plan.config.planMode === "free" || plan.config.isSingleWeek || plan.config.raceDate ||
    plan.config.intermediateGoals?.length || plan.weeks.some(w => w.intermediateRace || w.sessions.some(s => (s.workoutId === "__race_day__" || s.workoutId === "__intermediate_race__")))) return "unsupported";
  if (!Number.isInteger(weekNumber) || !plan.weeks.some(w => w.weekNumber === weekNumber)) return "week";
  if (plan.weeks.some(w => w.weekNumber > weekNumber && w.sessions.some(s =>
    (s.status !== undefined && s.status !== "planned") || s.completedAt !== undefined || s.actualDurationMin !== undefined || s.actualDistanceKm !== undefined || s.rpe !== undefined || s.skipReason !== undefined))) return "started";
  if (withRepeat(plan, weekNumber).length > repeatWeekLimit(plan)) return "limit";
  return null;
}

function resetSession(session: PlanSession): PlanSession {
  const copy = { ...session };
  delete copy.status;
  delete copy.completedAt;
  delete copy.actualDurationMin;
  delete copy.actualDistanceKm;
  delete copy.rpe;
  delete copy.userNote;
  delete copy.skipReason;
  delete copy.locked;
  // This identifies a slot in the original post-race recovery, never a new week.
  delete copy.recoverySlot;
  return copy;
}

const fresh = (week: PlanWeek): PlanWeek => ({ ...structuredClone(week), sessions: week.sessions.map((s) => resetSession(structuredClone(s))) });

/** How many full weeks each block of the plan holds, up to its light week. */
function blocksOf(weeks: PlanWeek[]): number[] {
  const blocks = [0];
  for (const week of weeks) {
    if (week.isRecoveryWeek) blocks.push(0);
    else blocks[blocks.length - 1]++;
  }
  return blocks;
}

/**
 * The weeks with one of them run twice. The full weeks keep their order and the
 * light ones come forward: right after three full weeks, or as many as that
 * block already held (a walk-run start has no light week). When none is left
 * for the end of the plan, the last one comes back once more.
 */
function withRepeat(plan: TrainingPlan, weekNumber: number): PlanWeek[] {
  const index = plan.weeks.findIndex((w) => w.weekNumber === weekNumber);
  const most = blocksOf(plan.weeks).map((full) => Math.max(MAX_CONSECUTIVE_LOAD_WEEKS, full));
  const weeks = plan.weeks.slice(0, index + 1);
  const later = [fresh(plan.weeks[index]), ...plan.weeks.slice(index + 1)];
  const isLight = (w: PlanWeek) => w.isRecoveryWeek;
  while (later.length > 0) {
    const block = blocksOf(weeks);
    const isOver = !isLight(later[0]) && block.at(-1)! >= (most[block.length - 1] ?? MAX_CONSECUTIVE_LOAD_WEEKS);
    const next = isOver ? later.findIndex(isLight) : 0;
    const before = weeks.filter(isLight).at(-1);
    if (next >= 0) weeks.push(...later.splice(next, 1));
    // A plan without any light week is short, or made of walk-run steps
    else if (before) weeks.push(fresh(before));
    else weeks.push(...later.splice(0, 1));
  }
  // The phases stay where they were, the one of the week run twice lasts longer
  const phases = plan.weeks.map((w) => w.phase);
  phases.splice(index, 0, plan.weeks[index].phase);
  return weeks.map((w, i) => ({ ...w, phase: phases[i] ?? phases.at(-1)! }));
}

/** Where the plan ends once this week is run twice, in weeks. */
export const weeksWithRepeat = (plan: TrainingPlan, weekNumber: number): number =>
  plan.weeks.some((w) => w.weekNumber === weekNumber) ? withRepeat(plan, weekNumber).length : plan.totalWeeks;

/** Existing weeks keep their sessions and completion dates. */
export function repeatWeek(plan: TrainingPlan, weekNumber: number): TrainingPlan {
  const reason = repeatWeekReason(plan, weekNumber);
  if (reason) throw new Error(`Cannot repeat week: ${reason}`);
  const next = structuredClone(plan);
  delete next._lastUndoableChange;
  next.weeks = structuredClone(withRepeat(plan, weekNumber));
  next.weeks.forEach((week, i) => {
    week.weekNumber = i + 1;
    for (const [key, value] of Object.entries(week)) {
      if (key.startsWith("weekLabel") && typeof value === "string") {
        Object.assign(week, { [key]: value.replace(/^(S|W|Woche )\d+\b/, `$1${week.weekNumber}`) });
      }
    }
  });
  next.totalWeeks = next.weeks.length;
  next.config.totalWeeksOverride = next.totalWeeks;
  next.config.endDate = planLastDay(next.config.startDate || next.config.createdAt, next.totalWeeks);
  // Unavailabilities describe real dates, not week offsets, and must stay put.
  next.phases = [];
  for (const week of next.weeks) {
    const previous = next.phases.at(-1);
    if (previous?.phase === week.phase) previous.endWeek = week.weekNumber;
    else next.phases.push({ phase: week.phase, startWeek: week.weekNumber, endWeek: week.weekNumber });
  }
  return next;
}
