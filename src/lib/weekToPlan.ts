/**
 * Bridge "Ma semaine" → the training-plan model (Epic #83, architecture pass).
 *
 * A standalone week is stored and edited as a 1-week "free" plan (config flag
 * `isSingleWeek`). This lets the weekly planner reuse the whole plan editor,
 * drag-and-drop reschedule, the workout picker, move/swap/delete, instead of
 * reinventing it. The 80/20 generator simply fills that single week's sessions.
 */

import { activitySlotInfo, isActivitySession } from "@/lib/activitySession";
import { createFreePlan } from "@/lib/createFreePlan";
import { isoDateOnly } from "@/lib/planDates";
import { preparePlanForStorage } from "@/lib/planSchema";
import { layerFor, mondayOf, type TodayComposition } from "@/lib/todayComposition";
import { isOptional } from "@/i18n/languages";
import { getLanguage, pickField } from "@/lib/i18n-utils";
import { defaultPrecisionFor, initialDurationFor } from "@/lib/sessionPrecision";
import { getDrawDiscipline } from "@/lib/workoutFilters";
import { getPeakZone, isStrengthWorkout } from "@/types";
import type { Discipline, SessionType, AnyWorkoutTemplate } from "@/types";
import type { TrainingPlan, PlanSession, PlanWeek } from "@/types/plan";
import type { DayIndex, GeneratedWeek, SlotKind, WeekSlot } from "@/types/week";
import type { PrebuiltWeek } from "@/data/prebuilt-weeks/types";

function sessionTypeFor(kind: SlotKind, w: AnyWorkoutTemplate): SessionType {
  if (isStrengthWorkout(w)) return "strength";
  if (kind === "long") return "long_run";
  if (kind === "quality") {
    const z = getPeakZone(w);
    if (z >= 5) return "vo2max";
    if (z === 4) return "threshold";
    return "tempo";
  }
  return "endurance";
}

/** Map a session type back to a coarse slot kind (for stats / rhythm colour). */
export function kindForSessionType(type: SessionType): SlotKind {
  if (type === "long_run") return "long";
  if (
    type === "tempo" ||
    type === "threshold" ||
    type === "vo2max" ||
    type === "speed" ||
    type === "hills" ||
    type === "fartlek" ||
    type === "race_specific"
  ) {
    return "quality";
  }
  return "easy";
}

function disciplineFor(w: AnyWorkoutTemplate): Discipline | undefined {
  const d = getDrawDiscipline(w);
  return d === "cycling" || d === "swimming" ? d : d === "running" ? "running" : undefined;
}

/**
 * One filled slot → a plan session. Used both by the full-week generation and
 * by the single-slot re-roll, so a re-drawn session carries the exact same
 * metadata (type, key flag, duration, precision) a generated one would.
 *
 * The precision follows what is really decided: quality at the stopwatch,
 * fixed; an easy run or a long one by feel, loose, counted at the middle of
 * its range. See `lib/sessionPrecision.ts`.
 */
export function slotToSession(
  day: number,
  kind: SlotKind,
  workout: AnyWorkoutTemplate,
): PlanSession {
  const precision = defaultPrecisionFor(workout);
  return {
    dayOfWeek: day,
    workoutId: workout.id,
    discipline: disciplineFor(workout),
    sessionType: sessionTypeFor(kind, workout),
    isKeySession: kind !== "easy",
    estimatedDurationMin: initialDurationFor(workout, precision),
    precision,
  };
}

/**
 * A workout picked from the panel → a plan session on a day. The kind is
 * read off the template rather than asked: a long run is long, a Z4+ session
 * is quality, everything else is easy.
 */
export function sessionFromWorkout(day: number, workout: AnyWorkoutTemplate): PlanSession {
  let kind: SlotKind = "easy";
  if (!isStrengthWorkout(workout)) {
    if (workout.category === "long_run") kind = "long";
    else if (getPeakZone(workout) >= 4) kind = "quality";
  }
  return slotToSession(day, kind, workout);
}

/** Generated 80/20 week → plan sessions for a single week. */
export function generatedWeekToSessions(week: GeneratedWeek): PlanSession[] {
  return week.slots
    .filter((s) => s.workout)
    .map((s) => slotToSession(s.day, s.kind, s.workout!))
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek);
}

/**
 * Resolve a plan week's sessions back to WeekSlot[] (Mon→Sun) using a workout
 * lookup, so the existing computeWeekStats / gauge / rhythm work directly on a
 * stored week, whether it was generated or built by hand.
 *
 * Emits one slot **per session**, a day with several sessions yields several
 * slots (so stats count every session), plus a rest slot for empty days.
 *
 * An activity session (`__activity_*`) has no catalog template to look up,
 * so it is resolved into `slot.activity` from what the session itself
 * carries, its duration and its planned effort. That is what makes a bike
 * commute weigh something in the summary instead of reading as a rest day.
 */
export function planWeekToSlots(
  planWeek: PlanWeek | undefined,
  byId: Map<string, AnyWorkoutTemplate>,
): WeekSlot[] {
  const slots: WeekSlot[] = [];
  const daysWithSession = new Set<number>();
  for (const s of planWeek?.sessions ?? []) {
    daysWithSession.add(s.dayOfWeek);
    const activity = isActivitySession(s.workoutId) ? activitySlotInfo(s) : undefined;
    slots.push({
      day: s.dayOfWeek as DayIndex,
      kind: kindForSessionType(s.sessionType),
      workout: activity ? null : byId.get(s.workoutId) ?? null,
      locked: s.locked === true,
      ...(activity && { activity }),
      // The session's own duration, so a session fixed at 32 min weighs 32.
      ...(!activity && s.estimatedDurationMin > 0 && { durationMin: s.estimatedDurationMin }),
    });
  }
  for (let day = 0 as DayIndex; day <= 6; day = (day + 1) as DayIndex) {
    if (!daysWithSession.has(day)) {
      slots.push({ day, kind: "rest", workout: null, locked: false });
    }
  }
  // Stable sort: intra-day session order is preserved.
  return slots.sort((a, b) => a.day - b.day);
}

/** An empty single-week plan (the "from scratch" path). */
export function createEmptyWeekPlan(name: string): TrainingPlan {
  const plan = createFreePlan(name, 1, undefined, { daysPerWeek: 4 });
  plan.config.isSingleWeek = true;
  return plan;
}

/** The empty week already placed on `monday` that nothing has touched since it
 *  was created: same shape as a new one, id and creation date aside. */
export function findUntouchedWeek(
  plans: TrainingPlan[],
  composition: TodayComposition,
  monday: Date,
  name: string,
): TrainingPlan | undefined {
  const shape = (p: TrainingPlan) =>
    JSON.stringify(
      preparePlanForStorage({
        ...p,
        id: "-",
        config: { ...p.config, id: "-", createdAt: "2000-01-01T00:00:00.000Z" },
      }),
    );
  const empty = shape(createEmptyWeekPlan(name));
  const anchor = isoDateOnly(mondayOf(monday));
  return plans.find((p) => layerFor(composition, p.id)?.anchor === anchor && shape(p) === empty);
}

/** A single-week plan pre-filled from a generated 80/20 week. */
export function createWeekPlanFromGenerated(
  name: string,
  week: GeneratedWeek,
): TrainingPlan {
  const plan = createFreePlan(name, 1, undefined, {
    daysPerWeek: week.settings.sessions,
  });
  plan.config.isSingleWeek = true;
  plan.config.longRunDay = week.settings.longRunDay;
  plan.config.targetVolumeH = week.settings.targetVolumeH;
  plan.weeks[0].sessions = generatedWeekToSessions(week);
  return plan;
}

/**
 * A single-week plan pre-filled from a curated {@link PrebuiltWeek}. Reuses the
 * empty-week scaffolding (id, config flag, single week) and fills the sessions
 * straight from the authored data, the `why` lines are editorial only and not
 * carried into the editable plan.
 */
export function prebuiltWeekToPlan(week: PrebuiltWeek, name?: string): TrainingPlan {
  // French and English keep the French name. An optional language gets its own,
  // when the overlay has it.
  const lang = getLanguage();
  const own = isOptional(lang) ? (pickField(week, "name", lang) as string) : week.name;
  const plan = createEmptyWeekPlan(name ?? own);
  plan.config.longRunDay = week.settings.longRunDay;
  plan.config.targetVolumeH = week.settings.targetVolumeH;
  plan.config.daysPerWeek = week.settings.sessions;
  plan.config.weekCategory = week.category;
  plan.weeks[0].sessions = week.sessions
    .map(
      (s): PlanSession => ({
        dayOfWeek: s.dayOfWeek,
        workoutId: s.workoutId,
        sessionType: s.sessionType,
        isKeySession: s.isKeySession,
        estimatedDurationMin: s.estimatedDurationMin,
      }),
    )
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  return plan;
}
