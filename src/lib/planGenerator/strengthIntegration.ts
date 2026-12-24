/**
 * Strength Integration, Post-processing step for training plans
 *
 * Adds periodized strength training suggestions to an already-generated
 * running plan. Strength sessions are placed on rest days or paired with
 * easy running days, never on key session days.
 *
 * Evidence base:
 * - Ronnestad et al. (2014): Periodized strength → power → maintenance
 *   optimizes concurrent training adaptations in endurance athletes.
 * - Beattie et al. (2017): Heavy resistance training (3-5 RM) improves
 *   running economy more than muscular endurance protocols.
 * - Lauersen et al. (2014): Strength training reduces injury risk by ~50%.
 * - Denadai et al. (2017): Strength training improves running economy 2-8%.
 *
 * Architecture:
 *   Generated PlanWeeks → Phase detection → Session selection
 *   → Day placement → Load scoring → Mutated PlanWeeks
 */

import type { PlanWeek, PlanSession } from "@/types/plan";
import type {
  Difficulty,
  TrainingPhase,
  StrengthIntensity,
  StrengthCategory,
  StrengthWorkoutTemplate,
} from "@/types";
import { loadAllStrengthSessions } from "@/data/strength";
import { planRandom } from "./rng";

// ── Strength Load Bridge ─────────────────────────────────────────
// Maps strength intensity to a load factor (0-1) for TRIMP-like scoring.
// Factors calibrated so that a 45-min hypertrophy session produces a load
// comparable to a 45-min Z2 run (~32 vs ~34), keeping weekly totals meaningful.

const STRENGTH_LOAD_FACTORS: Record<StrengthIntensity, number> = {
  mobility: 0.3,
  endurance: 0.5,
  hypertrophy: 0.7,
  strength: 0.9,
  power: 0.85,
};

function computeStrengthLoad(
  durationMin: number,
  intensity: StrengthIntensity,
): number {
  return Math.round(durationMin * (STRENGTH_LOAD_FACTORS[intensity] ?? 0.5));
}

// ── Phase-to-Strength Configuration ─────────────────────────────
// Defines which strength categories and max frequency apply per phase.
// Follows Ronnestad 2014 periodization: base (endurance/hypertrophy) →
// build (strength + plyometrics) → peak (plyometrics maintained) → taper
// (mobility). Plyometrics enter in build, not peak: Blagrove 2018 runs them
// over 6-14 weeks, and the taper rule (Mujika, Rønnestad) is "keep the
// intensity, cut the sets, nothing new". Introducing jumps two to five weeks
// before the race was the one novel stimulus the sources warn against.

const STRENGTH_PHASE_CONFIG: Record<
  TrainingPhase,
  {
    categories: StrengthCategory[];
    maxFrequency: number;
  }
> = {
  base: {
    categories: ["runner_full_body", "mobility", "runner_core"],
    maxFrequency: 3,
  },
  build: {
    categories: ["runner_lower", "plyometrics", "runner_core", "runner_full_body"],
    maxFrequency: 2,
  },
  peak: {
    categories: ["plyometrics", "runner_core", "prehab"],
    maxFrequency: 2,
  },
  taper: {
    categories: ["mobility", "prehab"],
    maxFrequency: 1,
  },
  recovery: {
    categories: ["mobility"],
    maxFrequency: 1,
  },
};

// ── Session Selection ───────────────────────────────────────────

/**
 * Select strength sessions for a given phase.
 *
 * Filters by suitablePhases and allowed categories, then prefers
 * least-used sessions for variety. Randomizes among equally suitable
 * candidates to avoid deterministic repetition.
 */
function selectStrengthSessions(
  allSessions: StrengthWorkoutTemplate[],
  phase: TrainingPhase,
  count: number,
  usedIds: Map<string, number>,
  /** Restrict to these categories (e.g. light work on the eve of a hard run) */
  onlyCategories?: StrengthCategory[],
): StrengthWorkoutTemplate[] {
  const phaseConfig = STRENGTH_PHASE_CONFIG[phase];

  // Filter: must match phase AND allowed categories
  const candidates = allSessions.filter(
    (s) =>
      s.suitablePhases.includes(phase) &&
      phaseConfig.categories.includes(s.category) &&
      (!onlyCategories || onlyCategories.includes(s.category)),
  );

  if (candidates.length === 0) return [];

  // Sort by usage count (ascending), then shuffle ties
  const scored = candidates.map((s) => ({
    session: s,
    usageCount: usedIds.get(s.id) ?? 0,
    random: planRandom(),
  }));

  scored.sort((a, b) => {
    if (a.usageCount !== b.usageCount) return a.usageCount - b.usageCount;
    return a.random - b.random;
  });

  // Pick up to `count`, ensuring no duplicate within same week
  const selected: StrengthWorkoutTemplate[] = [];
  const weekIds = new Set<string>();

  for (const item of scored) {
    if (selected.length >= count) break;
    if (weekIds.has(item.session.id)) continue;
    selected.push(item.session);
    weekIds.add(item.session.id);
  }

  return selected;
}

/**
 * A beginner's strength is written, not drawn: legs and core on a normal week,
 * hips on a light one, always the same three sessions and nothing to buy. Drawn
 * from the whole catalogue it gave box jumps to someone coming back from an
 * injury. The legs rest the day after the long run and the eve of a hard one.
 *
 * An intermediate's is written the same way: the draw gave them box jumps the
 * day after the long run. Their bounds come after the base, on rested legs.
 */
const LEGS = "STR-006", BOUNDS = "STR-013", CORE = "STR-008", RUNNER_CORE = "STR-010", HIPS = "STR-014";
function writtenStrength(level: Difficulty, phase: TrainingPhase, light: boolean, tiredLegs: boolean): string[] {
  if (light) return [HIPS];
  const core = level === "beginner" ? CORE : RUNNER_CORE;
  const legs = level === "beginner" || phase === "base" ? LEGS : BOUNDS;
  return tiredLegs ? [core, HIPS] : [legs, core, HIPS];
}

// ── Day Placement ───────────────────────────────────────────────

/** A strength day placed right before a hard run only gets light work */
export interface StrengthDay {
  dayOfWeek: number;
  beforeHardDay: boolean;
  /** The day after the long run or a race */
  tiredLegs: boolean;
}

/** Categories light enough for the eve of a key session or long run */
const LIGHT_CATEGORIES: StrengthCategory[] = ["mobility", "runner_core", "prehab"];

/**
 * Find suitable days for strength sessions within a week.
 *
 * Priority:
 * 1. Rest days not followed by a hard run (key session or long run)
 * 2. Easy-run days not followed by a hard run
 * 3. Days followed by a hard run (only light work will be scheduled there)
 * 4. Never on key session days
 *
 * Returns days spaced at least 1 day apart when possible.
 */
function findStrengthDays(
  sessions: PlanSession[],
  count: number,
  /** The weeks on either side, given to put the day after a long run or a race behind the other days that suit */
  around?: { before: PlanWeek; after: PlanWeek },
): StrengthDay[] {
  const allDays = [0, 1, 2, 3, 4, 5, 6];

  // Map running sessions by day
  const runningByDay = new Map<number, PlanSession>();
  for (const s of sessions) {
    runningByDay.set(s.dayOfWeek, s);
  }

  // Classify days
  const hardDays = new Set<number>();
  for (const s of sessions) {
    if (s.isKeySession || s.sessionType === "long_run") hardDays.add(s.dayOfWeek);
  }
  const on = (day: number) => ((day < 0 ? around?.before.sessions : day > 6 ? around?.after.sessions : sessions) ?? [])
    .filter((s) => s.dayOfWeek === (day + 7) % 7);
  const isBeforeHard = (day: number) => around
    ? on(day + 1).some((s) => s.isKeySession || s.sessionType === "long_run")
    : hardDays.has((day + 1) % 7);
  const hasTiredLegs = (day: number) => on(day - 1).some((s) => s.sessionType === "long_run" || s.workoutId === "__intermediate_race__");

  const restDays: number[] = [];
  const easyDays: number[] = [];
  const keyDays = new Set<number>();

  for (const day of allDays) {
    const session = runningByDay.get(day);
    if (!session) {
      restDays.push(day);
    } else if (session.isKeySession) {
      keyDays.add(day);
    } else if (
      session.sessionType === "recovery" ||
      session.sessionType === "endurance"
    ) {
      easyDays.push(day);
    }
    // Other non-key sessions (tempo, threshold, etc.) are not ideal for pairing
  }

  // Build candidate pool: free days first, then easy days, eves of hard days last
  const suited = [...restDays, ...easyDays].filter((d) => !isBeforeHard(d));
  if (around) suited.sort((a, b) => Number(hasTiredLegs(a)) - Number(hasTiredLegs(b)));
  const pool = [
    ...suited,
    ...restDays.filter(isBeforeHard),
    ...easyDays.filter(isBeforeHard),
  ];

  // Greedily select days with at least 1-day spacing
  const selected: number[] = [];
  const usedDays = new Set<number>();

  for (const day of pool) {
    if (selected.length >= count) break;
    if (keyDays.has(day)) continue;

    // Check 1-day spacing from already selected strength days
    const tooClose = selected.some(
      (d) => Math.abs(d - day) <= 1 || Math.abs(d - day) >= 6, // wrap-around check
    );
    if (tooClose) continue;

    if (!usedDays.has(day)) {
      selected.push(day);
      usedDays.add(day);
    }
  }

  // If we couldn't fill all slots with spacing, relax the constraint
  if (selected.length < count) {
    for (const day of pool) {
      if (selected.length >= count) break;
      if (usedDays.has(day)) continue;
      if (keyDays.has(day)) continue;
      selected.push(day);
      usedDays.add(day);
    }
  }

  return selected
    .sort((a, b) => a - b)
    .map((dayOfWeek) => ({ dayOfWeek, beforeHardDay: isBeforeHard(dayOfWeek), tiredLegs: hasTiredLegs(dayOfWeek) }));
}

// ── Main Integration Function ───────────────────────────────────

/**
 * Add strength training suggestions to an already-generated running plan.
 *
 * Mutates `weeks` in-place by appending strength PlanSession entries.
 * Strength sessions are marked with `isSuggestion: true` so the UI
 * can render them differently (dismissable by the user).
 *
 * @param weeks - The plan weeks (mutated in-place)
 * @param frequency - User-selected strength sessions per week (1-3)
 * @param level - Beginners and intermediates get written sessions, the others a draw
 */
export async function addStrengthSuggestions(
  weeks: PlanWeek[],
  frequency: 1 | 2 | 3,
  level: Difficulty,
): Promise<void> {
  // Load all strength session templates
  const allSessions = await loadAllStrengthSessions();
  if (allSessions.length === 0) return;

  // Track usage across weeks for variety
  const usageTracker = new Map<string, number>();

  for (const [i, week] of weeks.entries()) {
    const phase = week.phase;
    const phaseConfig = STRENGTH_PHASE_CONFIG[phase];

    // Determine effective frequency:
    // - Recovery weeks: always 1 mobility session
    // - Other weeks: min(user frequency, phase max)
    let effectiveFrequency: number;
    if (week.isRecoveryWeek) {
      effectiveFrequency = 1;
    } else {
      effectiveFrequency = Math.min(frequency, phaseConfig.maxFrequency);
    }

    // Days first: what may be scheduled depends on what follows the day.
    // A 45-minute leg session the evening before maximal hill repeats is
    // not a rest-day pairing, it is a hard day. Eves of hard runs only get
    // mobility, core or prehab.
    const strengthPhase = week.isRecoveryWeek ? "recovery" : phase;
    const isWritten = level === "beginner" || level === "intermediate";
    // A week is read with its neighbours. The first one stands in for the week it
    // lacks, so its strength keeps the days of the others. So does race week: its
    // light session is better far from the race than away from the long run.
    const before = (weeks[i + 1] && weeks[i - 1]) ?? week;
    const after = weeks[i + 1] ?? week;
    const strengthDays = findStrengthDays(week.sessions, effectiveFrequency, isWritten ? { before, after } : undefined);
    const weekIds = new Set<string>();

    for (const { dayOfWeek, beforeHardDay, tiredLegs } of strengthDays) {
      const candidates = isWritten
        ? writtenStrength(level, phase, strengthPhase === "recovery" || phase === "taper", beforeHardDay || tiredLegs)
          .flatMap((id) => allSessions.filter((s) => s.id === id))
        : selectStrengthSessions(
          allSessions,
          strengthPhase,
          1 + weekIds.size,
          usageTracker,
          beforeHardDay ? LIGHT_CATEGORIES : undefined,
        );
      const picked = candidates.find((s) => !weekIds.has(s.id));
      if (!picked) continue;
      const template = picked;
      weekIds.add(template.id);

      const avgDuration = Math.round(
        (template.typicalDuration.min + template.typicalDuration.max) / 2,
      );

      const strengthSession: PlanSession = {
        dayOfWeek,
        workoutId: template.id,
        sessionType: "strength",
        isKeySession: false,
        isSuggestion: true,
        estimatedDurationMin: avgDuration,
        loadScore: computeStrengthLoad(avgDuration, template.intensity),
      };

      week.sessions.push(strengthSession);
      // Les séances restent dans l'ordre des jours : le renfo ne finit pas la semaine.
      week.sessions.sort((x, y) => x.dayOfWeek - y.dayOfWeek);

      // Update usage tracker
      usageTracker.set(
        template.id,
        (usageTracker.get(template.id) ?? 0) + 1,
      );

      // Update weekly load score
      if (week.weeklyLoadScore != null) {
        week.weeklyLoadScore += strengthSession.loadScore ?? 0;
      }
    }
  }
}
