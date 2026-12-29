import { registerCollection } from "@/i18n/overlay";
import type { Difficulty, TrainingPhase, SessionType, Discipline } from "@/types";
import type { Practice } from "@/types/practice";

// ── Race distance type ──────────────────────────────────────────────

export type RaceDistance = "5K" | "10K" | "semi" | "marathon" | "trail_short" | "trail" | "ultra";

// ── Training goal (mentalité) ──────────────────────────────────────
// Influences volume, intensity distribution, and session types.
//   - finish:  Conservative plan focused on finishing. More Z1-Z2, fewer quality sessions.
//   - time:    Standard plan with balanced build/peak. The default.
//   - compete: Ambitious plan for experienced runners. More quality, higher volume.

export type TrainingGoal = "finish" | "time" | "compete";

// ── Plan purpose (objectif du plan) ────────────────────────────────
// Determines whether the plan targets a race or is a general training cycle.
//   - race:              Prepare for a specific race (default, requires raceDate)
//   - base_building:     Build aerobic base, no specific race
//   - return_from_injury: Progressive return after injury/break
//   - beginner_start:    Complete beginner starting from scratch

export type PlanPurpose = "race" | "base_building" | "return_from_injury" | "beginner_start";

// ── Race priority (for intermediate goals) ────────────────────────
export type RacePriority = "A" | "B" | "C";

// ── Intermediate race goal ────────────────────────────────────────
// Represents a race during plan preparation (before the main race).
//   - A: Important goal, mini-taper + real recovery
//   - B: Preparation race, moderate lightening
//   - C: Tune-up, treated as structured session

export interface IntermediateGoal {
  raceDistance: RaceDistance;
  raceDate: string;            // ISO "YYYY-MM-DD"
  raceName?: string;
  targetPaceMinKm?: number;
  priority: RacePriority;
}

// ── Plan configuration (user inputs) ───────────────────────────────

/** Editorial category of a standalone week (mirrors the prebuilt-week gallery). */
export const WEEK_CATEGORIES = [
  "base",
  "build",
  "peak",
  "recovery",
  "sharpening",
] as const;

export type WeekCategory = (typeof WEEK_CATEGORIES)[number];

export interface PlanConfig {
  id: string;
  planMode?: "assisted" | "free" | "prebuilt"; // undefined = "assisted" for backward compat
  /** Marks a standalone "Ma semaine" (a 1-week free plan surfaced under /weeks). */
  isSingleWeek?: boolean;
  /** Category of a standalone week, inherited from a prebuilt week or set by the user. */
  weekCategory?: WeekCategory;
  planName?: string; // user-given name for free plans
  /**
   * La pratique visée, route, trail, ultra.
   *
   * Normalement **déduite** de `raceDistance` par `practiceFromRaceDistance`
   * (`src/types/practice.ts`), ce qui évite toute migration : un plan
   * enregistré avant l'existence des pratiques en a quand même une.
   *
   * Ce champ ne sert donc qu'au seul cas que la déduction ne couvre pas : un
   * plan sans course visée (`base_building`, `return_from_injury`,
   * `beginner_start`), où il n'y a pas de distance d'où déduire.
   */
  practice?: Practice;
  raceDistance?: RaceDistance;
  raceDate?: string; // ISO date
  raceName?: string;
  targetPaceMinKm?: number;
  elevationGain?: number;
  runnerLevel?: Difficulty;
  daysPerWeek: number; // 3-7
  longRunDay?: number; // 0=Mon ... 6=Sun
  /**
   * Standalone week: the volume it aims at, in hours, or none. The generator
   * records the target it composed to; a week built by hand has no budget
   * until one is set on it, and its summary shows the volume alone rather
   * than measuring it against a figure nobody chose.
   */
  targetVolumeH?: number;
  vma?: number;
  createdAt: string;
  startDate?: string; // ISO date, optional
  endDate?: string;   // ISO date, optional (auto-calculated from startDate + totalWeeks)
  trainingGoal?: TrainingGoal;   // v2: training mindset (default: "time")
  planPurpose?: PlanPurpose;     // v2: plan purpose (default: "race")
  totalWeeksOverride?: number;   // v2: manual week count (for non-race plans)
  currentWeeklyKm?: number;     // v2: user's current weekly volume for smarter starting point
  currentLongRunKm?: number;    // v2: user's current longest run
  includeStrength?: boolean;       // v2: include strength suggestions (Ronnestad 2014)
  strengthFrequency?: 1 | 2 | 3;  // v2: strength sessions per week (default: 2)
  unavailabilities?: Unavailability[];
  intermediateGoals?: IntermediateGoal[];
  /** `false` once the runner took the recovery weeks out. Absent = they follow the goal race. */
  raceRecovery?: false;
}

// ── Assisted plan config (all race fields required) ─────────────────

export interface AssistedPlanConfig extends PlanConfig {
  raceDistance: RaceDistance;
  raceDate: string;
  runnerLevel: Difficulty;
  longRunDay: number;
}

// ── Pace note for structured pace annotations ──────────────────────

export interface PaceNote {
  zone: string;           // "Z1", "Z2", etc. or "E", "M", "T", "I", "R"
  paceMinKm: number;      // Faster end of range (min/km)
  paceMaxKm: number;      // Slower end of range (min/km)
  description: string;    // e.g., "Allure seuil"
  descriptionEn: string;  // e.g., "Threshold pace"
  descriptionIt?: string;
  descriptionEs?: string;
  descriptionDe?: string;
  /** The runner's race pace, in place of the zone's band */
  race?: boolean;
}

// ── Plan session (single scheduled workout) ────────────────────────

/** Why a session did not happen, as Close the session offers it. */
export const SKIP_REASONS = ["fatigue", "pain", "time", "weather", "illness"] as const;
export type SkipReason = (typeof SKIP_REASONS)[number];

export interface PlanSession {
  /** Original recovery week index * 7 + scheduled weekday. */
  recoverySlot?: number;
  dayOfWeek: number; // 0=Mon ... 6=Sun
  workoutId: string; // Reference to WorkoutTemplate.id
  /** Primary discipline of this session. Absent = running (legacy default). */
  discipline?: Discipline;
  sessionType: SessionType;
  isKeySession: boolean;
  estimatedDurationMin: number;
  notes?: string;
  notesEn?: string;
  notesIt?: string;
  notesEs?: string;
  notesDe?: string;
  // ── New fields (v2, all optional for backward compat) ──
  targetDistanceKm?: number;     // Target distance for this session
  targetDurationMin?: number;    // Refined duration from pace engine
  fullDurationMin?: number;      // Length before a return from a break shortened it (planGenerator/adaptPlan.ts)
  loadScore?: number;            // TRIMP-like load score
  standsFor?: string;           // The step of the plan it replaces with the same effort, "THR-002 x3" (planGenerator/variety.ts)
  scaledRepetitions?: number;    // Repetitions the plan asks for, instead of the template's
  paceNotes?: PaceNote[];        // Structured pace annotations
  // ── Completion tracking (Phase 4) ──
  status?: "planned" | "completed" | "skipped" | "modified";
  completedAt?: string;          // ISO date
  actualDurationMin?: number;
  actualDistanceKm?: number;
  rpe?: number;                  // 1-10 Rate of Perceived Effort
  userNote?: string;             // Free-form note captured at completion (does not overwrite generated `notes`)
  skipReason?: SkipReason;       // Why a skipped session did not happen
  isSuggestion?: boolean;          // v2: true if auto-suggested (user can dismiss)
  /** "Ma semaine" lock, a locked session survives week (re)generation. */
  locked?: boolean;
  /**
   * L'effort PRÉVU d'une activité posée dans la semaine (`__activity_*`),
   * facile quand absent. Trois mots, pas dix paliers : on prévoit un vélotaf
   * facile, on ne le prévoit pas à 3/10. Traduit en zone par
   * `lib/activitySession.ts`, qui en tire la polarisation et la charge.
   */
  intensity?: CrossTrainingIntensity;
  /**
   * Comment la séance COMPTE : `loose`, souple, elle garde la fourchette de
   * son gabarit et la semaine la compte au milieu ; `fixed`, fixée, la durée
   * et les kilomètres posés sont ceux qui comptent. Absente vaut `fixed`,
   * ce que toute séance déjà enregistrée était. Voir `lib/sessionPrecision.ts`.
   */
  precision?: SessionPrecision;
}

/** Souple (une fourchette, à la sensation) ou fixée (une durée, des km). */
export type SessionPrecision = "loose" | "fixed";

// ── Unavailability (blocked days) ─────────────────────────────────

export type UnavailabilityReason = "travel" | "injury" | "work" | "weather" | "other";

export interface Unavailability {
  date: string; // "YYYY-MM-DD" date-only
  reason?: UnavailabilityReason;
  note?: string;
}

// ── Cross-training session (non-running activity) ──────────────────

export type CrossTrainingType = "strength" | "cycling" | "swimming" | "yoga" | "rest" | "other";
export type CrossTrainingIntensity = "easy" | "moderate" | "hard";

export interface CrossTrainingSession {
  id: string;
  dayOfWeek: number; // 0=Mon ... 6=Sun
  activityType: CrossTrainingType;
  durationMin: number;
  description: string;
  intensity: CrossTrainingIntensity;
}

// ── Plan week ──────────────────────────────────────────────────────

export interface PlanWeek {
  weekNumber: number;
  phase: TrainingPhase;
  isRecoveryWeek: boolean;
  volumePercent: number;
  sessions: PlanSession[];
  crossTraining?: CrossTrainingSession[];
  weekLabel?: string;
  weekLabelEn?: string;
  weekLabelIt?: string;
  weekLabelDe?: string;
  weekLabelEs?: string;
  // ── New fields (v2, all optional) ──
  targetKm?: number;             // Weekly km target
  targetLongRunKm?: number;      // Long run distance target
  weeklyLoadScore?: number;      // Sum of session load scores
  // ── Adaptation tracking (used by adapt.ts to avoid stacking adjustments) ──
  _originalVolumePercent?: number;
  _originalTargetKm?: number;
  _originalIsRecovery?: boolean;
  intermediateRace?: IntermediateGoal;  // Present if this week has an intermediate race
}

// ── Phase range (start/end weeks for a phase) ──────────────────────

export interface PhaseRange {
  phase: TrainingPhase;
  startWeek: number;
  endWeek: number;
}

// ── Race debrief (after the goal race) ─────────────────────────────

export const RACE_OUTCOMES = ["better", "as_planned", "hard"] as const;
export type RaceOutcome = (typeof RACE_OUTCOMES)[number];
export const RACE_BODY_STATES = ["fine", "soreness", "pain"] as const;
export type RaceBodyState = (typeof RACE_BODY_STATES)[number];
/** What the recovery weeks hold: all easy, ordinary easy runs coming back, or no run at all. */
export const RECOVERY_MODES = ["easy", "normal_return", "no_run"] as const;
export type RecoveryMode = (typeof RECOVERY_MODES)[number];

export interface RaceDebrief {
  outcome: RaceOutcome;
  /** `pain` is a localised pain: no run until `painGoneAt`. */
  body: RaceBodyState;
  actualTimeSec?: number;
  savedAt: string; // ISO datetime
  painGoneAt?: string; // YYYY-MM-DD, the day the runner said it was gone, then the day the runs came back
  /** The mode the recovery weeks were last written with. Absent = "easy". */
  appliedMode?: RecoveryMode;
}

// ── Auto-change tracking (shared by reschedule + adaptation) ──────

export interface AutoChange {
  kind: "moved" | "skipped" | "unplaced" | "volume_adjusted" | "recovery_inserted" | "removed" | "added" | "swapped" | "resized";
  weekNumber: number;
  fromDay?: number;
  toWeekNumber?: number;
  toDay?: number;
  workoutId?: string;
  /** What takes the place of `workoutId`, for "added" and "swapped". */
  toWorkoutId?: string;
  fromDurationMin?: number;
  toDurationMin?: number;
  reason: "unavailability" | "spacing" | "capacity" | "fatigue" | "missed_key" | "race_debrief" | "return";
}

export interface PlanUndoableChange {
  at: string; // ISO datetime
  kind: "reschedule" | "adaptation" | "bulk_move" | "merge_week" | "add_session" | "edit";
  label: string;     // Human summary (FR)
  labelEn: string;   // Human summary (EN)
  before: TrainingPlan; // Full snapshot before change
  changes: AutoChange[];
}

// ── Training plan (full generated plan) ────────────────────────────

export interface TrainingPlan {
  id: string;
  config: PlanConfig;
  weeks: PlanWeek[];
  totalWeeks: number;
  phases: PhaseRange[];
  raceTimePrediction?: string;
  name: string;
  nameEn: string;
  nameIt?: string;
  nameEs?: string;
  nameDe?: string;
  // ── New fields (v2) ──
  version?: number;              // 1 = legacy, 2 = evidence-based engine
  peakWeeklyKm?: number;         // Peak weekly volume
  peakLongRunKm?: number;        // Peak long run distance
  raceDebrief?: RaceDebrief;
  _lastUndoableChange?: PlanUndoableChange;
}

// ── Display metadata ───────────────────────────────────────────────

export const RACE_DISTANCE_META: Record<
  RaceDistance,
  { label: string; labelEn: string; distanceKm: number; icon: string }
> = {
  "5K": { label: "5 km", labelEn: "5K", distanceKm: 5, icon: "Zap" },
  "10K": { label: "10 km", labelEn: "10K", distanceKm: 10, icon: "Timer" },
  semi: {
    label: "Semi-marathon",
    labelEn: "Half Marathon",
    distanceKm: 21.1,
    icon: "Route",
  },
  marathon: {
    label: "Marathon",
    labelEn: "Marathon",
    distanceKm: 42.195,
    icon: "Trophy",
  },
  trail_short: {
    label: "Trail court",
    labelEn: "Short Trail",
    distanceKm: 30,
    icon: "Mountain",
  },
  trail: {
    label: "Trail",
    labelEn: "Trail",
    distanceKm: 60,
    icon: "Mountain",
  },
  ultra: {
    label: "Ultra trail",
    labelEn: "Ultra Trail",
    distanceKm: 100,
    icon: "Mountain",
  },
};

/**
 * Les distances que l'app PROPOSE : parcours de plan, objectifs intermédiaires,
 * références et records du profil. Toutes sauf l'ultra, retiré le 25 novembre
 * 2026 (docs/pratiques.md). La valeur reste dans `RaceDistance` et dans le
 * moteur, parce que des plans et des records déjà enregistrés la portent et
 * doivent continuer de s'ouvrir ; elle ne se choisit plus nulle part.
 */
export const OFFERED_RACE_DISTANCES: readonly RaceDistance[] = (
  Object.keys(RACE_DISTANCE_META) as RaceDistance[]
).filter((d) => d !== "ultra");

export const PHASE_META: Record<
  TrainingPhase,
  {
    label: string;
    labelEn: string;
    color: string;
    description: string;
    descriptionEn: string;
  }
> = {
  base: {
    label: "Base",
    labelEn: "Base",
    color: "bg-blue-500",
    description: "Construction de l'endurance fondamentale",
    descriptionEn: "Building fundamental endurance",
  },
  build: {
    label: "Construction",
    labelEn: "Build",
    color: "bg-yellow-500",
    description: "Augmentation progressive de l'intensit\u00e9",
    descriptionEn: "Progressive intensity increase",
  },
  peak: {
    label: "Pic",
    labelEn: "Peak",
    color: "bg-orange-500",
    description: "Aff\u00fbtage des allures sp\u00e9cifiques",
    descriptionEn: "Sharpening race-specific paces",
  },
  taper: {
    label: "Aff\u00fbtage",
    labelEn: "Taper",
    color: "bg-green-500",
    description: "R\u00e9duction du volume, fra\u00eecheur maximale",
    descriptionEn: "Volume reduction, maximum freshness",
  },
  recovery: {
    label: "R\u00e9cup\u00e9ration",
    labelEn: "Recovery",
    color: "bg-slate-400",
    description: "Semaine de r\u00e9cup\u00e9ration active",
    descriptionEn: "Active recovery week",
  },
};

// Overlay ids are record keys; paths start with value.
registerCollection("race-distance-meta", Object.entries(RACE_DISTANCE_META).map(([id, value]) => ({ id, value })));
registerCollection("phase-meta", Object.entries(PHASE_META).map(([id, value]) => ({ id, value })));
