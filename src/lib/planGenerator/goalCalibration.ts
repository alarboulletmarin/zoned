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
import type { AssistedPlanConfig, RaceDistance } from "@/types/plan";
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
 * Without a VMA the target says more about the runner than their level, and a
 * plan has to teach the pace it is for: 10 km in an hour used to be prepared
 * at 7:00/km. It is trusted from the level below theirs to well above it.
 */
const TRUSTED_VMA: Record<Difficulty, [number, number]> = {
  beginner: [8, 14.5],
  intermediate: [10.5, 16.5],
  advanced: [13, 19],
  elite: [15.5, 24],
};

/** Easy runs next to race pace: Higdon has them 30 to 90 seconds per mile slower */
const EASY_NEXT_TO_RACE = { min: 1.04, max: 1.12 };

/**
 * Threshold next to marathon pace, as Daniels' tables and the published plans
 * have it. Read from the VMA a marathon time asks for, it came out faster than
 * the same runner's 10K pace. A beginner's plan has no threshold session.
 */
const THRESHOLD_NEXT_TO_MARATHON = { min: 0.92, max: 0.955 };

/**
 * The paces a plan is built on: the runner's VMA, or the one their target asks
 * for. A slow half or marathon is raced at what the table calls easy, so the
 * easy runs start a step slower than the race pace.
 */
export function planPaces(
  { vma, runnerLevel = "intermediate", raceDistance, targetPaceMinKm }:
    Partial<Pick<AssistedPlanConfig, "vma" | "runnerLevel" | "raceDistance" | "targetPaceMinKm">>,
): TrainingPaces {
  if (!targetPaceMinKm || !raceDistance) return calculateTrainingPaces(vma, runnerLevel);
  const [lowest, highest] = TRUSTED_VMA[runnerLevel];
  const asked = vmaRequiredForPace(targetPaceMinKm, raceDistance, runnerLevel);
  const paces: TrainingPaces = vma
    ? calculateTrainingPaces(vma, runnerLevel)
    : { ...calculateTrainingPaces(Math.min(highest, Math.max(lowest, asked)), runnerLevel), estimated: true };
  const slowest = racePaceFor(paces, raceDistance, runnerLevel, targetPaceMinKm)?.max ?? 0;
  const E = { min: Math.max(paces.E.min, slowest * EASY_NEXT_TO_RACE.min), max: Math.max(paces.E.max, slowest * EASY_NEXT_TO_RACE.max) };
  if (vma || raceDistance !== "marathon" || runnerLevel === "beginner") return { ...paces, E };
  const T = { min: Math.max(paces.T.min, targetPaceMinKm * THRESHOLD_NEXT_TO_MARATHON.min), max: Math.max(paces.T.max, targetPaceMinKm * THRESHOLD_NEXT_TO_MARATHON.max) };
  return { ...paces, E, T };
}

/** How far above those paces a target may be: an estimate has already gone up to it */
const furthest = (paces: TrainingPaces) => (paces.estimated ? 1.01 : UNREALISTIC_DEMAND);

/**
 * A target that asks for more than one cycle can give or, without a VMA, for
 * more than the level lets us suppose: the answer says which.
 */
export function goalOutOfReach(config: {
  targetPaceMinKm?: number;
  vma?: number;
  raceDistance?: RaceDistance;
  runnerLevel?: Difficulty;
}): { required: number; vma: number; estimated: boolean } | null {
  const { targetPaceMinKm, raceDistance, runnerLevel } = config;
  if (!targetPaceMinKm || !raceDistance) return null;
  const paces = planPaces(config);
  const required = vmaRequiredForPace(targetPaceMinKm, raceDistance, runnerLevel);
  return required / paces.vma < furthest(paces) ? null : { required, vma: paces.vma, estimated: !!paces.estimated };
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
 * Race pace on the road: the target unless it is out of reach, the predicted
 * pace otherwise.
 *
 * The race sessions used a fixed zone per distance (threshold for a half),
 * 18 % faster than a 10 km/h VMA runner races. Without a target it never gets
 * as slow as the easy runs, like marathon pace. Returns undefined on trails, and for a
 * marathon without a target, whose M pace is already the predicted one.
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
  if (!targetPaceMinKm && raceDistance === "marathon") return undefined;
  const predicted = predictRaceMinutes(paces.vma, km, enduranceIndexFor(level)) / km;
  const pace = !targetPaceMinKm ? Math.min(paces.E.min / (1 + 2 * RACE_BAND), predicted)
    : demand <= furthest(paces) ? targetPaceMinKm
    : predicted;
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
