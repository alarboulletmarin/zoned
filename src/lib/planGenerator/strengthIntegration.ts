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
} from "@/types";
import { loadAllStrengthSessions } from "@/data/strength";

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

/** Sessions a week, at most. The taper keeps one, and a light one: nothing new before a race (Mujika, Ronnestad). */
const MAX_FREQUENCY: Record<TrainingPhase, number> = { base: 3, build: 2, peak: 2, taper: 1, recovery: 1 };

/**
 * A beginner's strength is written, not drawn: legs and core on a normal week,
 * hips on a light one, always the same three sessions and nothing to buy. Drawn
 * from the whole catalogue it gave box jumps to someone coming back from an
 * injury. The legs rest the day after a hard session or the long run, and the eve of one.
 *
 * It is written the same way above: the draw gave box jumps the day after the
 * long run. Bounds come after the base, on rested legs: Blagrove (2018) runs
 * plyometrics over 6 to 14 weeks, so they start before the peak.
 */
/** Nor within two days of a long run this long, in minutes */
const NO_BOUNDS_BEFORE_MIN = 90;
/** Nor strength for the legs before one this long: 48 hours do not clear it */
const NO_LEGS_BEFORE_MIN = 120;
export const LEGS = "STR-006", BOUNDS = "STR-013";
const CORE = "STR-008", RUNNER_CORE = "STR-010", HIPS = "STR-014";
function writtenStrength(level: Difficulty, phase: TrainingPhase, light: boolean, tiredLegs: boolean, nearLongMin: number): string[] {
  if (light) return [HIPS];
  const core = level === "beginner" ? CORE : RUNNER_CORE;
  if (tiredLegs) return [core, HIPS];
  if (level === "beginner" || phase === "base") return [LEGS, core, HIPS];
  // What the bounds built is kept with the plain session, as long as the long run leaves room for it
  return nearLongMin >= NO_LEGS_BEFORE_MIN ? [core, HIPS] : [nearLongMin >= NO_BOUNDS_BEFORE_MIN ? LEGS : BOUNDS, core, HIPS];
}

// ── Day Placement ───────────────────────────────────────────────

/** A strength day placed right before a hard run only gets light work */
export interface StrengthDay {
  dayOfWeek: number;
  beforeHardDay: boolean;
  /** The day after a hard session, the long run or a race */
  tiredLegs: boolean;
  /** Of those, the day after a hard session on a weekday */
  afterQuality: boolean;
  /** Minutes of the long run that comes within two days, 0 without one */
  nearLongMin: number;
}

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
  /** The weeks on either side: the day after a hard session, a long run or a race comes behind the other days that suit */
  around: { before: PlanWeek; after: PlanWeek },
): StrengthDay[] {
  const allDays = [0, 1, 2, 3, 4, 5, 6];

  // Map running sessions by day
  const runningByDay = new Map<number, PlanSession>();
  for (const s of sessions) {
    runningByDay.set(s.dayOfWeek, s);
  }

  // Classify days
  const on = (day: number) => (day < 0 ? around.before.sessions : day > 6 ? around.after.sessions : sessions)
    .filter((s) => s.dayOfWeek === (day + 7) % 7);
  const isBeforeHard = (day: number) => on(day + 1).some((s) => s.isKeySession || s.sessionType === "long_run");
  const hasTiredLegs = (day: number) => on(day - 1).some((s) => s.isKeySession || s.sessionType === "long_run" || s.workoutId === "__intermediate_race__");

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
  suited.sort((a, b) => Number(hasTiredLegs(a)) - Number(hasTiredLegs(b)));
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
    .map((dayOfWeek) => ({ dayOfWeek, beforeHardDay: isBeforeHard(dayOfWeek), tiredLegs: hasTiredLegs(dayOfWeek), afterQuality: on(dayOfWeek - 1).some((s) => s.isKeySession && s.sessionType !== "long_run"), nearLongMin: Math.max(0, ...[1, 2].flatMap((d) => on(dayOfWeek + d).filter((s) => s.sessionType === "long_run").map((s) => s.estimatedDurationMin))) }));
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
 * @param level - What changes above beginner: a shorter core session, bounds after the base
 */
export async function addStrengthSuggestions(
  weeks: PlanWeek[],
  frequency: 1 | 2 | 3,
  level: Difficulty,
): Promise<void> {
  // Load all strength session templates
  const allSessions = await loadAllStrengthSessions();
  if (allSessions.length === 0) return;

  for (const [i, week] of weeks.entries()) {
    const light = week.isRecoveryWeek || week.phase === "recovery" || week.phase === "taper";
    const count = week.isRecoveryWeek ? 1 : Math.min(frequency, MAX_FREQUENCY[week.phase]);
    // A week is read with its neighbours. The first one stands in for the week it
    // lacks, so its strength keeps the days of the others. So does race week: its
    // light session is better far from the race than away from the long run.
    const before = (weeks[i + 1] && weeks[i - 1]) ?? week;
    const after = weeks[i + 1] ?? week;
    const weekIds = new Set<string>();

    // Days first: a leg session the evening before hill repeats is a hard day,
    // so what may be done depends on what comes before and after.
    // The first week of a phase brings its new runs: the bounds wait for the next one
    const lastFull = weeks.slice(0, i).reverse().find((w) => !w.isRecoveryWeek);
    const phase = week.phase === "build" && lastFull?.phase === "base" ? "base" : week.phase;
    const days = findStrengthDays(week.sessions, count, { before, after });
    // Two hard days a week leave no fresh legs: two sessions of strength then put the plain one, never the
    // bounds, after the last of them, away from the long run and from the race
    const onTiredLegs = level !== "beginner" && !light && count > 1 && i < weeks.length - 3 && days.every((d) => d.beforeHardDay || d.tiredLegs)
      ? [...days].reverse().find((d) => d.afterQuality && !d.beforeHardDay) : undefined;
    for (const day of days) {
      const { dayOfWeek, beforeHardDay, tiredLegs, nearLongMin } = day;
      const id = day === onTiredLegs ? LEGS : writtenStrength(level, phase, light, beforeHardDay || tiredLegs, weeks[i + 1]?.phase === "taper" ? Infinity : nearLongMin).find((x) => !weekIds.has(x));
      const template = allSessions.find((s) => s.id === id);
      if (!template) continue;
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

      if (week.weeklyLoadScore != null) {
        week.weeklyLoadScore += strengthSession.loadScore ?? 0;
      }
    }
  }

  // Bounds done once are sore legs for nothing: the plain session, as in the other weeks
  const bounds = weeks.flatMap((w) => w.sessions.filter((s) => s.workoutId === BOUNDS));
  const plain = allSessions.find((s) => s.id === LEGS);
  if (bounds.length === 1 && plain) {
    const min = Math.round((plain.typicalDuration.min + plain.typicalDuration.max) / 2);
    Object.assign(bounds[0], { workoutId: LEGS, estimatedDurationMin: min, loadScore: computeStrengthLoad(min, plain.intensity) });
  }
}
