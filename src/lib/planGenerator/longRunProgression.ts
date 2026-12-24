/**
 * Long Run Progression, Progressive long run distance calculator
 *
 * Implements a smooth, gradual progression with gentle step-backs.
 * The long run peaks 3-4 weeks before the race, not earlier.
 *
 * Key principles:
 * - Gradual build: +1.5-2.5km per build week (level-dependent)
 * - Step back on the plan's own recovery weeks, never on a calendar of its own:
 *   two calendars gave two light weeks in a row, then a jump (#206)
 * - After a step-back, take one step from where you left off
 * - Peak is reached late in the plan (3-4 weeks before taper)
 * - Taper: smooth exponential reduction
 *
 * References:
 * - Pfitzinger, P. (2009). Advanced Marathoning. 2nd ed.
 * - Daniels, J. (2014). Daniels' Running Formula. 3rd ed.
 */

import type { Difficulty } from "@/types";
import type { RaceDistance, TrainingGoal } from "@/types/plan";
import type { TrainingPaces } from "./paceEngine";
import { estimateDurationForDistance } from "./paceEngine";
import { RECOVERY_LONG_RUN_PCT, getGoalModifiers } from "./constants";

// ── Types ──────────────────────────────────────────────────────

export interface LongRunTarget {
  weekNumber: number;
  distanceKm: number;
  durationMin: number;
  isStepBack: boolean;
}

// ── Config per race distance ───────────────────────────────────

interface LongRunConfig {
  peakFraction: number;
  absoluteMaxKm: number;
  startFraction: number;
  incrementKm: Record<Difficulty, number>;
  peakWeeksBeforeRace: number;
}

// absoluteMaxKm is a ceiling for the km target; the duration cap below and
// the weekly share cap bind first for most runners. It is not the peak: the
// peak also follows the weekly volume (Daniels: 25-30 % of the week), so a
// half-marathoner at 100 km a week is not held to a 19 km long run.
const LONG_RUN_CONFIG: Record<RaceDistance, LongRunConfig> = {
  "5K": {
    peakFraction: 2.5,
    absoluteMaxKm: 22,
    startFraction: 0.55,
    incrementKm: { beginner: 1.0, intermediate: 1.5, advanced: 2.0, elite: 2.0 },
    peakWeeksBeforeRace: 2,
  },
  "10K": {
    peakFraction: 1.8,
    absoluteMaxKm: 26,
    startFraction: 0.55,
    incrementKm: { beginner: 1.0, intermediate: 1.5, advanced: 2.0, elite: 2.5 },
    peakWeeksBeforeRace: 2,
  },
  semi: {
    peakFraction: 0.90,
    absoluteMaxKm: 30,
    startFraction: 0.50,
    incrementKm: { beginner: 1.5, intermediate: 2.0, advanced: 2.5, elite: 3.0 },
    peakWeeksBeforeRace: 3,
  },
  marathon: {
    peakFraction: 0.78,
    absoluteMaxKm: 36,
    startFraction: 0.45,
    incrementKm: { beginner: 1.5, intermediate: 2.0, advanced: 2.5, elite: 3.0 },
    peakWeeksBeforeRace: 4,
  },
  trail_short: {
    peakFraction: 0.70,
    absoluteMaxKm: 28,
    startFraction: 0.45,
    incrementKm: { beginner: 1.5, intermediate: 2.0, advanced: 2.5, elite: 3.0 },
    peakWeeksBeforeRace: 3,
  },
  trail: {
    peakFraction: 0.55,
    absoluteMaxKm: 40,
    startFraction: 0.40,
    incrementKm: { beginner: 2.0, intermediate: 2.5, advanced: 3.0, elite: 4.0 },
    peakWeeksBeforeRace: 4,
  },
  ultra: {
    peakFraction: 0.40,
    absoluteMaxKm: 50,
    startFraction: 0.35,
    incrementKm: { beginner: 2.0, intermediate: 3.0, advanced: 3.5, elite: 4.0 },
    peakWeeksBeforeRace: 4,
  },
};

/**
 * Share of the peak weekly volume the long run should reach when that is more
 * than the distance-based target (Daniels: 25-30 % of the week; Hansons:
 * 25-30 %). Without it a 141 km/week 5K plan carried a 12.5 km long run.
 */
const LONG_RUN_VOLUME_SHARE = 0.27;

/**
 * Longest sensible long run in minutes. Daniels caps at 150 min, Hansons at
 * 3 h; the km target was blind to pace, so a slow marathoner got a 4-hour
 * outing.
 */
export const MAX_LONG_RUN_MINUTES: Record<RaceDistance, number> = {
  "5K": 120,
  "10K": 130,
  semi: 150,
  marathon: 195,
  trail_short: 165, // published 30 to 40 km plans stop between 2 h 15 and 2 h 45
  trail: 240,
  ultra: 300,
};

/** Share of the declared long run the plan opens with, the weekly share cap allowing */
const DECLARED_LONG_RUN_SHARE = 0.9;
/** Largest step over the longest run so far: a share of it, or a few km when it is short */
const MAX_LONG_RUN_STEP_SHARE = 0.15;
const MIN_LONG_RUN_STEP_KM = 1.5;

/** Opening long run as a share of the opening week, at least */
const LONG_RUN_START_SHARE = 0.22;
/** A long run this share of the week is within reach of whoever runs that week */
const LONG_RUN_START_COMFORT_SHARE = 0.25;

export const MAX_COMFORTABLE_START: Record<Difficulty, number> = {
  beginner: 8,
  intermediate: 14,
  advanced: 18,
  elite: 22,
};

/**
 * Safety ceiling on how fast the long run may grow, per week.
 * The configured incrementKm is a comfortable pace, not a limit: when the plan
 * needs more to reach its peak on time, we go faster, up to this ceiling.
 */
const MAX_LONG_RUN_INCREMENT: Record<Difficulty, number> = {
  beginner: 2.5,
  intermediate: 3.0,
  advanced: 3.5,
  elite: 4.0,
};

// ── Main function ──────────────────────────────────────────────

export function calculateLongRunProgression(
  totalWeeks: number,
  raceDistance: RaceDistance,
  difficulty: Difficulty,
  taperWeeks: number,
  paces: TrainingPaces,
  currentLongRunKm?: number,
  trainingGoal?: TrainingGoal,
  intermediateRaceWeeks?: number[],
  /** Peak weekly km of the volume model, lifts the long run with the volume */
  peakWeeklyKm?: number,
  /** First-week km of the volume model, lifts the opening long run with it */
  startWeeklyKm?: number,
  /** Recovery weeks of the volume model: the long run steps back on those */
  recoveryWeeks: number[] = [],
  maxMinutes: number = MAX_LONG_RUN_MINUTES[raceDistance],
  declaredShare = DECLARED_LONG_RUN_SHARE,
): LongRunTarget[] {
  const config = LONG_RUN_CONFIG[raceDistance];
  const raceDistanceKm = getRaceDistanceKm(raceDistance);
  const goalMods = getGoalModifiers(trainingGoal);

  // 1. Peak and start distances: the larger of the distance-based target and
  // the volume share, capped in km and in minutes at easy pace.
  const easyPace = (paces.E.min + paces.E.max) / 2;
  const distanceTarget = raceDistanceKm * config.peakFraction;
  const volumeTarget = (peakWeeklyKm ?? 0) * LONG_RUN_VOLUME_SHARE;
  const durationCapKm = easyPace > 0 ? maxMinutes / easyPace : Infinity;
  const peakKm = roundKm(Math.min(
    Math.max(distanceTarget, volumeTarget),
    config.absoluteMaxKm,
    durationCapKm,
  ));
  // The opening long run follows the opening week too. A runner starting at
  // 107 km a week was handed a 17 km long run and five easy runs of 25 km
  // each, every one of them longer than the long run.
  const openingShare = (startWeeklyKm ?? 0) * LONG_RUN_START_SHARE;
  const comfortCap = currentLongRunKm
    ?? Math.max(MAX_COMFORTABLE_START[difficulty], (startWeeklyKm ?? 0) * LONG_RUN_START_COMFORT_SHARE);
  // A declared long run is what the runner does today: open close to it.
  const startKm = Math.min(
    peakKm,
    comfortCap,
    Math.max(peakKm * config.startFraction, openingShare, (currentLongRunKm ?? 0) * declaredShare),
  );

  // 2. Calculate the ideal increment to reach peak exactly on time.
  // The taper window and the "peak N weeks before race" window overlap, they
  // both count back from race day. Subtracting both cut the build budget by a
  // third and inflated the required increment.
  const buildEndWeek = Math.max(
    1,
    totalWeeks - Math.max(taperWeeks, config.peakWeeksBeforeRace),
  );
  const steppedBack = new Set([...recoveryWeeks, ...(intermediateRaceWeeks ?? [])]);
  const actualBuildWeeks = Array.from({ length: buildEndWeek }, (_, i) => i + 1)
    .filter((week) => !steppedBack.has(week)).length;

  // Calibrate increment so we reach peak on time, neither too early nor never.
  // Taking min(configured, needed) capped the progression at the comfortable
  // pace, so runners starting from a short long run never reached the peak
  // (a 16-week beginner marathon topped out at 22km instead of ~30km).
  const neededIncrement = actualBuildWeeks > 1
    ? (peakKm - startKm) / (actualBuildWeeks - 1)
    : peakKm - startKm;
  // needed <= cap → reach the peak exactly on time. needed > cap → progress as
  // fast as is safe and fall short, which the plan warnings surface to the user.
  const safetyCap = MAX_LONG_RUN_INCREMENT[difficulty] * goalMods.longRunIncrementMultiplier;
  const calibratedIncrement = Math.min(Math.max(neededIncrement, 1.0), safetyCap);

  // 3. Build the progression: one step per load week, a shorter run on the
  // recovery and race weeks, then the next step from where the runner was.
  const targets: LongRunTarget[] = [];
  let currentKm = startKm;

  for (let week = 1; week <= totalWeeks; week++) {
    // Race week, only race plans have one. Non-race plans (base building,
    // return from injury, beginner start) have no taper, and zeroing their last
    // week left the long run with no target, so it fell back to the raw
    // template duration and blew past the weekly volume.
    if (week === totalWeeks && taperWeeks > 0) {
      targets.push({ weekNumber: week, distanceKm: 0, durationMin: 0, isStepBack: false });
      continue;
    }

    // Taper weeks
    if (week > totalWeeks - taperWeeks) {
      const taperWeekIndex = week - (totalWeeks - taperWeeks);
      const fraction = Math.exp(-0.4 * taperWeekIndex);
      // Keep a real run in the taper, but never longer than the plan's own
      // long runs: a fixed 8 km floor exceeded the peak of short beginner plans.
      const taperKm = Math.max(roundKm(currentKm * fraction), Math.min(8, roundKm(peakKm * 0.6)));
      targets.push({
        weekNumber: week,
        distanceKm: taperKm,
        durationMin: estimateDurationForDistance(taperKm, "E", paces),
        isStepBack: false,
      });
      continue;
    }

    // Recovery week, race week or the week after a long race: step back, and
    // resume from currentKm afterwards.
    if (steppedBack.has(week)) {
      const stepBackKm = roundKm(currentKm * RECOVERY_LONG_RUN_PCT);
      // A half marathon or more (its week and the next are both listed) is the long run of its week: it counts as a step
      if (intermediateRaceWeeks?.includes(week) && intermediateRaceWeeks.includes(week + 1)) {
        currentKm = Math.min(currentKm + Math.min(calibratedIncrement, maxLongRunStep(currentKm)), peakKm);
      }
      targets.push({
        weekNumber: week,
        distanceKm: stepBackKm,
        durationMin: estimateDurationForDistance(stepBackKm, "E", paces),
        isStepBack: true,
      });
      continue;
    }

    if (week > 1) {
      const step = Math.min(calibratedIncrement, maxLongRunStep(currentKm));
      currentKm = Math.min(currentKm + step, peakKm);
    }
    const weekKm = roundKm(currentKm);

    targets.push({
      weekNumber: week,
      distanceKm: weekKm,
      durationMin: estimateDurationForDistance(weekKm, "E", paces),
      isStepBack: false,
    });
  }

  return targets;
}

/** How much further than `longestKm` the next long run may go */
export function maxLongRunStep(longestKm: number): number {
  return Math.max(MIN_LONG_RUN_STEP_KM, longestKm * MAX_LONG_RUN_STEP_SHARE);
}

// ── Weekly share cap ────────────────────────────────────────────

/**
 * Largest share of the weekly volume the long run may represent.
 * The long run drives adaptation but a session worth 70% of the week is a
 * standalone effort with no support around it. Endurance events tolerate a
 * higher share than short races, where weekly frequency matters more.
 */
// Daniels caps easy long runs near a quarter to a third of weekly volume, and
// Pfitzinger's marathon long runs land around 35-40 % of their week. Allowing
// half the week in one run left a 33km outing inside a 61km week, which
// recovers like a race rather than like training. Trail keeps more headroom:
// its long runs are the specific session, not a share of a road week.
//
// Low-volume weeks get more room: Higdon's first-timers run 32 km inside a
// 64 km week (50 %), and holding a 4-day marathon plan to 40 % capped its
// long run at 17 km. The extra share fades out between LOW_VOLUME_KM and
// FULL_SHARE_KM.
const MAX_LONG_RUN_SHARE: Record<RaceDistance, { base: number; lowVolumeExtra: number }> = {
  "5K": { base: 0.35, lowVolumeExtra: 0.05 },
  "10K": { base: 0.35, lowVolumeExtra: 0.05 },
  semi: { base: 0.38, lowVolumeExtra: 0.08 },
  marathon: { base: 0.40, lowVolumeExtra: 0.10 },
  trail_short: { base: 0.45, lowVolumeExtra: 0.05 },
  trail: { base: 0.50, lowVolumeExtra: 0 },
  ultra: { base: 0.50, lowVolumeExtra: 0 },
};
const LOW_VOLUME_KM = 45;
const FULL_SHARE_KM = 65;

/**
 * On 3 or 4 runs a week the long run is mechanically a bigger share of the
 * week (Higdon's 3-day Novice 10K: 9 km of 21, 43 %). Holding it to the
 * 5-6 day share starved the long run of short-week plans.
 */
const FEW_DAYS_EXTRA: Record<number, number> = { 3: 0.10, 4: 0.05 };

/** Largest share of a week of `weeklyKm` the long run may take */
export function maxLongRunShare(weeklyKm: number, raceDistance: RaceDistance, daysPerWeek?: number, roadCeiling = 0.45): number {
  const { base, lowVolumeExtra } = MAX_LONG_RUN_SHARE[raceDistance];
  const t = Math.min(1, Math.max(0, (FULL_SHARE_KM - weeklyKm) / (FULL_SHARE_KM - LOW_VOLUME_KM)));
  const fewDays = daysPerWeek ? (FEW_DAYS_EXTRA[daysPerWeek] ?? 0) : 0;
  // Road plans never put more than 45 % of the week in one run (Higdon's
  // 3-day Novice 5K tops out at ~37 %); trail long runs are the specific
  // session and may go to 60 %.
  const ceiling = raceDistance === "trail" || raceDistance === "ultra" || raceDistance === "trail_short" ? 0.60 : roadCeiling;
  return Math.min(ceiling, base + lowVolumeExtra * t + fewDays);
}

/**
 * Clamp a long run to its share of the week. Returns the input untouched when
 * the weekly volume is unknown, so callers can pass through freely.
 */
export function capLongRunToWeeklyShare(
  longRunKm: number,
  weeklyKm: number,
  raceDistance: RaceDistance,
  daysPerWeek?: number,
  roadCeiling?: number,
): number {
  if (weeklyKm <= 0 || longRunKm <= 0) return longRunKm;
  const cap = weeklyKm * maxLongRunShare(weeklyKm, raceDistance, daysPerWeek, roadCeiling);
  return longRunKm <= cap ? longRunKm : roundKm(cap);
}

// ── Helpers ─────────────────────────────────────────────────────

function getRaceDistanceKm(raceDistance: RaceDistance): number {
  const distances: Record<RaceDistance, number> = {
    "5K": 5, "10K": 10, semi: 21.1, marathon: 42.195,
    trail_short: 30, trail: 60, ultra: 100,
  };
  return distances[raceDistance];
}

function roundKm(km: number): number {
  return Math.round(km * 2) / 2;
}
