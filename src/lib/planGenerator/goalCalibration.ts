/**
 * Goal Calibration, let the target race time shape the plan
 *
 * The wizard collects a target pace, but it only ever reached the PDF and the
 * share link: a runner aiming for a 2h30 marathon and one aiming for 4h30 got
 * the exact same plan. Chasing a time the current fitness does not support
 * requires more volume, not just more hope, so the target pace now feeds the
 * volume model.
 *
 * The VMA a target requires is read from the race performance model
 * (Péronnet-Thibault), so it depends on the time the runner would spend on
 * the course and on their endurance, not on a fixed share per distance.
 */

import type { Difficulty } from "@/types";
import type { RaceDistance } from "@/types/plan";
import { ROAD_DISTANCE_KM, enduranceIndexFor, predictRaceMinutes, vmaFromRaceTime, type RoadDistance } from "@/lib/racePerformance";
import { calculateTrainingPaces, sessionTypeToIntensity, type DanielsIntensity, type TrainingPaces } from "./paceEngine";

/** How far the goal may push weekly volume, up or down */
const MIN_DEMAND = 0.95;
const MAX_DEMAND = 1.25;

/** Beyond this gap the goal is out of reach in one cycle, not just ambitious */
export const UNREALISTIC_DEMAND = 1.15;

/**
 * Trail courses are slower than the road for the same effort. The model works
 * on time, so a trail target pace is first brought back to a road-equivalent
 * speed before asking what VMA it needs.
 */
const TRAIL_TERRAIN_FACTOR: Partial<Record<RaceDistance, number>> = {
  trail_short: 0.85,
  trail: 0.80,
  ultra: 0.75,
};

function raceDistanceKm(raceDistance: RaceDistance): number {
  const distances: Record<RaceDistance, number> = {
    "5K": 5, "10K": 10, semi: 21.1, marathon: 42.195,
    trail_short: 30, trail: 60, ultra: 100,
  };
  return distances[raceDistance];
}

/**
 * VMA a runner needs to hold `paceMinKm` over `raceDistance`.
 */
export function vmaRequiredForPace(
  paceMinKm: number,
  raceDistance: RaceDistance,
  level?: Difficulty,
): number {
  if (paceMinKm <= 0) return 0;
  const distanceKm = raceDistanceKm(raceDistance);
  const minutes = paceMinKm * distanceKm;
  const terrain = TRAIL_TERRAIN_FACTOR[raceDistance] ?? 1;
  return vmaFromRaceTime(distanceKm, minutes, enduranceIndexFor(level)) / terrain;
}

/**
 * Volume multiplier implied by the target time.
 *
 * 1.0 means the goal matches current fitness. Above 1.0 the runner is reaching
 * for a time their current VMA does not support, which needs more training
 * volume. Returns 1 when either input is missing, so plans without a target
 * pace behave exactly as before.
 */
export function goalDemandFactor(
  targetPaceMinKm: number | undefined,
  vma: number | undefined,
  raceDistance: RaceDistance,
  level?: Difficulty,
): number {
  if (!targetPaceMinKm || !vma || vma <= 0) return 1;
  const required = vmaRequiredForPace(targetPaceMinKm, raceDistance, level);
  if (required <= 0) return 1;
  return Math.min(MAX_DEMAND, Math.max(MIN_DEMAND, required / vma));
}

/**
 * A target that asks for more than one cycle can give. Without a VMA, it is
 * judged against the level's fallback, the one the estimated paces come from,
 * and the answer says so.
 */
export function goalOutOfReach(config: {
  targetPaceMinKm?: number;
  vma?: number;
  raceDistance?: RaceDistance;
  runnerLevel?: Difficulty;
}): { required: number; vma: number; estimated: boolean } | null {
  const { targetPaceMinKm, raceDistance, runnerLevel } = config;
  if (!targetPaceMinKm || !raceDistance) return null;
  const { vma, estimated = false } = calculateTrainingPaces(config.vma, runnerLevel);
  if (goalDemandFactor(targetPaceMinKm, vma, raceDistance, runnerLevel) < UNREALISTIC_DEMAND) return null;
  return { required: vmaRequiredForPace(targetPaceMinKm, raceDistance, runnerLevel), vma, estimated };
}

/** The pace the race sessions of a plan are run at */
export interface RacePace {
  /** The band it takes the place of in the catalogue's race sessions */
  intensity: DanielsIntensity;
  min: number;
  max: number;
}

/** Half-width of the race pace band */
const RACE_BAND = 0.015;

/**
 * Race pace on the road: the target when it is within reach of the current
 * fitness, the predicted pace otherwise.
 *
 * The race sessions used a fixed zone per distance (threshold for a half),
 * 18 % faster than a 10 km/h VMA runner races. Like marathon pace, it never
 * gets as slow as the easy runs. Returns undefined on trails, and for a
 * marathon without a target, whose M pace is already the predicted one.
 *
 * Without a VMA, the threshold band is only the level's guess while the target
 * is the runner's own, and a half could come out faster than threshold. The
 * race pace of a half then stays within the threshold band at most, and a
 * marathon's below it.
 */
export function racePaceFor(
  paces: TrainingPaces,
  raceDistance: RaceDistance,
  level?: Difficulty,
  targetPaceMinKm?: number,
): RacePace | undefined {
  const km = ROAD_DISTANCE_KM[raceDistance as RoadDistance];
  if (!km) return undefined;
  const demand = targetPaceMinKm ? vmaRequiredForPace(targetPaceMinKm, raceDistance, level) / paces.vma : 0;
  const target = targetPaceMinKm && demand <= UNREALISTIC_DEMAND && demand >= 2 - UNREALISTIC_DEMAND
    ? targetPaceMinKm
    : undefined;
  if (!target && raceDistance === "marathon") return undefined;
  const slowest = paces.E.min / (1 + 2 * RACE_BAND);
  const threshold = !paces.estimated ? 0
    : raceDistance === "semi" ? paces.T.min
    : raceDistance === "marathon" ? paces.T.max
    : 0;
  const wanted = target ?? predictRaceMinutes(paces.vma, km, enduranceIndexFor(level)) / km;
  const pace = Math.min(slowest, Math.max(threshold / (1 - RACE_BAND), wanted));
  const round = (p: number) => Math.round(p * 100) / 100;
  return {
    intensity: sessionTypeToIntensity("race_specific", raceDistance),
    min: round(pace * (1 - RACE_BAND)),
    max: round(pace * (1 + RACE_BAND)),
  };
}

/**
 * Target time in minutes implied by a pace, for user-facing messages.
 */
export function targetTimeMinutes(paceMinKm: number, raceDistance: RaceDistance): number {
  return paceMinKm * raceDistanceKm(raceDistance);
}
