/**
 * Types for the "Ma semaine" (weekly planner) feature, a polarised 80/20
 * training week generated from the workout catalog. See Epic #83.
 */

import type { AnyWorkoutTemplate, Difficulty } from "@/types";
import type { DrawDiscipline } from "@/lib/workoutFilters";
import type { ActivitySlotInfo } from "@/lib/activitySession";

/** 0 = Monday … 6 = Sunday. */
export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** The role a slot plays in the polarised week. */
export type SlotKind = "easy" | "quality" | "long" | "rest";

/** Preferred quality (intensity) session driving the hard day. */
export type QualityType = "random" | "tempo" | "threshold" | "vo2vma";

/** Allowed session counts for a week. */
export type SessionCount = 3 | 4 | 5 | 6;

/**
 * One day of the generated week. `workout` is null on rest days, and on the
 * days holding an activity instead of a catalog session: a bike commute, a
 * swim, a yoga class. Those carry `activity`, what the week knows of them
 * (duration, zone, load), so the stats and the rhythm count them like any
 * other session rather than drawing the day as rest.
 */
export interface WeekSlot {
  day: DayIndex;
  kind: SlotKind;
  workout: AnyWorkoutTemplate | null;
  /** User lock, locked slots survive partial regeneration. */
  locked: boolean;
  /** Set when the slot is an activity (`__activity_*`), never with `workout`. */
  activity?: ActivitySlotInfo;
  /**
   * The duration the SESSION carries, when it differs from its template's: a
   * session fixed at 32 min, or a loose one counted at the middle of its
   * range. Absent, the template's structured duration stands, which is what
   * a freshly generated slot has.
   */
  durationMin?: number;
}

/** Settings driving the generator (the left panel). */
export interface WeekSettings {
  sessions: SessionCount;
  /** Target weekly volume in hours (3 → 12). */
  targetVolumeH: number;
  quality: QualityType;
  disciplines: DrawDiscipline[];
  levels: Difficulty[];
  /** The volume was picked by hand or by a preset: a level leaves it alone. */
  volumeChosen?: boolean;
  /** Day the long session is placed on (0 = Monday … 6 = Sunday). */
  longRunDay: DayIndex;
  /** Optional per-day kind pins. A pinned day keeps its kind across (re)generation. */
  dayTypes?: Partial<Record<DayIndex, SlotKind>>;
}

/** A fully generated week: exactly 7 slots, Monday → Sunday. */
export interface GeneratedWeek {
  slots: WeekSlot[];
  settings: WeekSettings;
}

const LEVEL_VOLUME_H: Record<Difficulty, number> = {
  beginner: 3,
  intermediate: 5,
  advanced: 7,
  elite: 9,
};

/** The settings with `levels` picked; an unchosen volume follows the highest. */
export function withLevels(settings: WeekSettings, levels: Difficulty[]): WeekSettings {
  if (settings.volumeChosen) return { ...settings, levels };
  const targetVolumeH = levels.length
    ? Math.max(...levels.map((l) => LEVEL_VOLUME_H[l]))
    : DEFAULT_WEEK_SETTINGS.targetVolumeH;
  return { ...settings, levels, targetVolumeH };
}

export const DEFAULT_WEEK_SETTINGS: WeekSettings = {
  sessions: 4,
  targetVolumeH: 6,
  quality: "random",
  disciplines: [],
  levels: [],
  longRunDay: 5, // Saturday
};
