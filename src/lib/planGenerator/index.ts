import { LANGUAGES } from "@/i18n/languages";
/**
 * Plan Generator, Main orchestrator
 *
 * Generates complete evidence-based training plans from user configuration.
 * Integrates pace engine (Daniels), long run progression (Pfitzinger),
 * km-based volume with exponential taper (Mujika), and 80/20 validation (Seiler).
 *
 * Architecture:
 *   UserProfile → MacroCycle (phases) → volume and long run
 *   → progressions.ts (the sessions, step by step) → SessionBuilder (annotate)
 */

import type { TrainingPlan, PlanSession, AssistedPlanConfig, IntermediateGoal, PhaseRange, PlanWeek } from "@/types/plan";
import { RACE_DISTANCE_META } from "@/types/plan";
import { loadAllWorkouts } from "@/data/workouts";
import { calculatePhases, getPhaseForWeek } from "./phases";
import { DIFFICULTY_LEVELS } from "./selector";
import { placeDescents, placeTest, varyWritten } from "./variety";
import { calculateVolumeProgression } from "./volume";
import { easeWeekBeforeRace, generateRaceWeek, plainJogs, SHARPENER_MIN_DAYS_BEFORE_RACE, spaceSharpener } from "./raceWeek";
import {
  MIN_PLAN_WEEKS,
  MAX_PLAN_WEEKS,
  PURPOSE_CONFIGS,
  RECOVERY_LONG_RUN_PCT,
  RECOVERY_WEEK_VOLUME_PCT,
  MAX_WEEKLY_VOLUME_INCREASE,
  getGoalModifiers,
  EASY_RUN,
} from "./constants";
import { computeBlockLoad, predictRaceTime } from "./paceEngine";
import {
  calculateLongRunProgression,
  capLongRunToWeeklyShare,
  maxLongRunStep,
  MAX_COMFORTABLE_START,
  MAX_LONG_RUN_MINUTES,
} from "./longRunProgression";
import { buildSession, climbMinutesPerKm, isTrailDistance, steepenLongRuns, withFinalNotes, withRaceDayAdvice } from "./sessionBuilder";
import { getRaceLabel } from "./raceWeek";
import { addRaceRecovery } from "./raceRecovery";
import { buildWalkRunWeeks, RETURN_STEPS, usedToRun, walkRunEntry, WALK_RUN_DONE_KM, WALK_RUN_SESSIONS, WALK_RUN_STEPS } from "./walkRun";
import { goalDemandFactor, planPaces, racePaceFor } from "./goalCalibration";
import {
  firstStepWeek,
  writtenLongRunShare,
  maxGrowthOf,
  fitWrittenWeek,
  crowdsLongRun,
  growWithLongRun,
  hasRoomFor,
  supportLongRun,
  taperRacePace,
  LONGEST_LONG_RUN_KM,
  racePaceMinutes,
  BEGINNER_LONG_RUN_MIN,
  runsLittle,
  growOneByOne,
  keepWritten,
  LONG_RUN,
  LONG_RUN_WALK,
  aimsAtTime,
  MOST_OF_LONG,
  EASY_SHARE_OF_LONG,
  WALK_BREAKS_OVER_MIN,
  paceReminder,
  postponeBlocks,
  runByEffort,
  placeProgram,
  stepOf,
  stepSlot,
  writtenRaceWeek,
  writtenProgram,
  writtenWeek,
  writtenTaperWeeks,
  FIRST_LONG_RUN_SHARE,
  LONG_RUN_MIN_OF,
  LAST_TRAIL_LONG_RUN_MIN,
  LONG_LONG_RUN_MIN,
  racePaceLongRunKm,
  WRITTEN_LONG_RUN_SHARE,
  type WeeksBefore,
  blockMinutes,
} from "./progressions";
import { addDaysToDate, calculatePlanWeekCount, isoDayOfWeek, mondayOfDate, planWeekOfDate } from "@/lib/planDates";
import { intermediateGoalToWeekNumber } from "@/lib/intermediateGoalValidation";

// ── Helpers ────────────────────────────────────────────────────────

/**
 * Generate plan name for non-race plans.
 */
function generateNonRacePlanName(
  purpose: string,
  totalWeeks: number,
): { name: string; nameEn: string; nameIt: string; nameEs: string; nameDe: string } {
  const purposeConfig = PURPOSE_CONFIGS[purpose as keyof typeof PURPOSE_CONFIGS];
  if (purposeConfig) {
    return {
      name: `${purposeConfig.label}, ${totalWeeks} semaines`,
      nameEn: `${purposeConfig.labelEn}, ${totalWeeks} weeks`,
      nameIt: `${purposeConfig.labelIt}, ${totalWeeks} settimane`,
      nameEs: `${purposeConfig.labelEs}, ${totalWeeks} semanas`,
      nameDe: `${({ base_building: "Grundlagentraining", return_from_injury: "Wiedereinstieg nach Verletzung", beginner_start: "Laufeinstieg" } as Record<string, string>)[purpose]}, ${totalWeeks} Wochen`,
    };
  }
  return {
    name: `Plan ${totalWeeks} semaines`,
    nameEn: `${totalWeeks}-week Plan`,
    nameIt: `Piano di ${totalWeeks} settimane`,
    nameEs: `Plan de ${totalWeeks} semanas`,
    nameDe: `Trainingsplan für ${totalWeeks} Wochen`,
  };
}

/**
 * Calculate total weeks between plan start date and race date.
 * Uses the user-chosen start date (falls back to today if absent).
 */
function calculateTotalWeeks(startDate: string, raceDate: string): number {
  return calculatePlanWeekCount(startDate, raceDate);
}

/**
 * Generate plan name from config.
 */
function generatePlanName(config: AssistedPlanConfig): { name: string; nameEn: string; nameIt: string; nameEs: string; nameDe: string } {
  const distMeta = RACE_DISTANCE_META[config.raceDistance];
  const { it: distIt, es: distEs, de: distDe } = getRaceLabel(config.raceDistance);
  // At noon: midnight UTC is still the day before west of Greenwich.
  const raceDay = new Date(`${config.raceDate.split("T")[0]}T12:00:00`);
  const dateStr = raceDay.toLocaleDateString(LANGUAGES.fr.dateLocale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const dateStrEn = raceDay.toLocaleDateString(LANGUAGES.en.dateLocale, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const dateStrIt = raceDay.toLocaleDateString(LANGUAGES.it.dateLocale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const dateStrEs = raceDay.toLocaleDateString(LANGUAGES.es.dateLocale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const dateStrDe = raceDay.toLocaleDateString(LANGUAGES.de.dateLocale, { day: "numeric", month: "long", year: "numeric" });

  if (config.raceName) {
    return {
      name: `${distMeta.label} - ${config.raceName}`,
      nameEn: `${distMeta.labelEn} - ${config.raceName}`,
      nameIt: `${distIt} - ${config.raceName}`,
      nameEs: `${distEs} - ${config.raceName}`,
      nameDe: `${distDe} - ${config.raceName}`,
    };
  }

  return {
    name: `Plan ${distMeta.label} - ${dateStr}`,
    nameEn: `${distMeta.labelEn} Plan - ${dateStrEn}`,
    nameIt: `Piano ${distIt} - ${dateStrIt}`,
    nameEs: `Plan de ${distEs.toLowerCase()} - ${dateStrEs}`,
    nameDe: `${distDe}-Trainingsplan - ${dateStrDe}`,
  };
}

/**
 * Get phase label for a week.
 */
function getWeekLabel(
  weekNumber: number,
  totalWeeks: number,
  isRacePlan: boolean,
  isRecoveryWeek: boolean
): { weekLabel: string; weekLabelEn: string; weekLabelIt: string; weekLabelEs: string; weekLabelDe: string } {
  if (isRacePlan && weekNumber === totalWeeks) {
    return { weekLabel: "Semaine de course", weekLabelEn: "Race Week", weekLabelIt: "Settimana gara", weekLabelEs: "Semana de carrera", weekLabelDe: "Wettkampfwoche" };
  }
  if (isRecoveryWeek) {
    return { weekLabel: "Semaine de récupération", weekLabelEn: "Recovery Week", weekLabelIt: "Settimana di scarico", weekLabelEs: "Semana de descarga", weekLabelDe: "Erholungswoche" };
  }

  return {
    weekLabel: `S${weekNumber}`,
    weekLabelEn: `W${weekNumber}`,
    weekLabelIt: `S${weekNumber}`,
    weekLabelEs: `S${weekNumber}`,
    weekLabelDe: `W${weekNumber}`,
  };
}

// ── Walk-run start ─────────────────────────────────────────────────

async function walkRunPlan(
  entry: number,
  config: AssistedPlanConfig,
  totalWeeks: number,
  phases: PhaseRange[],
  { name, nameEn, nameIt, nameEs, nameDe }: Pick<TrainingPlan, "name" | "nameEn" | "nameIt" | "nameEs" | "nameDe">,
): Promise<TrainingPlan> {
  const weeks = buildWalkRunWeeks(entry, config, totalWeeks, phases, (n) => getWeekLabel(n, totalWeeks, false, false));
  if (config.includeStrength) {
    const { addStrengthSuggestions } = await import("./strengthIntegration");
    await addStrengthSuggestions(weeks, config.strengthFrequency ?? 2, "beginner");
  }
  return {
    id: crypto.randomUUID(),
    config: { ...config, daysPerWeek: WALK_RUN_SESSIONS },
    weeks,
    totalWeeks,
    phases,
    name,
    nameEn,
    nameIt,
    nameEs,
    nameDe,
    version: 2,
    peakWeeklyKm: Math.max(...weeks.map((w) => w.targetKm ?? 0)),
  };
}

/**
 * Back to running for someone who used to run: thirty minutes in a row in six
 * steps, as physiotherapists have it, then easy runs over the weeks left.
 */
async function walkRunReturnPlan(
  entry: number,
  config: AssistedPlanConfig,
  totalWeeks: number,
  phases: PhaseRange[],
  names: ReturnType<typeof generateNonRacePlanName>,
): Promise<TrainingPlan> {
  const steps = RETURN_STEPS.filter((step) => step >= entry).length;
  const plan = await walkRunPlan(entry, { ...config, includeStrength: false }, Math.min(steps, totalWeeks), phases, names);
  if (totalWeeks > steps) {
    const { E } = planPaces(config);
    const usual = await generatePlan({
      ...config,
      startDate: addDaysToDate(mondayOfDate(config.startDate ?? config.createdAt), steps * 7),
      totalWeeksOverride: Math.max(MIN_PLAN_WEEKS, totalWeeks - steps),
      daysPerWeek: WALK_RUN_SESSIONS,
      // What three times thirty minutes make at their own easy pace
      currentWeeklyKm: Math.max(WALK_RUN_DONE_KM, Math.round((WALK_RUN_SESSIONS * 30) / ((E.min + E.max) / 2))),
      currentLongRunKm: Math.round(30 / ((E.min + E.max) / 2)),
      includeStrength: false,
    });
    plan.weeks.push(...usual.weeks.slice(0, totalWeeks - steps).map((w) => ({
      ...w,
      weekNumber: w.weekNumber + steps,
      phase: getPhaseForWeek(w.weekNumber + steps, phases),
      ...getWeekLabel(w.weekNumber + steps, totalWeeks, false, w.isRecoveryWeek),
    })));
  }
  plan.peakWeeklyKm = Math.max(...plan.weeks.map((w) => w.targetKm ?? 0));
  for (const w of plan.weeks) w.volumePercent = Math.round(((w.targetKm ?? 0) / plan.peakWeeklyKm) * 100);
  if (config.includeStrength) {
    const { addStrengthSuggestions } = await import("./strengthIntegration");
    await addStrengthSuggestions(plan.weeks, config.strengthFrequency ?? 2, "beginner");
  }
  return { ...plan, totalWeeks };
}

/**
 * A race for someone who hardly runs: the steps up to thirty minutes in a row,
 * then the usual plan over the weeks left. With too few of them left to make a
 * plan, the steps last until the race and only its week comes from the usual
 * generator, its jogs replaced by the step already reached.
 */
async function walkRunRacePlan(
  entry: number,
  config: AssistedPlanConfig,
  totalWeeks: number,
): Promise<TrainingPlan> {
  const stepWeeks = WALK_RUN_STEPS - entry;
  const enoughLeft = totalWeeks - stepWeeks >= MIN_PLAN_WEEKS;
  const usualWeeks = enoughLeft ? totalWeeks - stepWeeks : MIN_PLAN_WEEKS;
  const skipped = totalWeeks - usualWeeks;
  const start = config.startDate ?? config.createdAt;
  const usual = await generatePlan({
    ...config,
    startDate: skipped > 0 ? addDaysToDate(mondayOfDate(start), skipped * 7) : config.startDate,
    totalWeeksOverride: usualWeeks,
    daysPerWeek: WALK_RUN_SESSIONS,
    currentWeeklyKm: WALK_RUN_DONE_KM,
    currentLongRunKm: undefined,
    raceRecovery: false,
  });

  // The steps are all base: they climb until the race, nothing tapers before it.
  const phases: PhaseRange[] = enoughLeft
    ? usual.phases.map((p, i) => ({ ...p, startWeek: i === 0 ? 1 : p.startWeek + skipped, endWeek: p.endWeek + skipped }))
    : [{ phase: "base", startWeek: 1, endWeek: totalWeeks - 1 }, { phase: "taper", startWeek: totalWeeks, endWeek: totalWeeks }];
  const kept = usual.weeks.slice(enoughLeft ? 0 : -1).map((w) => ({
    ...w,
    weekNumber: w.weekNumber + skipped,
    ...(w.weekNumber < usualWeeks && getWeekLabel(w.weekNumber + skipped, totalWeeks, true, w.isRecoveryWeek)),
  }));
  // The strength waits for the tune-up races, which move the days it goes between
  const plan = await walkRunPlan(entry, { ...config, includeStrength: false }, totalWeeks - kept.length, phases, usual);
  if (!enoughLeft) {
    const race = kept[0];
    const step = plan.weeks.at(-1)!.sessions.filter((s) => s.sessionType !== "strength");
    let next = 0;
    race.sessions = race.sessions.map((s) =>
      s.workoutId === "__race_day__" || s.sessionType === "strength"
        ? s
        : { ...structuredClone(step[next++ % step.length]), dayOfWeek: s.dayOfWeek });
    race.targetKm = race.sessions.reduce((sum, s) => sum + (s.workoutId === "__race_day__" ? 0 : s.targetDistanceKm ?? 0), 0);
  }
  const { applyIntermediateRaces } = await import("./intermediateRaceWeek");
  const allWorkouts = await loadAllWorkouts();
  const own = new Set(plan.weeks.flatMap((w) => w.sessions.map((s) => s.workoutId)));
  const stepOf = new Map(plan.weeks.map((w) => [w, structuredClone(w.sessions[0])]));
  applyIntermediateRaces(plan.weeks, config, allWorkouts);
  if (!enoughLeft) {
    const { E } = planPaces(config);
    const raceDay = kept[0].sessions.find((s) => s.workoutId === "__race_day__")!.dayOfWeek;
    easeWeekBeforeRace(plan.weeks.at(-1)!, raceDay, config.raceDistance!, plainJogs(allWorkouts, config.runnerLevel), (E.min + E.max) / 2);
  }
  // The jogs brought in around a race would be the first ones without walking:
  // they keep their length and become the step of their week.
  for (const week of plan.weeks) {
    week.sessions = week.sessions.map((s) => s.workoutId.startsWith("__") || own.has(s.workoutId) ? s : {
      ...stepOf.get(week)!,
      dayOfWeek: s.dayOfWeek,
      estimatedDurationMin: s.estimatedDurationMin,
      targetDurationMin: s.targetDurationMin,
      targetDistanceKm: s.targetDistanceKm,
      loadScore: s.loadScore,
    });
  }
  if (config.includeStrength) {
    const { addStrengthSuggestions } = await import("./strengthIntegration");
    await addStrengthSuggestions(plan.weeks, config.strengthFrequency ?? 2, "beginner");
  }

  const weeks = [...plan.weeks, ...kept];
  const peakWeeklyKm = Math.max(...weeks.map((w) => w.targetKm ?? 0));
  const joined: TrainingPlan = {
    ...usual,
    config: { ...config, daysPerWeek: WALK_RUN_SESSIONS },
    weeks: weeks.map((w) => ({
      ...w,
      phase: getPhaseForWeek(w.weekNumber, phases),
      volumePercent: Math.round(((w.targetKm ?? 0) / peakWeeklyKm) * 100),
    })),
    totalWeeks,
    phases,
    peakWeeklyKm,
  };
  return config.raceRecovery !== false ? addRaceRecovery(joined) : joined;
}

// ── Main orchestrator ──────────────────────────────────────────────

/**
 * Generate a complete training plan from user configuration.
 *
 * Supports both race-targeted plans and non-race plans (base building,
 * return from injury, beginner start).
 *
 * v2 Algorithm:
 * 1. Determine total weeks (from race date or manual override)
 * 2. Validate week count
 * 3. Resolve plan purpose and effective race distance
 * 4. Calculate training paces, phases, volume, long run progression
 * 5. Build weeks with session builder
 * 6. Return complete plan with v2 metadata
 */
export async function generatePlan(config: AssistedPlanConfig): Promise<TrainingPlan> {
  const plan = await buildPlan(config);
  const { planPurpose = "race", raceDistance, trainingGoal } = config;
  const learnsAPace = planPurpose === "race" && trainingGoal !== "finish" && (raceDistance === "semi" || raceDistance === "marathon");
  if (!learnsAPace || !runsLittle(config)) return plan;
  // A small week has no room for both: the harder sessions wait, when the longest run is clearly longer for it
  const waiting = await buildPlan(config, true);
  return longestRunMin(waiting) >= longestRunMin(plan) + 10 ? waiting : plan;
}

const longestRunMin = (plan: TrainingPlan) =>
  Math.max(0, ...plan.weeks.flatMap((w) => w.sessions.filter((s) => s.sessionType === "long_run").map((s) => s.estimatedDurationMin)));

/** Minutes of long run past which the easy runs of a marathon no longer grow */
const LONG_ENOUGH_ALONE_MIN = 150;

function resize(s: PlanSession, minutes: number, pace: number): void {
  s.estimatedDurationMin = s.targetDurationMin = minutes;
  s.targetDistanceKm = Math.round((minutes / pace) * 2) / 2;
  s.loadScore = computeBlockLoad(minutes, 2);
}

async function buildPlan(config: AssistedPlanConfig, stepsWait = false): Promise<TrainingPlan> {

  const purpose = config.planPurpose ?? "race";
  const isRacePlan = purpose === "race";
  const purposeConfig = !isRacePlan ? PURPOSE_CONFIGS[purpose] : null;

  // Step 1: Calculate total weeks
  let totalWeeks: number;
  if (config.totalWeeksOverride && config.totalWeeksOverride > 0) {
    // Manual override (non-race plans or user preference)
    totalWeeks = config.totalWeeksOverride;
  } else if (config.raceDate) {
    const todayIso = new Date().toISOString().split("T")[0];
    totalWeeks = calculateTotalWeeks(config.startDate ?? todayIso, config.raceDate);
  } else if (purposeConfig) {
    totalWeeks = purposeConfig.defaultWeeks;
  } else {
    throw new Error("Date de course ou durée du plan requise.");
  }

  // Step 2: Validate
  const minWeeks = purposeConfig?.minWeeks ?? MIN_PLAN_WEEKS;
  const maxWeeks = purposeConfig?.maxWeeks ?? MAX_PLAN_WEEKS;
  if (totalWeeks < minWeeks) {
    throw new Error(
      `Le plan nécessite au moins ${minWeeks} semaines (${totalWeeks} disponibles).`
    );
  }
  if (totalWeeks > maxWeeks) {
    throw new Error(
      `Le plan est limité à ${maxWeeks} semaines (${totalWeeks} demandées).`
    );
  }

  // Step 3: Resolve effective race distance (non-race plans use a fallback)
  const effectiveDistance = config.raceDistance
    ?? purposeConfig?.fallbackDistance
    ?? "10K";

  // Step 4: Calculate training paces (Daniels-based)
  const paces = planPaces(config);

  // Step 5: Calculate phases
  const trainingGoal = config.trainingGoal;
  const program = writtenProgram(config);
  // Back after an injury, or after years without running
  const isComingBack = purpose === "return_from_injury" || (purpose === "beginner_start" && config.runnerLevel !== "beginner");
  const pastBeginner = !isComingBack && config.runnerLevel !== "beginner" ? config.runnerLevel : undefined;

  let phases;
  if (purposeConfig) {
    // Non-race plans: use purpose-specific phase distribution (no taper)
    const pc = purposeConfig.phases;
    const availableWeeks = totalWeeks;
    let baseWeeks = Math.max(1, Math.round(availableWeeks * pc.base));
    let buildWeeks = Math.max(1, Math.round(availableWeeks * pc.build));
    let peakWeeks = availableWeeks - baseWeeks - buildWeeks;
    // Ensure all phases have at least 1 week and total equals availableWeeks
    if (peakWeeks < 1) {
      peakWeeks = 1;
      const excess = baseWeeks + buildWeeks + peakWeeks - availableWeeks;
      if (excess > 0) {
        if (baseWeeks >= buildWeeks && baseWeeks > 1) {
          baseWeeks = Math.max(1, baseWeeks - excess);
        } else if (buildWeeks > 1) {
          buildWeeks = Math.max(1, buildWeeks - excess);
        }
      }
    }

    phases = [];
    let w = 1;
    phases.push({ phase: "base" as const, startWeek: w, endWeek: w + baseWeeks - 1 });
    w += baseWeeks;
    phases.push({ phase: "build" as const, startWeek: w, endWeek: w + buildWeeks - 1 });
    w += buildWeeks;
    if (peakWeeks > 0) {
      phases.push({ phase: "peak" as const, startWeek: w, endWeek: w + peakWeeks - 1 });
    }
  } else {
    phases = calculatePhases(totalWeeks, effectiveDistance, trainingGoal, writtenTaperWeeks(effectiveDistance, config));
  }

  // Someone who hardly runs starts by walking and running, below the volume
  // model's floor. No pace, no key session: the steps are the plan.
  const walkRunStep = walkRunEntry(config);
  if (walkRunStep !== null) {
    if (isRacePlan) return walkRunRacePlan(walkRunStep, config, totalWeeks);
    const start = usedToRun(config) ? walkRunReturnPlan : walkRunPlan;
    return start(walkRunStep, config, totalWeeks, phases, generateNonRacePlanName(purpose, totalWeeks));
  }

  // Compute intermediate race week numbers for long run awareness
  // For long races (>= semi / 21.1km), also include week+1 to force step-back
  const racesWithWeekAfter = (isFollowedByLight: (goal: IntermediateGoal, distKm: number) => boolean) =>
    isRacePlan && config.intermediateGoals?.length
      ? config.intermediateGoals.flatMap(g => {
          const wk = intermediateGoalToWeekNumber(g.raceDate, config.startDate ?? config.createdAt);
          return isFollowedByLight(g, RACE_DISTANCE_META[g.raceDistance]?.distanceKm ?? 10) ? [wk, wk + 1] : [wk];
        })
      : undefined;
  const intermediateRaceWeeks = racesWithWeekAfter((_, distKm) => distKm >= 21.1);
  // The week after a race of priority A has no hard session either: the steps are placed around it
  const weeksWithoutSteps = racesWithWeekAfter((g, distKm) => distKm >= 21.1 || g.priority === "A");

  // Step 6: Calculate volume progression.
  // The purpose multiplier is passed in so it scales the reference table only:
  // applying it afterwards also shrank the volume the runner reported doing.
  const volumeMultiplier = purposeConfig?.volumeMultiplier ?? 1;
  const volumeProgression = calculateVolumeProgression(
    totalWeeks,
    phases,
    effectiveDistance,
    config.runnerLevel,
    config.currentWeeklyKm,
    trainingGoal,
    config.daysPerWeek,
    volumeMultiplier,
    // A target race time that current fitness does not support needs volume
    isRacePlan
      ? goalDemandFactor(config.targetPaceMinKm, config.vma, effectiveDistance, config.runnerLevel)
      : 1,
    purposeConfig?.startVolumeMultiplier,
    intermediateRaceWeeks ?? [],
    pastBeginner && maxGrowthOf(pastBeginner, effectiveDistance),
  );

  // Step 7: Calculate training paces (already done above)
  const taperPhase = phases.find(p => p.phase === "taper");
  const taperWeekCount = taperPhase
    ? (taperPhase.endWeek - taperPhase.startWeek + 1)
    : 0;

  // Whoever runs 25 km in three runs is used to more than a beginner's opening
  // long run. Unsaid, it is taken to be 12 km at most.
  const usualRunKm = (config.currentWeeklyKm ?? 0) / config.daysPerWeek;
  const usualLongRunKm = Math.min(12, usualRunKm * 1.2);
  // Said, it is at least one of the usual runs: 60 km a week never went with a longest run of 3 km
  const longestKm = config.currentLongRunKm && Math.max(config.currentLongRunKm, Math.round(usualRunKm));
  const opensHigher = usualLongRunKm > Math.max(MAX_COMFORTABLE_START[config.runnerLevel], (config.currentWeeklyKm ?? 0) * 0.25);
  const easyPace = (paces.E.min + paces.E.max) / 2;
  // Hills count in the time of the long run, and that time is what is capped
  const climbPace = climbMinutesPerKm(effectiveDistance, config.elevationGain);
  const longRunPace = easyPace + climbPace;
  // A short trail with a real climb lasts four hours or so: its longest run has to come closer to that
  const hillyMinutes = effectiveDistance === "trail_short" && pastBeginner === "intermediate" && (config.elevationGain ?? 0) >= 1000 ? 20 : 0;
  const longRunMinutes = ((pastBeginner && LONG_RUN_MIN_OF[pastBeginner][effectiveDistance]) ?? MAX_LONG_RUN_MINUTES[effectiveDistance]) + hillyMinutes;
  const longRunTargets = calculateLongRunProgression(
    totalWeeks,
    effectiveDistance,
    config.runnerLevel,
    taperWeekCount,
    paces,
    // Declared on the flat, it is the same time on the hills, not the same distance
    longestKm ? (longestKm * easyPace) / longRunPace : opensHigher ? usualLongRunKm : undefined,
    trainingGoal,
    intermediateRaceWeeks,
    Math.max(0, ...volumeProgression.map((v) => v.targetKm)),
    volumeProgression[0]?.targetKm,
    volumeProgression.filter((v) => v.isRecoveryWeek).map((v) => v.weekNumber),
    (longRunMinutes * easyPace) / longRunPace,
    pastBeginner ? 1 : undefined,
  );
  const isLoadWeek = (week: number) =>
    volumeProgression.some((v) => v.weekNumber === week && !v.isRecoveryWeek) && getPhaseForWeek(week, phases) !== "taper";
  const isMarathon = isRacePlan && effectiveDistance === "marathon";
  const isFirstMarathon = isMarathon && config.runnerLevel === "beginner";
  // Past two and a half hours, a beginner's long run is the hard session of its week. The pick-ups stop there; a pace to learn goes on in the weeks whose long run is shorter
  const easyWeeks: number[] = [];
  if (isFirstMarathon) {
    let last = 0;
    for (const { weekNumber, targetKm } of volumeProgression.filter((v) => isLoadWeek(v.weekNumber))) {
      const minutes = Math.round((longRunPace * capLongRunToWeeklyShare(longRunTargets[weekNumber - 1].distanceKm, targetKm, effectiveDistance, config.daysPerWeek, WRITTEN_LONG_RUN_SHARE[effectiveDistance])) / 5) * 5;
      const isShorter = last >= LONG_LONG_RUN_MIN && isLoadWeek(weekNumber - 1) && isLoadWeek(weekNumber + 1);
      const isPickUps = !program.main.some((step) => racePaceMinutes(step) > 0);
      if (minutes >= BEGINNER_LONG_RUN_MIN && (!isShorter || isPickUps)) easyWeeks.push(weekNumber);
      last = isShorter ? 0 : minutes;
    }
  }
  const plannedLongRunKm = ({ weekNumber, targetKm }: { weekNumber: number; targetKm: number }) =>
    Math.min(longRunTargets[weekNumber - 1].distanceKm, targetKm * writtenLongRunShare(effectiveDistance, config.daysPerWeek));
  const placed = placeProgram(program, volumeProgression, phases, weeksWithoutSteps,
    {
      runnerLevel: config.runnerLevel,
      kmPerRun: volumeProgression[0].targetKm / config.daysPerWeek,
      firstWeek: purposeConfig ? Math.max(3, purposeConfig.firstKeySessionWeek) : firstStepWeek(config),
      easyWeeks,
      firstLongest: volumeProgression.find((v) => isLoadWeek(v.weekNumber)
        && plannedLongRunKm(v) >= Math.min(LONGEST_LONG_RUN_KM, Math.max(...volumeProgression.map(plannedLongRunKm)) * 0.88))?.weekNumber,
    },
    (week) => {
      // The longest one so far: the week before may be a light one
      return easyPace * racePaceLongRunKm(Math.max(...volumeProgression.slice(0, week - 1).map(plannedLongRunKm)), easyPace);
    });
  const racePace = isRacePlan
    ? racePaceFor(paces, effectiveDistance, config.runnerLevel, config.targetPaceMinKm)
    : undefined;

  // Step 8: Load all workouts
  const allWorkouts = await loadAllWorkouts();

  // Step 9: Build weeks
  const weeks: PlanWeek[] = [];
  let peakWeeklyKm = 0;
  /** Km actually delivered by the last load week, anchors the ramp cap */
  let lastLoadWeekKm = 0;
  /** Highest km actually delivered so far, anchors recovery and taper weeks */
  let deliveredPeakKm = 0;
  const goalMods = getGoalModifiers(trainingGoal);
  const recoveryPct = goalMods.recoveryVolumePct > 0 ? goalMods.recoveryVolumePct : RECOVERY_WEEK_VOLUME_PCT;
  let peakLongRunKm = 0;
  /** What a beginner's written week builds on */
  let before: WeeksBefore | undefined;
  /** The last step of the program the runner has met, and whether one had to wait for a bigger week */
  let stepReached = -1;
  let stepWaited = false;
  let justWaited = false;

  for (let weekNum = 1; weekNum <= totalWeeks; weekNum++) {
    const phase = getPhaseForWeek(weekNum, phases);
    const volumeInfo = volumeProgression.find(v => v.weekNumber === weekNum);
    const volumePercent = volumeInfo?.volumePercent ?? 80;
    const targetKm = volumeInfo?.targetKm ?? 0;
    const isRecoveryWeek = volumeInfo?.isRecoveryWeek ?? false;
    const rawLongRunTarget = longRunTargets.find(lr => lr.weekNumber === weekNum);
    const lastLongRun = weeks.at(-1)?.sessions.find((s) => s.sessionType === "long_run");
    /** Between two of close to three hours, a long run is a shorter one */
    const isShorterLongRun = !!placed.long.has(weekNum) || (isLoadWeek(weekNum) && isLoadWeek(weekNum + 1)
      && (lastLongRun?.estimatedDurationMin ?? 0) >= LONG_LONG_RUN_MIN && lastLongRun!.targetDistanceKm! >= (before?.longRunKm ?? 0) * 0.9);
    const aTenthMoreKm = before ? before.weekKm * 1.1 : Infinity;
    // No week lets the long run swallow most of its volume, and none stretches
    // it far past the longest one so far.
    const longRunTarget = rawLongRunTarget
      ? (() => {
          // Written, it never goes back down between two light weeks
          const least = isLoadWeek(weekNum) && !isShorterLongRun && !rawLongRunTarget.isStepBack ? before?.longRunKm ?? 0 : 0;
          const capped = Math.max(least, Math.min(
            isComingBack ? Math.min(rawLongRunTarget.distanceKm, Math.min(targetKm, aTenthMoreKm) * (config.daysPerWeek > 3 ? 0.4 : 0.45))
            : pastBeginner && weekNum > 1
              ? Math.min(rawLongRunTarget.distanceKm, targetKm * writtenLongRunShare(effectiveDistance, config.daysPerWeek))
              : capLongRunToWeeklyShare(
                rawLongRunTarget.distanceKm,
                targetKm,
                effectiveDistance,
                config.daysPerWeek,
                weekNum === 1 && !config.currentLongRunKm ? FIRST_LONG_RUN_SHARE
                  : WRITTEN_LONG_RUN_SHARE[effectiveDistance],
              ),
            isShorterLongRun ? (placed.long.has(weekNum) ? racePaceLongRunKm(peakLongRunKm, easyPace) : peakLongRunKm * RECOVERY_LONG_RUN_PCT)
              : peakLongRunKm > 0 ? peakLongRunKm + maxLongRunStep(peakLongRunKm) : Infinity,
            // Two weeks before a marathon, the longest one is behind
            isMarathon && phase === "taper" ? racePaceLongRunKm(peakLongRunKm, easyPace) : Infinity,
            isTrailDistance(effectiveDistance) ? (isRacePlan && weekNum === totalWeeks - 1 ? LAST_TRAIL_LONG_RUN_MIN : longRunMinutes) / longRunPace : Infinity,
          ));
          const ratio = rawLongRunTarget.distanceKm > 0
            ? capped / rawLongRunTarget.distanceKm
            : 1;
          return {
            ...rawLongRunTarget,
            // On a mountain half a kilometre is five minutes: rounded up, it broke the cap in time
            distanceKm: (climbPace ? Math.floor(capped * 2) : Math.round(capped * 2)) / 2,
            durationMin: Math.round(rawLongRunTarget.durationMin * ratio),
          };
        })()
      : rawLongRunTarget;

    // The long run did not grow enough for its blocks: it stays easy, and they come at the next one
    const blocks = placed.long.get(weekNum);
    if (blocks && longRunTarget && !hasRoomFor(blocks, longRunTarget.distanceKm * easyPace)) postponeBlocks(placed, weekNum, longRunTarget.distanceKm * easyPace);
    // What the estimate missed: beside a new longest run of a beginner, the harder session goes, and the next ones wait their turn
    if (isFirstMarathon && isLoadWeek(weekNum) && !isShorterLongRun && longRunTarget && Math.round((longRunTarget.distanceKm * longRunPace) / 5) * 5 >= BEGINNER_LONG_RUN_MIN && placed.main.delete(weekNum)) stepWaited = true;
    const tapersRacePace = phase === "taper" && weekNum < totalWeeks && weeks.some((w) => placed.long.has(w.weekNumber));
    if (tapersRacePace && longRunTarget) {
      const most = Math.max(...weeks.flatMap((w) => w.sessions.map((s) => racePaceMinutes(stepOf(s)))));
      const index = weekNum - (totalWeeks - taperWeekCount) - 1;
      taperRacePace(placed, program.long!, most, weekNum, index, longRunTarget.distanceKm * easyPace, config.runnerLevel);
    }

    // Track peaks (will be recalculated from actual sessions below)
    if (longRunTarget && longRunTarget.distanceKm > peakLongRunKm) {
      peakLongRunKm = longRunTarget.distanceKm;
    }

    // Race week (last week), only for race plans
    if (weekNum === totalWeeks && isRacePlan) {
      // La course tombe le jour de sa date quand elle est dans la dernière
      // semaine du plan, pas le jour de la sortie longue : une course du
      // samedi avec des sorties longues le dimanche mettait le drapeau au
      // lendemain. Une durée forcée (`totalWeeksOverride`) peut détacher le
      // plan de la date ; on garde alors le jour de la sortie longue.
      const raceInLastWeek =
        !!config.raceDate &&
        planWeekOfDate(config.startDate ?? config.createdAt, config.raceDate) === totalWeeks;
      const raceDay = raceInLastWeek ? isoDayOfWeek(config.raceDate) : config.longRunDay;
      const jogs = writtenRaceWeek(config, effectiveDistance, raceDay, targetKm, easyPace, weeks.at(-1));
      const reminder = jogs.length > 1 && raceDay - jogs[0].dayOfWeek >= SHARPENER_MIN_DAYS_BEFORE_RACE
        && paceReminder(placed, config, jogs[0].dayOfWeek);
      const built = reminder && buildSession({
        slot: reminder, raceDistance: effectiveDistance, allWorkouts, paces, racePace,
      });
      if (built) jogs[0] = built;
      const raceWeek = generateRaceWeek(weekNum, effectiveDistance, raceDay, jogs);
      // Report what is actually scheduled, not the model's target: race week
      // announced 30 km for two 25-minute jogs. The race itself is an event,
      // not training volume, so it stays out of the weekly total.
      raceWeek.targetKm = Math.round(
        raceWeek.sessions.reduce((sum, s) => {
          if (s.workoutId === "__race_day__") return sum;
          if (s.targetDistanceKm && s.targetDistanceKm > 0) return sum + s.targetDistanceKm;
          return sum + s.estimatedDurationMin / easyPace;
        }, 0),
      );
      raceWeek.weeklyLoadScore = Math.round(
        raceWeek.sessions.reduce((sum, s) => sum + (s.loadScore ?? 0), 0),
      );
      weeks.push(raceWeek);
      continue;
    }

    const labels = getWeekLabel(weekNum, totalWeeks, isRacePlan, isRecoveryWeek);

    // Bring the week onto the volume model's target by resizing its easy runs.
    // Without this the catalogue's session durations set the weekly volume and
    // the planned progression never reaches the runner.
    //
    // The target is also capped against what the previous load week actually
    // delivered. High targets (130km+ over 6 sessions) exceed what the workout
    // catalogue can produce, and chasing them week by week made the delivered
    // volume swing by up to 50% between neighbouring weeks. Growing from what
    // was really run keeps the progression smooth even when the ceiling binds.
    //
    // Recovery and taper weeks are anchored on what was delivered, not on the
    // model: when the catalogue could not reach the model's load weeks, a
    // "recovery" week at 82 % of the model sat above the delivered load
    // weeks, and the semi-marathon plan had drop-back weeks heavier than the
    // weeks around them.
    let fitTargetKm = targetKm;
    if (isRecoveryWeek && lastLoadWeekKm > 0) {
      fitTargetKm = Math.min(targetKm, Math.round(lastLoadWeekKm * recoveryPct));
    } else if (phase === "taper" && deliveredPeakKm > 0) {
      fitTargetKm = Math.min(targetKm, Math.round(deliveredPeakKm * (volumePercent / 100)));
    } else if (isShorterLongRun) {
      // The other runs stay as they were
      fitTargetKm = Math.round(before!.weekKm) - (before!.longRunKm - longRunTarget!.distanceKm);
    } else if (lastLoadWeekKm > 0) {
      fitTargetKm = Math.min(targetKm, Math.round(lastLoadWeekKm * (1 + MAX_WEEKLY_VOLUME_INCREASE)));
    }

    const build = () => writtenWeek(program, placed, weekNum, config.daysPerWeek, config.longRunDay).flatMap((slot) => buildSession({
      slot,
      raceDistance: effectiveDistance,
      allWorkouts,
      paces,
      racePace,
      elevationGain: config.elevationGain,
      targetLongRunKm: longRunTarget?.distanceKm,
      targetLongRunMin: longRunTarget?.durationMin,
    }) ?? []);

    const fitted = () => {
      const list = build();
      fitWrittenWeek(list, fitTargetKm, easyPace, isLoadWeek(weekNum), before, config.runnerLevel, longRunPace, longRunMinutes);
      if (isMarathon && pastBeginner && config.daysPerWeek === 4 && before && isLoadWeek(weekNum)) growWithLongRun(list, before, easyPace, pastBeginner);
      if (isFirstMarathon) {
        const spareKm = (before ? before.weekKm * 1.15 : 0) - list.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0);
        const leastKm = isLoadWeek(weekNum) && !isShorterLongRun ? before?.longRunKm ?? Infinity : 0;
        supportLongRun(list, lastLongRun?.estimatedDurationMin ?? 0, config.longRunDay, spareKm, leastKm, easyPace, longRunPace);
        // The last long run is a rehearsal of the race, walk breaks included
        const longRun = list.find((s) => s.sessionType === "long_run")!;
        if (weekNum === totalWeeks - 1 && weeks.some((w) => w.sessions.some((s) => s.workoutId === LONG_RUN_WALK))) longRun.workoutId = LONG_RUN_WALK;
      }
      if (isRacePlan && effectiveDistance === "10K" && program.taper && before) {
        const long = list.find((s) => s.sessionType === "long_run")!;
        // A shorter specific session also means a shorter taper, not more easy volume around it.
        const most = Math.min(Math.round(before.longRunKm * longRunPace / 5) * 5 + 10,
          phase === "taper" && placed.main.get(weekNum) === "RP-018 x4" ? Math.max(35, long.estimatedDurationMin - 10) : Infinity);
        if (long.estimatedDurationMin > most) {
          long.estimatedDurationMin = long.targetDurationMin = most;
          long.targetDistanceKm = Math.floor(most / longRunPace * 2) / 2;
          long.loadScore = computeBlockLoad(most, 2);
          if (long.workoutId === LONG_RUN_WALK && most <= 90) long.workoutId = LONG_RUN;
        }
        if (long.estimatedDurationMin >= longRunMinutes) long.targetDistanceKm = Math.min(long.targetDistanceKm!, Math.floor(long.estimatedDurationMin / longRunPace * 2) / 2);
      }
      return list;
    };
    const planned = program.main.indexOf(placed.main.get(weekNum) ?? "");
    const hold = (at: number) => placed.main.set(weekNum, program.main[at]);
    // One step at a time: once one waited, the next ones wait too
    if (stepWaited && planned > stepReached && !tapersRacePace) hold(isLoadWeek(weekNum) ? stepReached + 1 : stepReached);
    let sessions = fitted();
    // Performing opens a step further on: on a small week that alone was a quarter more
    const kmOf = (list: typeof sessions) => list.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0);
    if (program.ahead && before && stepReached < 0 && planned > 0 && isLoadWeek(weekNum) && kmOf(sessions) > before.weekKm * 1.15) {
      hold(planned - 1);
      stepWaited = true;
      sessions = fitted();
    }
    // Aiming at a time took half an hour off the longest run of whoever runs little: the harder session gives way first
    // Never twice in a row: the pace of the race still has to be met before it.
    const hasComeEnough = weeks.filter((w) => isLoadWeek(w.weekNumber) && placed.main.get(w.weekNumber) === program.main[stepReached]).length >= (program.weeksPerStep ?? Infinity);
    if (stepsWait && isLoadWeek(weekNum) && planned > stepReached && stepReached >= 0
      && !justWaited && !hasComeEnough && rawLongRunTarget && !isShorterLongRun
      && crowdsLongRun(sessions, Math.min(rawLongRunTarget.distanceKm, fitTargetKm * writtenLongRunShare(effectiveDistance, config.daysPerWeek)), effectiveDistance)) {
      hold(stepReached);
      stepWaited = justWaited = true;
      sessions = fitted();
    } else if (isLoadWeek(weekNum)) {
      justWaited = false;
    }
    if (isLoadWeek(weekNum)) stepReached = Math.max(stepReached, program.main.indexOf(placed.main.get(weekNum) ?? ""));
    if (isComingBack && isLoadWeek(weekNum)) growOneByOne(sessions, Math.min(fitTargetKm, aTenthMoreKm), easyPace);
    const longRun = sessions.find((s) => s.sessionType === "long_run")!;
    const weekKm = sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0);
    if (isLoadWeek(weekNum) && !isShorterLongRun) {
      before = {
        easyMin: before?.easyMin ?? sessions.find((s) => s.workoutId === EASY_RUN)!.estimatedDurationMin,
        weekKm: Math.max(weekKm, before?.weekKm ?? 0),
        longRunKm: Math.max(longRun.targetDistanceKm!, before?.longRunKm ?? 0),
      };
    }
    if (longRunTarget) longRunTarget.distanceKm = longRun.targetDistanceKm!;
    peakLongRunKm = before?.longRunKm ?? peakLongRunKm;

    // Recompute from the fitted sessions
    const weeklyLoadScore = sessions.reduce((sum, s) => sum + (s.loadScore ?? 0), 0);
    const weeklyKmFromSessions = sessions.reduce((sum, s) => {
      if (s.targetDistanceKm && s.targetDistanceKm > 0) return sum + s.targetDistanceKm;
      return sum + (s.estimatedDurationMin / easyPace);
    }, 0);
    const actualKm = Math.round(weeklyKmFromSessions);
    if (!isRecoveryWeek && phase !== "taper" && !isShorterLongRun) {
      lastLoadWeekKm = actualKm;
      deliveredPeakKm = Math.max(deliveredPeakKm, actualKm);
    }

    weeks.push({
      weekNumber: weekNum,
      phase,
      isRecoveryWeek,
      volumePercent,
      sessions,
      weekLabel: labels.weekLabel,
      weekLabelEn: labels.weekLabelEn,
      weekLabelIt: labels.weekLabelIt,
      weekLabelEs: labels.weekLabelEs,
      weekLabelDe: labels.weekLabelDe,
      // v2 fields, targetKm reflects the sessions actually scheduled
      targetKm: actualKm,
      targetLongRunKm: longRunTarget?.distanceKm,
      weeklyLoadScore: Math.round(weeklyLoadScore),
    });
  }

  const built = new Map(weeks.flatMap((w) => w.sessions).map((s) => [stepOf(s), structuredClone(s)]));

  // Step 9b: Apply intermediate race modifications (overlay model)
  if (isRacePlan && config.intermediateGoals?.length) {
    const { applyIntermediateRaces } = await import("./intermediateRaceWeek");
    applyIntermediateRaces(weeks, config, allWorkouts);
  }

  // Step 9c: a race on the first days of its week reaches into the week before
  const goalRace = isRacePlan ? weeks.at(-1)?.sessions.find((s) => s.workoutId === "__race_day__") : undefined;
  const lastWeekBefore = weeks.at(-2);
  if (goalRace && lastWeekBefore) {
    const jogs = plainJogs(allWorkouts, config.runnerLevel);
    if (!lastWeekBefore.intermediateRace) {
      easeWeekBeforeRace(lastWeekBefore, goalRace.dayOfWeek, effectiveDistance, jogs, easyPace);
    }
    spaceSharpener(lastWeekBefore, weeks.at(-1)!, goalRace.dayOfWeek, jogs, easyPace);
  }

  keepWritten(weeks, program, placed, built, easyPace);
  // Move a little easy running onto a weekday without changing the next long run's progression.
  if (isRacePlan && effectiveDistance === "semi" && config.runnerLevel !== "beginner") {
    const usual = weeks[0].sessions.find((s) => s.workoutId === EASY_RUN)?.estimatedDurationMin ?? 0;
    for (const week of weeks.slice(1, -1)) {
      const long = week.sessions.find((s) => s.sessionType === "long_run");
      const easy = week.sessions.filter((s) => s.workoutId === EASY_RUN);
      if (usual > 40 || !long || long.scaledRepetitions || week.isRecoveryWeek || week.phase === "taper" || week.intermediateRace || easy.length < 2 || long.estimatedDurationMin < 85) continue;
      const extra = Math.min(10, 5 * Math.floor((long.estimatedDurationMin - 70) / 15));
      const jog = easy.at(-1)!;
      // Nor a longer step up to the next full week
      const next = weeks.find((w) => w.weekNumber > week.weekNumber && !w.isRecoveryWeek)?.sessions.find((s) => s.sessionType === "long_run");
      if (next && next.estimatedDurationMin - (long.estimatedDurationMin - extra) > 15) continue;
      if (jog.estimatedDurationMin + extra > Math.min(50, (long.estimatedDurationMin - extra) * 0.8)) continue;
      for (const [session, minutes] of [[long, long.estimatedDurationMin - extra], [jog, jog.estimatedDurationMin + extra]] as const) {
        session.estimatedDurationMin = session.targetDurationMin = minutes;
        session.targetDistanceKm = Math.round(minutes / easyPace * 2) / 2;
        session.loadScore = computeBlockLoad(minutes, 2);
      }
      week.targetLongRunKm = long.targetDistanceKm;
      week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    }
  }
  // A 5K grows its long run slowly; the extra threshold work stays on weekdays.
  if (isRacePlan && effectiveDistance === "5K" && program.second?.some((step) => step.startsWith("THR-"))) {
    const first = weeks[0].sessions.find((s) => s.sessionType === "long_run")!.estimatedDurationMin;
    for (const week of weeks.slice(1, -1)) {
      const long = week.sessions.find((s) => s.sessionType === "long_run");
      const most = first + Math.floor((week.weekNumber - 1) / 2) * 5;
      if (!long || long.estimatedDurationMin <= most) continue;
      const distance = Math.floor(most / longRunPace * 2) / 2;
      let spare = long.targetDistanceKm! - distance;
      long.estimatedDurationMin = long.targetDurationMin = most;
      long.targetDistanceKm = distance;
      long.loadScore = computeBlockLoad(most, 2);
      for (const jog of week.sessions.filter((s) => s.workoutId === EASY_RUN)) {
        while (spare > 0.5 && jog.estimatedDurationMin + 5 <= most * 0.8) {
          const minutes = jog.estimatedDurationMin + 5;
          const km = Math.round(minutes / easyPace * 2) / 2;
          spare -= km - jog.targetDistanceKm!;
          jog.estimatedDurationMin = jog.targetDurationMin = minutes;
          jog.targetDistanceKm = km;
          jog.loadScore = computeBlockLoad(minutes, 2);
        }
      }
      week.targetLongRunKm = distance;
      week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    }
  }
  // Keep the specific peak in its week. Speed replaces an earlier repetition,
  // preferably just after a light week, and never the final race-pace session.
  if (program.faster) {
    const specific = weeks.slice(0, -1).flatMap((week, i) => {
      const session = week.sessions.find((s) => /^RP-(018|025)$/.test(s.workoutId));
      return session ? [{ week, session, otherQuality: week.sessions.some((s) => s !== session && s.isKeySession), afterLight: !!weeks[i - 1]?.isRecoveryWeek }] : [];
    });
    const effort = (s: PlanSession) => (s.workoutId === "RP-018" ? 5 : 8) * (s.scaledRepetitions ?? 1);
    const peak = Math.max(0, ...specific.map(({ session }) => effort(session)));
    const firstPeak = specific.findIndex(({ session }) => effort(session) === peak);
    let consecutive = 0;
    for (let i = 0; i < specific.length; i++) {
      const current = specific[i];
      consecutive++;
      if (current.otherQuality && consecutive <= 3) { consecutive = 0; continue; }
      if (!(current.afterLight && consecutive >= 2 && i < specific.length - 1) && consecutive <= 3) continue;
      let at = current.otherQuality || i === specific.length - 1 || stepOf(current.session) === program.main.at(-1) ? i - 1 : i;
      if (at === firstPeak) at--;
      if (at < 0) continue;
      const { week, session } = specific[at];
      const faster = buildSession({ slot: stepSlot(program.faster, session.dayOfWeek), raceDistance: effectiveDistance, allWorkouts, paces, racePace });
      if (faster) {
        week.sessions = week.sessions.map((s) => s === session ? faster : s);
        // The faster work is shorter. Its spare kilometres stay easy.
        let spare = (session.targetDistanceKm ?? 0) - (faster.targetDistanceKm ?? 0);
        const long = week.sessions.find((s) => s.sessionType === "long_run")!;
        const lastFull = [...weeks].reverse().find((w) => w.weekNumber < week.weekNumber && !w.isRecoveryWeek);
        const usual = lastFull?.sessions.find((s) => s.workoutId === EASY_RUN)?.estimatedDurationMin ?? 0;
        for (const jog of week.sessions.filter((s) => s.workoutId === EASY_RUN)) {
          while (spare > 0.5 && jog.estimatedDurationMin + 5 <= Math.min(usual + 5, long.estimatedDurationMin * 0.8)) {
            const minutes = jog.estimatedDurationMin + 5;
            const distance = Math.round(minutes / easyPace * 2) / 2;
            spare -= distance - (jog.targetDistanceKm ?? 0);
            jog.estimatedDurationMin = jog.targetDurationMin = minutes;
            jog.targetDistanceKm = distance;
            jog.loadScore = computeBlockLoad(minutes, 2);
          }
        }
        week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
        consecutive = current.otherQuality ? 0 : i - at;
      }
    }
  }
  // On a 10K, the easy runs grow by five minutes at most from one full week to the next
  if (isRacePlan && effectiveDistance === "10K" && program.faster) {
    let usual = Infinity, longest = Infinity, km = Infinity;
    for (const week of weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper" && !w.intermediateRace && w !== weeks.at(-1))) {
      const easy = week.sessions.filter((s) => s.workoutId === EASY_RUN);
      const long = week.sessions.find((s) => s.sessionType === "long_run")?.estimatedDurationMin ?? 0;
      // When the long run takes a real step and the week a tenth more, the easy runs wait for the next one
      const most = long >= longest + 10 && week.targetKm! > km * 1.1 ? usual : usual + 5;
      for (const s of easy) if (s.estimatedDurationMin > most) resize(s, most, easyPace);
      longest = long;
      week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
      km = week.targetKm;
      usual = Math.max(0, ...easy.map((s) => s.estimatedDurationMin)) || usual;
    }
  }
  // Two weeks before the race, the hard session is what counts: the easy runs stop growing, and a long run already done is not done again
  if (isRacePlan && effectiveDistance !== "marathon") {
    const full = weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper" && !w.intermediateRace && w !== weeks.at(-1));
    const last = full.at(-1), before = full.at(-2);
    if (last && before && last.weekNumber === weeks.length - 2 && full.length > 3) {
      const easyOf = (w: PlanWeek) => w.sessions.filter((s) => s.workoutId === EASY_RUN);
      const usual = Math.max(0, ...easyOf(before).map((s) => s.estimatedDurationMin));
      for (const s of easyOf(last)) if (usual && s.estimatedDurationMin > usual) resize(s, usual, easyPace);
      const long = last.sessions.find((s) => s.sessionType === "long_run" && !s.scaledRepetitions);
      const longest = Math.max(0, ...full.slice(0, -1).flatMap((w) => w.sessions.filter((s) => s.sessionType === "long_run").map((s) => s.estimatedDurationMin)));
      if (long && longest >= 75 && (config.runnerLevel !== "beginner" || effectiveDistance === "semi")) {
        const hardest = Math.max(0, ...last.sessions.filter((s) => s.isKeySession).map((s) => s.estimatedDurationMin));
        const most = Math.max(usual / (hardest && config.runnerLevel === "beginner" ? EASY_SHARE_OF_LONG : MOST_OF_LONG), hardest + 5, long.estimatedDurationMin <= longest ? longest * 0.85 : effectiveDistance === "semi" || isTrailDistance(effectiveDistance) ? Infinity : longest);
        if (long.estimatedDurationMin > most) resize(long, Math.ceil(most / 5) * 5, longRunPace);
        if (long.workoutId === LONG_RUN_WALK && long.estimatedDurationMin <= WALK_BREAKS_OVER_MIN) long.workoutId = LONG_RUN;
      }
      const taper = weeks[weeks.length - 2].sessions.find((s) => s.sessionType === "long_run");
      if (taper && config.runnerLevel === "beginner" && effectiveDistance === "semi" && taper.estimatedDurationMin > longest * 0.6) resize(taper, Math.round((longest * 0.6) / 5) * 5, longRunPace);
      if (taper?.workoutId === LONG_RUN_WALK && taper.estimatedDurationMin <= WALK_BREAKS_OVER_MIN) taper.workoutId = LONG_RUN;
      last.targetLongRunKm = last.sessions.find((s) => s.sessionType === "long_run")?.targetDistanceKm ?? last.targetLongRunKm;
      last.targetKm = Math.round(last.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    }
  }
  // The easy runs of the last two weeks are shorter than those of the last full one
  if (isRacePlan) {
    const lastFull = [...weeks].reverse().find((w) => !w.isRecoveryWeek && w.phase !== "taper" && !w.intermediateRace && w !== weeks.at(-1));
    const usual = Math.max(0, ...(lastFull?.sessions ?? []).filter((s) => s.workoutId === EASY_RUN).map((s) => s.estimatedDurationMin));
    for (const week of usual ? weeks.slice(-2).filter((w) => w !== lastFull) : []) {
      const most = week === weeks.at(-1) ? Math.min(35, usual) : Math.max(25, usual - 5);
      for (const s of week.sessions) if (s.workoutId === EASY_RUN && s.estimatedDurationMin > most) resize(s, most, easyPace);
      // Whoever runs an hour a day loses the feel of it on twenty minutes: before a 5K, only the last jog is that short
      const race = week === weeks.at(-1) && effectiveDistance === "5K" && (config.runnerLevel === "advanced" || config.runnerLevel === "elite") ? week.sessions.find((s) => s.workoutId === "__race_day__")?.dayOfWeek : undefined;
      const least = Math.min(most, Math.floor((usual * 0.6) / 5) * 5);
      if (race !== undefined) for (const s of week.sessions) if (s.workoutId === EASY_RUN && race - s.dayOfWeek > 1 && s.estimatedDurationMin < least) resize(s, least, easyPace);
      week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    }
  }
  // Every hard session of the last full week of a trail plan was done before: one step less, the race is two weeks away
  if (isRacePlan && isTrailDistance(effectiveDistance) && config.runnerLevel !== "beginner") {
    const full = weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper" && !w.intermediateRace && w !== weeks.at(-1));
    const last = full.at(-1);
    const isHill = (s: PlanSession) => s.isKeySession && s.sessionType !== "long_run";
    const done = new Set(full.slice(0, -1).flatMap((w) => w.sessions.filter(isHill).map(stepOf)));
    if (last && full.length > 5 && last.sessions.filter(isHill).every((s) => done.has(stepOf(s)))) {
      last.sessions = last.sessions.map((s) => {
        const steps = isHill(s) ? [program.main, program.second ?? []].find((list) => list.includes(stepOf(s))) : undefined;
        const easier = steps?.[steps.indexOf(stepOf(s)) - 1];
        return (easier && buildSession({ slot: stepSlot(easier, s.dayOfWeek), raceDistance: effectiveDistance, allWorkouts, paces, racePace, elevationGain: config.elevationGain })) || s;
      });
      last.targetKm = Math.round(last.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    }
  }
  // Once the long run of a marathon reaches two and a half hours, it alone grows
  if (isRacePlan && effectiveDistance === "marathon" && config.daysPerWeek >= 5) {
    let most = 0, usual = 0;
    for (const week of weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper" && !w.intermediateRace && w !== weeks.at(-1))) {
      const easy = week.sessions.filter((s) => s.workoutId === EASY_RUN);
      const long = week.sessions.find((s) => s.sessionType === "long_run")?.estimatedDurationMin ?? 0;
      if (most >= LONG_ENOUGH_ALONE_MIN && usual) for (const s of easy) if (s.estimatedDurationMin > usual) resize(s, usual, easyPace);
      if (most < LONG_ENOUGH_ALONE_MIN) usual = Math.max(0, ...easy.map((s) => s.estimatedDurationMin));
      most = Math.max(most, long);
      week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    }
  }
  // An advanced 5K keeps some speed in its taper: six fast minutes on the second hard day
  if (isRacePlan && effectiveDistance === "5K" && program.second && config.runnerLevel !== "intermediate") {
    const week = weeks.at(-2), before = weeks.at(-3);
    const day = before?.sessions.filter((s) => s.isKeySession && s.sessionType !== "long_run").at(-1)?.dayOfWeek;
    const jog = week?.phase === "taper" && !week.isRecoveryWeek ? week.sessions.find((s) => s.workoutId === EASY_RUN && s.dayOfWeek === day) : undefined;
    const isClear = jog && !week!.sessions.some((s) => s !== jog && (s.isKeySession || s.sessionType === "long_run") && Math.abs(s.dayOfWeek - jog.dayOfWeek) <= 1);
    const fast = isClear && buildSession({ slot: stepSlot("VMA-006 x6", jog.dayOfWeek), raceDistance: effectiveDistance, allWorkouts, paces, racePace });
    if (fast) {
      week!.sessions = week!.sessions.map((s) => (s === jog ? fast : s));
      week!.targetKm = Math.round(week!.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    }
  }
  // More than three full weeks in a row before a marathon: the week whose long run holds the race pace breathes on its easy runs
  if (isRacePlan && effectiveDistance === "marathon" && config.daysPerWeek >= 5) {
    const isFullWeek = (w?: PlanWeek) => !!w && !w.isRecoveryWeek && w.phase !== "taper" && !w.intermediateRace && w !== weeks.at(-1);
    weeks.forEach((week, i) => {
      if (!isFullWeek(week) || !isFullWeek(weeks[i - 1]) || !week.sessions.some((s) => s.sessionType === "long_run" && s.scaledRepetitions)) return;
      let from = i, to = i;
      while (isFullWeek(weeks[from - 1])) from--;
      while (isFullWeek(weeks[to + 1])) to++;
      if (to - from + 1 <= 3) return;
      // A second hard session leaves less room: its easy runs give up ten minutes
      const less = week.sessions.some((s) => s.isKeySession && s.sessionType !== "long_run") ? 10 : 5;
      for (const s of week.sessions) if (s.workoutId === EASY_RUN && s.estimatedDurationMin >= 45) resize(s, s.estimatedDurationMin - less, easyPace);
      week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    });
  }
  // A half marathon stays at race pace for weeks: one of them goes to the threshold
  if (isRacePlan && effectiveDistance === "semi" && !program.second && aimsAtTime(config) && config.runnerLevel !== "beginner") {
    const atRacePace = weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper" && w !== weeks.at(-1)).flatMap((week) => week.sessions.filter((s) => s.workoutId.startsWith("RP-")).map((s) => ({ week, s })));
    // The one that would repeat the week before it: every step is still climbed
    const repeated = atRacePace.find(({ s }, i) => i > 0 && stepOf(s) === stepOf(atRacePace[i - 1].s));
    if (atRacePace.length >= 5 && repeated) {
      const { week, s } = repeated;
      const threshold = buildSession({ slot: stepSlot("THR-002 x3", s.dayOfWeek), raceDistance: effectiveDistance, allWorkouts, paces, racePace });
      if (threshold) week.sessions = week.sessions.map((x) => (x === s ? threshold : x));
      week.targetKm = Math.round(week.sessions.reduce((sum, x) => sum + (x.targetDistanceKm ?? 0), 0));
    }
  }
  // The taper of a first marathon goes down by steps: its first long run keeps seven tenths of the longest
  if (isRacePlan && effectiveDistance === "marathon" && config.runnerLevel === "beginner") {
    const at = weeks.findIndex((w) => w.phase === "taper");
    const taper = weeks[at], before = weeks[at - 1];
    const long = taper?.sessions.find((s) => s.sessionType === "long_run");
    if (long && before && at < weeks.length - 2 && !taper.isRecoveryWeek && !taper.intermediateRace && !before.isRecoveryWeek && !before.intermediateRace && taper.targetKm! < before.targetKm! * 0.65) {
      const longest = before.sessions.find((s) => s.sessionType === "long_run")?.estimatedDurationMin ?? 0;
      const gentler = Math.floor((longest * 0.7) / 5) * 5;
      if (gentler > long.estimatedDurationMin) resize(long, gentler, longRunPace);
      taper.targetLongRunKm = long.targetDistanceKm;
      taper.targetKm = Math.round(taper.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    }
  }
  const withinLevel = allWorkouts.filter((w) => DIFFICULTY_LEVELS[w.difficulty] <= DIFFICULTY_LEVELS[config.runnerLevel]);
  const buildForm = (step: string, slotType: "key_quality" | "easy" | "long_run", dayOfWeek: number) => buildSession({
    slot: { ...stepSlot(step, dayOfWeek), slotType },
    raceDistance: effectiveDistance,
    allWorkouts: withinLevel,
    paces,
    racePace,
    elevationGain: config.elevationGain,
  });
  const descents = placeDescents(weeks, config, buildForm);
  // Descents are hard on the thighs: the strength keeps away from them as from a hard day
  for (const s of descents) s.isKeySession = true;
  // Reserve strength days before choosing the varied easy run.
  // Evidence: Ronnestad et al. (2014), periodized strength training alongside
  // endurance improves performance more than endurance alone.
  if (config.includeStrength) {
    const { addStrengthSuggestions } = await import("./strengthIntegration");
    // Jumps and heavy bars have no place in the weeks after an injury, whatever the level
    await addStrengthSuggestions(weeks, config.strengthFrequency ?? 2, purpose === "return_from_injury" ? "beginner" : config.runnerLevel);
  }

  for (const s of descents) s.isKeySession = false;

  varyWritten(weeks, config, program, buildForm);
  if (isRacePlan && !isTrailDistance(effectiveDistance)) placeTest(weeks, config, buildForm);
  // One record at a time: beside each new longest run of an intermediate's marathon, less threshold
  if (isRacePlan && effectiveDistance === "marathon" && !program.second && config.runnerLevel === "intermediate") {
    let longest = 0;
    const shorter = ["THR-023 x2", "THR-022 x5"]; // 20 minutes instead of 32
    for (const week of weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper" && !w.intermediateRace)) {
      const long = week.sessions.find((s) => s.sessionType === "long_run")?.estimatedDurationMin ?? 0;
      const hard = long > longest && long >= LONG_ENOUGH_ALONE_MIN ? week.sessions.find((s) => /^THR-0(02 x4|22 x8)$/.test(stepOf(s))) : undefined;
      longest = Math.max(longest, long);
      const form = hard && shorter[0] ? buildForm(shorter.shift()!, "key_quality", hard.dayOfWeek) : null;
      if (!hard || !form) continue;
      week.sessions = week.sessions.map((s) => (s === hard ? { ...form, standsFor: hard.standsFor ?? stepOf(hard) } : s));
      week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    }
  }
  // The marathon blocks of a long run cover more ground than its easy minutes
  for (const week of weeks) for (const s of week.sessions) {
    const pace = s.sessionType === "long_run" && s.paceNotes?.find((note) => note.zone === "M");
    const fast = blockMinutes(stepOf(s)) * (s.scaledRepetitions ?? 0);
    if (!pace || !fast) continue;
    s.targetDistanceKm = Math.max(s.targetDistanceKm!, Math.round(((s.estimatedDurationMin - fast) / longRunPace + (2 * fast) / (pace.paceMinKm + pace.paceMaxKm)) * 2) / 2);
    week.targetLongRunKm = s.targetDistanceKm;
    week.targetKm = Math.round(week.sessions.reduce((sum, x) => sum + (x.targetDistanceKm ?? 0), 0));
  }
  const climbs = steepenLongRuns(weeks, { ...config, raceDistance: effectiveDistance }, easyPace);

  // Three to five weeks before a trail race for a time, one long run rehearses its effort, and a shorter share of it two weeks or more before
  const isRehearsal = (w: PlanWeek) => !w.isRecoveryWeek && !w.intermediateRace && w.phase !== "taper" && w.sessions.some((s) => s.sessionType === "long_run" && s.estimatedDurationMin >= 120);
  const withRaceEffort = isRacePlan && isTrailDistance(effectiveDistance) && config.runnerLevel !== "beginner" && aimsAtTime(config)
    ? weeks.slice(-6, -3).filter(isRehearsal).at(-1) : undefined;
  const firstTry = withRaceEffort && weeks.slice(-8).filter((w) => w.weekNumber <= withRaceEffort.weekNumber - 2 && isRehearsal(w)).at(-1);

  const templates = new Map(allWorkouts.map((w) => [w.id, w]));
  for (const week of weeks) {
    week.sessions = week.sessions.map((s) => runByEffort(s, !!(config.vma || config.targetPaceMinKm), !!config.raceDate && week === weeks.at(-1)));
    week.sessions = week.sessions.map((s) => s.workoutId === "__race_day__" ? withRaceDayAdvice(s, config, weeks.some((w) => w.weekNumber >= weeks.length - 5 && w.sessions.some((x) => x.workoutId === LONG_RUN_WALK)))
      : withFinalNotes(s, templates.get(s.workoutId), effectiveDistance, config.elevationGain, climbs.get(week.weekNumber), { isForATime: aimsAtTime(config), raceEffortMin: s.sessionType !== "long_run" ? 0 : week === withRaceEffort ? 15 : week === firstTry ? 10 : 0, isToFinish: config.runnerLevel === "beginner" && !aimsAtTime(config) }));
    week.weeklyLoadScore = Math.round(week.sessions.reduce((sum, s) => sum + (s.loadScore ?? 0), 0));
  }
  peakLongRunKm = Math.max(0, ...weeks.flatMap((w) =>
    w.sessions.filter((s) => s.sessionType === "long_run").map((s) => s.targetDistanceKm ?? 0)));

  // Recalculate peak metrics from actual week data
  peakWeeklyKm = Math.max(...weeks.map(w => w.targetKm ?? 0));

  // Restate volumePercent against the volume actually programmed. It came from
  // the volume model, whose ceiling the session catalogue cannot always reach:
  // a plan climbing from 38 to 53 km displayed "46% → 100%", telling the runner
  // they had doubled their load when they had added a third.
  if (peakWeeklyKm > 0) {
    for (const week of weeks) {
      week.volumePercent = Math.min(
        100,
        Math.round(((week.targetKm ?? 0) / peakWeeklyKm) * 100),
      );
    }
  }

  // Step 10: Race time prediction (only for race plans)
  const raceTimePrediction = (isRacePlan && config.vma)
    ? predictRaceTime(config.vma, effectiveDistance, config.runnerLevel)
    : undefined;

  // Step 11: Generate plan name
  const { name, nameEn, nameIt, nameEs, nameDe } = isRacePlan
    ? generatePlanName(config)
    : generateNonRacePlanName(purpose, totalWeeks);

  // Step 12c: Rien après la course dans sa semaine. Le renfo se posait sur
  // n'importe quel jour libre, y compris le lendemain d'une course du mardi.
  if (isRacePlan) {
    const raceWeek = weeks[weeks.length - 1];
    const race = raceWeek?.sessions.find((s) => s.workoutId === "__race_day__");
    if (race) {
      raceWeek.sessions = raceWeek.sessions.filter((s) => s.dayOfWeek <= race.dayOfWeek);
      if (config.runnerLevel === "beginner" || config.runnerLevel === "intermediate") {
        const rest = [1, 2, 3].map((gap) => race.dayOfWeek - gap).find((day) => day >= 0 && !raceWeek.sessions.some((s) => s.dayOfWeek === day && s.sessionType !== "strength"));
        if (rest !== undefined) raceWeek.sessions = raceWeek.sessions.filter((s) => s.dayOfWeek !== rest);
      }
      const before = weeks.at(-2);
      if (before) {
        before.sessions = before.sessions.filter((s) => s.sessionType !== "strength" || race.dayOfWeek + 7 - s.dayOfWeek > 2);
      }
    }
  }

  // Step 12d: Aucune séance avant le départ. La semaine 1 est la semaine
  // calendaire du départ ; un départ un jeudi laisse lundi à mercredi vides
  // plutôt que de poser des séances déjà passées. La semaine 1 s'allège
  // d'autant, c'est voulu.
  if (config.startDate && weeks.length > 0) {
    const firstDay = isoDayOfWeek(config.startDate);
    const week1 = weeks[0];
    const kept = week1.sessions.filter((s) => s.dayOfWeek >= firstDay);
    if (kept.length !== week1.sessions.length) {
      const easy = easyPace;
      week1.sessions = kept;
      week1.targetKm = Math.round(
        kept.reduce((sum, s) => {
          if (s.workoutId === "__race_day__" || s.sessionType === "strength") return sum;
          if (s.targetDistanceKm && s.targetDistanceKm > 0) return sum + s.targetDistanceKm;
          return sum + s.estimatedDurationMin / easy;
        }, 0),
      );
      week1.weeklyLoadScore = Math.round(kept.reduce((sum, s) => sum + (s.loadScore ?? 0), 0));
    }
  }

  // Step 12: Return complete plan
  const plan: TrainingPlan = {
    id: crypto.randomUUID(),
    config,
    weeks,
    totalWeeks,
    phases,
    raceTimePrediction,
    name,
    nameEn,
    nameIt,
    nameEs,
    nameDe,
    // v2 metadata
    version: 2,
    peakWeeklyKm: peakWeeklyKm,
    peakLongRunKm: peakLongRunKm,
  };

  // Step 13: Recovery after the goal race, unless the runner took it out.
  return isRacePlan && config.raceRecovery !== false ? addRaceRecovery(plan) : plan;
}
