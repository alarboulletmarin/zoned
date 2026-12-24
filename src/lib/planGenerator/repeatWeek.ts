import type { PlanSession, TrainingPlan } from "@/types/plan";
import { planLastDay } from "@/lib/planDates";
import { MAX_PLAN_WEEKS, PURPOSE_CONFIGS } from "./constants";

export function repeatWeekLimit(plan: TrainingPlan): number {
  const purpose = plan.config.planPurpose;
  return purpose && purpose !== "race" ? PURPOSE_CONFIGS[purpose].maxWeeks : MAX_PLAN_WEEKS;
}

/** A recipe with any race cannot gain a week: its calendar dates are fixed. */
export function repeatWeekReason(plan: TrainingPlan, weekNumber: number): "unsupported" | "limit" | "started" | "week" | null {
  if (plan.config.planMode === "free" || plan.config.isSingleWeek || plan.config.raceDate ||
    plan.config.intermediateGoals?.length || plan.weeks.some(w => w.intermediateRace || w.sessions.some(s => (s.workoutId === "__race_day__" || s.workoutId === "__intermediate_race__")))) return "unsupported";
  if (!Number.isInteger(weekNumber) || !plan.weeks.some(w => w.weekNumber === weekNumber)) return "week";
  if (plan.totalWeeks >= repeatWeekLimit(plan)) return "limit";
  if (plan.weeks.some(w => w.weekNumber > weekNumber && w.sessions.some(s =>
    (s.status !== undefined && s.status !== "planned") || s.completedAt !== undefined || s.actualDurationMin !== undefined || s.actualDistanceKm !== undefined || s.rpe !== undefined || s.skipReason !== undefined))) return "started";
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

/** Insert a fresh copy; existing weeks keep their sessions and completion dates. */
export function repeatWeek(plan: TrainingPlan, weekNumber: number): TrainingPlan {
  const reason = repeatWeekReason(plan, weekNumber);
  if (reason) throw new Error(`Cannot repeat week: ${reason}`);
  const next = structuredClone(plan);
  delete next._lastUndoableChange;
  const index = next.weeks.findIndex(w => w.weekNumber === weekNumber);
  const copy = structuredClone(next.weeks[index]);
  copy.sessions = copy.sessions.map(resetSession);
  next.weeks.splice(index + 1, 0, copy);
  // One more full week must not push the light one back to the fifth: it comes a week earlier, the last full week after it
  const light = next.weeks.findIndex((w, i) => i > index + 1 && w.isRecoveryWeek);
  const full = light - 1 - next.weeks.slice(0, Math.max(0, light)).map((w) => !!w.isRecoveryWeek).lastIndexOf(true);
  if (light > index + 2 && full > 3) {
    const [last, easy] = next.weeks.slice(light - 1, light + 1);
    next.weeks.splice(light - 1, 2, { ...easy, phase: last.phase }, { ...last, phase: easy.phase });
  }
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
