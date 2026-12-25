/**
 * Intermediate Race Week, Overlay module for intermediate race goals
 *
 * Applies volume adjustments, session modifications, and metadata
 * to weeks that contain intermediate race events.
 *
 * The overlay model mutates weeks in place after the main generation loop,
 * similar to how strengthIntegration.ts works.
 *
 * Priority levels:
 *   A: Real race, mini-taper (pre-race week), race week, recovery (post-race)
 *   B: Preparation race, moderate lightening, no break in progression
 *   C: Tune-up, minimal disruption, race replaces a quality session
 *
 * Post-race coaching (P6-P10):
 *   After long races (>= semi / 21.1km), the overlay enforces:
 *   - No run on the days that follow (one after a half, three after a marathon)
 *   - S+1: long run capped at 60%
 *   - S+2: 90% volume, long run capped at 80% (gradual return)
 *   - Volume spike smoothing: max 15% increase week-to-week after race adjustments,
 *     20% over the last full week when the one between was lightened
 *
 * After any priority A race, S+1 is a recovery week: its key sessions become easy
 * endurance and its long run is capped at 80%.
 *
 * Every week changed here has its sessions resized to the volume it announces
 * (settleWeek): this runs after the plan's volume fit.
 */

import type { IntermediateGoal, PlanWeek, PlanSession, AssistedPlanConfig, RacePriority } from "@/types/plan";
import { RACE_DISTANCE_META } from "@/types/plan";
import type { WorkoutTemplate } from "@/types";
import { INTERMEDIATE_RACE_VOLUME, OPENER_DAYS_BEFORE_RACE } from "./constants";
import { planPaces } from "./goalCalibration";
import { easeWeekBeforeRace, getRaceLabel, plainJogs, toEasyJog } from "./raceWeek";
import { maxLongRunStep } from "./longRunProgression";
import { fitWeeklyVolume } from "./weeklyVolumeFit";
import { sortIntermediateGoals, intermediateGoalToWeekNumber } from "@/lib/intermediateGoalValidation";

// ── Effective priority ────────────────────────────────────────────

/**
 * Compute effective priority: a long-distance race should never be treated
 * as a low-priority event. The user's chosen priority is a FLOOR for short races,
 * but distance can UPGRADE it.
 *
 * Rules:
 * - distance >= 21.1km (semi+): effective priority = always A
 * - distance >= 10km: effective priority = at least B
 * - distance < 10km: use user's chosen priority as-is
 */
export function computeEffectivePriority(goal: IntermediateGoal): RacePriority {
  const distanceKm = RACE_DISTANCE_META[goal.raceDistance]?.distanceKm ?? 10;
  if (distanceKm >= 21.1) return "A";
  if (distanceKm >= 10) {
    return goal.priority === "C" ? "B" : goal.priority;
  }
  return goal.priority;
}

// ── Main orchestrator ─────────────────────────────────────────────

/**
 * Apply intermediate race modifications to generated weeks (overlay model).
 * Mutates `weeks` in place.
 */
export function applyIntermediateRaces(
  weeks: PlanWeek[],
  config: AssistedPlanConfig,
  allWorkouts: WorkoutTemplate[],
): void {
  const goals = sortIntermediateGoals(config.intermediateGoals ?? []);
  if (goals.length === 0) return;

  const planStartDate = config.startDate ?? config.createdAt;
  const adjustedWeeks = new Set<number>();
  const touched = new Set<PlanWeek>();
  const { E } = planPaces(config);
  const easyPace = (E.min + E.max) / 2;
  const jogs = plainJogs(allWorkouts, config.runnerLevel);

  for (const goal of goals) {
    const weekNumber = intermediateGoalToWeekNumber(goal.raceDate, planStartDate);
    const weekIdx = weeks.findIndex(w => w.weekNumber === weekNumber);
    if (weekIdx < 0) continue; // Week not found (goal outside plan range)

    const effectivePriority = computeEffectivePriority(goal);
    const goalDistanceKm = RACE_DISTANCE_META[goal.raceDistance]?.distanceKm ?? 10;

    // Pre-race adjustment (priority A and B only)
    if (
      (effectivePriority === "A" || effectivePriority === "B") &&
      weekIdx > 0 &&
      !adjustedWeeks.has(weeks[weekIdx - 1].weekNumber)
    ) {
      applyPreRaceAdjustment(weeks, weekIdx - 1, effectivePriority, adjustedWeeks, goalDistanceKm);
    }

    // Race week
    applyIntermediateRaceToWeek(weeks[weekIdx], goal, effectivePriority, allWorkouts, jogs, easyPace, config.runnerLevel);
    adjustedWeeks.add(weeks[weekIdx].weekNumber);
    const raceDay = weeks[weekIdx].sessions.find((s) => s.workoutId === "__intermediate_race__")!.dayOfWeek;
    if (weekIdx > 0) {
      easeWeekBeforeRace(weeks[weekIdx - 1], raceDay, goal.raceDistance, jogs, easyPace);
    }
    for (const w of weeks.slice(Math.max(0, weekIdx - 1), weekIdx + 3)) touched.add(w);

    // Post-race adjustment (priority A and B only)
    if (
      (effectivePriority === "A" || effectivePriority === "B") &&
      weekIdx < weeks.length - 1
    ) {
      const nextWeekNumber = weeks[weekIdx + 1].weekNumber;
      if (adjustedWeeks.has(nextWeekNumber)) {
        // Overlap case: take the minimum volumePercent
        const volumeConfig = INTERMEDIATE_RACE_VOLUME[effectivePriority];
        const wouldApply = Math.round(weeks[weekIdx + 1].volumePercent * volumeConfig.postRaceWeekPct);
        weeks[weekIdx + 1].volumePercent = Math.min(weeks[weekIdx + 1].volumePercent, wouldApply);
        if (weeks[weekIdx + 1].targetKm) {
          weeks[weekIdx + 1].targetKm = Math.round(
            weeks[weekIdx + 1].targetKm! * volumeConfig.postRaceWeekPct,
          );
        }
      } else {
        applyPostRaceAdjustment(weeks, weekIdx + 1, effectivePriority, adjustedWeeks, goalDistanceKm, jogs, easyPace);
      }
    }
    easeDaysAfterRace(weeks[weekIdx], raceDay, goalDistanceKm, jogs, easyPace);
    if (weekIdx < weeks.length - 1) easeDaysAfterRace(weeks[weekIdx + 1], raceDay - 7, goalDistanceKm, jogs, easyPace);

    // S+2 adjustment for long races (>= semi): gradual return, not instant full volume
    if (goalDistanceKm >= 21.1 && weekIdx + 2 < weeks.length) {
      const s2Idx = weekIdx + 2;
      const s2Week = weeks[s2Idx];
      if (!adjustedWeeks.has(s2Week.weekNumber)) {
        if (s2Week._originalVolumePercent === undefined) {
          s2Week._originalVolumePercent = s2Week.volumePercent;
          s2Week._originalTargetKm = s2Week.targetKm;
        }
        // S+2: 90% volume, the long run takes up where it was
        s2Week.volumePercent = Math.round(s2Week.volumePercent * 0.90);
        if (s2Week.targetKm) {
          // Never the biggest week so far: two weeks after a half marathon is
          // not the time to set a record.
          const longestWeek = Math.max(...weeks.slice(0, weekIdx + 1).map((w) => w.intermediateRace ? 0 : w.targetKm ?? 0));
          s2Week.targetKm = Math.round(Math.min(s2Week.targetKm * 0.90, longestWeek || Infinity));
        }
        adjustedWeeks.add(s2Week.weekNumber);
      }
    }
  }

  // Settle the weeks in order, and climb back from there: 10% a week at most,
  // 20% over the last full week after a lightened one. Measured in kilometres
  // on the weeks as they now stand, settling can bring them below the
  // percentage they were given. The race week of the plan keeps its own model.
  const first = weeks.findIndex((w) => touched.has(w));
  let reference = 0;
  let highest = 0;
  let longest = 0;
  weeks.forEach((week, i) => {
    const isGoalWeek = week.sessions.some((s) => s.workoutId === "__race_day__");
    if (i > first && !week.intermediateRace && !isGoalWeek && week.targetKm && reference > 0) {
      const lightened = weeks[i - 1].isRecoveryWeek || !!weeks[i - 1].intermediateRace;
      // The week after a race is never a new high, whatever the race
      const justRaced = !!weeks[i - 1].intermediateRace;
      const ceiling = justRaced && week.phase !== "taper" ? Math.round(reference) : week.phase === "taper"
        ? Math.round(highest * week.volumePercent / 100)
        : Math.round(Math.max(reference * (lightened ? 1.2 : 1.1), reference + 3));
      if (week.targetKm > ceiling) {
        const ratio = ceiling / week.targetKm;
        week._originalVolumePercent ??= week.volumePercent;
        week._originalTargetKm ??= week.targetKm;
        if (week.phase !== "taper") week.volumePercent = Math.round(week.volumePercent * ratio);
        week.targetKm = ceiling;
        // Three weeks after a half marathon the easy runs give way, not the long run: few are left before the race
        const longRunIsDue = RACE_DISTANCE_META[weeks[i - 3]?.intermediateRace?.raceDistance ?? "5K"].distanceKm >= 21.1;
        if (week.targetLongRunKm && !longRunIsDue) week.targetLongRunKm = Math.round(week.targetLongRunKm * ratio);
        touched.add(week);
      }
      // Two weeks after a half marathon the long run is back where it was, not above
      const isStillBack = justRaced || (RACE_DISTANCE_META[weeks[i - 2]?.intermediateRace?.raceDistance ?? "5K"].distanceKm >= 21.1);
      const longestNow = Math.round((longest + (isStillBack ? 0 : maxLongRunStep(longest))) * 2) / 2;
      if (longest > 0 && (week.targetLongRunKm ?? 0) > longestNow) {
        week.targetLongRunKm = longestNow;
        touched.add(week);
      }
    }
    if (touched.has(week)) settleWeek(week, allWorkouts, jogs, easyPace);
    longest = Math.max(longest, week.targetLongRunKm ?? 0);
    // From the third week on, a half marathon run hard counts as an easy run a fifth longer
    const racedKm = RACE_DISTANCE_META[weeks[i - 2]?.intermediateRace?.raceDistance ?? "5K"].distanceKm;
    if (racedKm >= 21.1) longest = Math.max(longest, racedKm * 1.2);
    // Nor is it a lower start: the weeks after it climb from the last full one
    if (week.intermediateRace || week.isRecoveryWeek || (i > 0 && weeks[i - 1].intermediateRace)) return;
    reference = week.targetKm ?? 0;
    highest = Math.max(highest, reference);
  });
}

/** The jog the day before a B race, in minutes */
const EVE_JOG_MIN = 25;

/** Longest easy run in the week of a tune-up race, in minutes */
const RACE_WEEK_LONGEST_JOG_MIN = 60;

/** Days without running after a tune-up race */
function daysOffAfter(distanceKm: number): number {
  return distanceKm >= 42 ? 3 : distanceKm >= 21.1 ? 1 : 0;
}

/** Turn sessions into easy jogs one at a time, so that two of them never share a template */
function easeSessions(
  week: PlanWeek,
  which: (s: PlanSession) => boolean,
  minutes: (s: PlanSession) => number,
  jogs: WorkoutTemplate[],
  easyPace: number,
): void {
  for (const s of week.sessions.filter(which)) {
    const jog = toEasyJog(s, minutes(s), week, jogs, easyPace, EASY_NOTES);
    week.sessions = week.sessions.map((x) => (x === s ? jog : x));
  }
}

/**
 * Rest, then easy running only, on the days that follow a tune-up race. It is
 * a hard session itself, whatever its priority. `raceDay` is negative for the
 * week after the race.
 */
function easeDaysAfterRace(week: PlanWeek, raceDay: number, distanceKm: number, jogs: WorkoutTemplate[], easyPace: number): void {
  const easyDays = distanceKm >= 10 ? 3 : 1;
  for (const s of [...week.sessions]) {
    const days = s.dayOfWeek - raceDay;
    if (days <= 0 || s.workoutId.startsWith("__")) continue;
    if (days <= daysOffAfter(distanceKm)) {
      week.sessions = week.sessions.filter((x) => x !== s);
    } else if (days <= easyDays && (s.isKeySession || s.sessionType === "long_run")) {
      easeSessions(week, (x) => x === s, () => Math.min(45, s.estimatedDurationMin), jogs, easyPace);
    }
  }
}

/**
 * Bring the sessions down to the volume the week announces, then announce what
 * they add up to. Only shrinks: a race week is not topped up with longer jogs.
 */
function settleWeek(week: PlanWeek, allWorkouts: WorkoutTemplate[], jogs: WorkoutTemplate[], easyPace: number): void {
  const runs = week.sessions.filter((s) => s.sessionType !== "strength" && s.workoutId !== "__race_day__");
  if (!week.targetKm || runs.some((s) => !s.targetDistanceKm)) return;

  const longRun = runs.find((s) => s.sessionType === "long_run");
  if (longRun && week.targetLongRunKm && week.targetLongRunKm < longRun.targetDistanceKm!) {
    const ratio = week.targetLongRunKm / longRun.targetDistanceKm!;
    longRun.targetDistanceKm = week.targetLongRunKm;
    longRun.estimatedDurationMin = Math.max(20, Math.round(longRun.estimatedDurationMin * ratio));
    longRun.targetDurationMin = longRun.estimatedDurationMin;
    if (longRun.loadScore) longRun.loadScore = Math.round(longRun.loadScore * ratio * 10) / 10;
  }

  // An easy run never outlasts the long run, nor an hour in a race week.
  const longestEasy = week.intermediateRace ? RACE_WEEK_LONGEST_JOG_MIN : longRun?.estimatedDurationMin ?? Infinity;
  for (const s of runs) {
    if (s === longRun || s.isKeySession || s.estimatedDurationMin <= longestEasy) continue;
    const ratio = longestEasy / s.estimatedDurationMin;
    s.targetDistanceKm = Math.round(s.targetDistanceKm! * ratio * 2) / 2;
    s.estimatedDurationMin = longestEasy;
    if (s.targetDurationMin) s.targetDurationMin = longestEasy;
    if (s.loadScore) s.loadScore = Math.round(s.loadScore * ratio * 10) / 10;
  }

  const total = () => runs.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0);
  const usual = (id: string) => allWorkouts.find((w) => w.id === id)?.typicalDuration;
  if (total() > week.targetKm) {
    // No lower bound: a session cut well below its usual length is renamed.
    fitWeeklyVolume(runs, week.targetKm, easyPace, (id) => {
      const range = usual(id);
      return range && { min: 0, max: range.max };
    }, longRun?.estimatedDurationMin);
  }
  easeSessions(week, (s) => {
    const range = usual(s.workoutId);
    const isEasy = !s.isKeySession && s.sessionType !== "long_run" && s.sessionType !== "strength";
    return isEasy && !!range && s.estimatedDurationMin < range.min * 0.7;
  }, (s) => s.estimatedDurationMin, jogs, easyPace);
  week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
  week.targetLongRunKm = longRun?.targetDistanceKm ?? 0;
}

const EASY_NOTES = {
  notes: "Footing facile, semaine allégée autour de la course intermédiaire",
  notesEn: "Easy jog, lightened week around the intermediate race",
  notesIt: "Corsa facile, settimana alleggerita intorno alla gara intermedia",
  notesEs: "Rodaje suave, semana aligerada en torno a la carrera intermedia",
  notesDe: "Locker laufen, reduzierte Woche rund um den Vorbereitungswettkampf",
};

// ── Race week application ─────────────────────────────────────────

function applyIntermediateRaceToWeek(
  week: PlanWeek,
  goal: IntermediateGoal,
  effectivePriority: RacePriority,
  allWorkouts: WorkoutTemplate[],
  jogs: WorkoutTemplate[],
  easyPace: number,
  runnerLevel?: string,
): void {
  // 1. Determine race day from the actual race date (0=Mon...6=Sun)
  const raceDateObj = new Date(goal.raceDate + "T12:00:00"); // noon to avoid TZ edge cases
  const jsDay = raceDateObj.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const raceDay = jsDay === 0 ? 6 : jsDay - 1; // Convert to 0=Mon...6=Sun

  // 1b. Compute distance-based flags for session removal decisions
  const goalDistanceKm = RACE_DISTANCE_META[goal.raceDistance]?.distanceKm ?? 10;
  const isLongRace = goalDistanceKm >= 21.1;

  // 1c. Estimate race duration from distance + pace + runner level
  const estimatedDuration = estimateRaceDurationMin(goal, goalDistanceKm, runnerLevel);

  // 2. Create intermediate race session
  const raceSession: PlanSession = {
    dayOfWeek: raceDay,
    workoutId: "__intermediate_race__",
    sessionType: "race_specific",
    isKeySession: true,
    estimatedDurationMin: estimatedDuration,
    targetDistanceKm: goalDistanceKm,
    notes: `Course interm\u00e9diaire : ${goal.raceName || goal.raceDistance}`,
    notesEn: `Intermediate race: ${goal.raceName || goal.raceDistance}`,
    notesIt: `Gara intermedia: ${goal.raceName || goal.raceDistance}`,
    notesEs: `Carrera intermedia: ${goal.raceName || getRaceLabel(goal.raceDistance).es}`,
    notesDe: `Vorbereitungswettkampf: ${goal.raceName || getRaceLabel(goal.raceDistance).de}`,
  };

  // 3. Remove conflicting sessions
  if (effectivePriority === "A" || isLongRace) {
    // Aggressive removal: long race or A-priority, remove long run, race-day session, all key sessions
    week.sessions = week.sessions.filter(s => {
      if (s.sessionType === "long_run") return false;
      if (s.dayOfWeek === raceDay) return false;
      return true;
    });
    // Remove one remaining key session (keep easy/recovery that are 3+ days from race)
    const keyIdx = week.sessions.findIndex(s => s.isKeySession);
    if (keyIdx >= 0) {
      week.sessions.splice(keyIdx, 1);
    }
    // Keep easy/recovery sessions only if 3+ days from race day
    week.sessions = week.sessions.filter(s => {
      // Within the week: Monday is six days before a Sunday race, not one
      // after it.
      return Math.abs(s.dayOfWeek - raceDay) >= 3 || (!s.isKeySession && s.sessionType === "recovery");
    });
  } else if (effectivePriority === "B") {
    // Moderate removal: remove long run and race-day session
    week.sessions = week.sessions.filter(s => {
      if (s.sessionType === "long_run") return false;
      if (s.dayOfWeek === raceDay) return false;
      return true;
    });
    // Keep key sessions that are 3+ days before race
    week.sessions = week.sessions.filter(s => {
      if (!s.isKeySession) return true;
      const daysBefore = (raceDay - s.dayOfWeek + 7) % 7;
      return daysBefore >= 3;
    });
  } else {
    // Priority C: remove only the session on raceDay, or one key session if nothing on raceDay
    const onRaceDay = week.sessions.findIndex(s => s.dayOfWeek === raceDay);
    if (onRaceDay >= 0) {
      week.sessions.splice(onRaceDay, 1);
    } else {
      // No session on raceDay, remove one key session
      const keyIdx = week.sessions.findIndex(s => s.isKeySession);
      if (keyIdx >= 0) {
        week.sessions.splice(keyIdx, 1);
      }
    }
  }

  // 3a. The eve of the race: rest before an A race, a short jog before a B
  // one, nothing hard before a C one
  week.sessions = week.sessions.flatMap((s) => {
    if (s.dayOfWeek !== raceDay - 1 || s.sessionType === "strength") return [s];
    if (effectivePriority === "A") return [];
    const longest = effectivePriority === "B" ? EVE_JOG_MIN : RACE_WEEK_LONGEST_JOG_MIN;
    if (s.estimatedDurationMin <= longest && !s.isKeySession && s.sessionType !== "long_run") return [s];
    return [toEasyJog(s, Math.min(s.estimatedDurationMin, EVE_JOG_MIN), week, jogs, easyPace, EASY_NOTES)];
  });

  // 3b. Clear long run target when long run was removed from this week
  const hasLongRun = week.sessions.some(s => s.sessionType === "long_run");
  if (!hasLongRun) {
    week.targetLongRunKm = 0;
  }

  // 4. Add the race session
  week.sessions.push(raceSession);

  // 5. Add opener session for priority A, or B with long race distance
  if (effectivePriority === "A" || (effectivePriority === "B" && isLongRace)) {
    const openerDay = (raceDay - OPENER_DAYS_BEFORE_RACE + 7) % 7;
    const hasSessionOnOpenerDay = week.sessions.some(s => s.dayOfWeek === openerDay);

    if (!hasSessionOnOpenerDay) {
      const openerWorkout = findOpenerWorkout(allWorkouts);
      if (openerWorkout) {
        week.sessions.push({
          dayOfWeek: openerDay,
          workoutId: openerWorkout.id,
          sessionType: "recovery",
          isKeySession: false,
          estimatedDurationMin: 25,
          targetDistanceKm: Math.round((25 / easyPace) * 2) / 2,
          notes: "Activation pr\u00e9-course : footing l\u00e9ger + quelques acc\u00e9l\u00e9rations",
          notesEn: "Pre-race activation: easy jog + a few strides",
          notesIt: "Attivazione pre-gara: corsa facile + qualche allungo",
          notesEs: "Activación precarrera: trote suave + algunas aceleraciones",
          notesDe: "Aktivierung vor dem Wettkampf: locker laufen + einige Steigerungen",
        });
      }
    }
  }

  // 6. Apply volume adjustments (using effective priority for volume config)
  // targetKm covers training sessions only, race distance is added on top
  const volumeConfig = INTERMEDIATE_RACE_VOLUME[effectivePriority];
  week.volumePercent = Math.round(week.volumePercent * volumeConfig.raceWeekPct);
  if (week.targetKm) {
    week.targetKm = Math.round(week.targetKm * volumeConfig.raceWeekPct) + goalDistanceKm;
  }

  // 7. Set metadata (preserve user's declared priority, not effective)
  week.intermediateRace = goal;
  const label = goal.raceName || goal.raceDistance;
  week.weekLabel = `Course interm\u00e9diaire : ${label}`;
  week.weekLabelEn = `Intermediate race: ${label}`;
  week.weekLabelIt = `Gara intermedia: ${label}`;
  week.weekLabelDe = `Vorbereitungswettkampf: ${goal.raceName || getRaceLabel(goal.raceDistance).de}`;
  week.weekLabelEs = `Carrera intermedia: ${goal.raceName || getRaceLabel(goal.raceDistance).es}`;

  // 8. Sort sessions by dayOfWeek
  week.sessions.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
}

// ── Pre/post race adjustments ─────────────────────────────────────

function applyPreRaceAdjustment(
  weeks: PlanWeek[],
  weekIdx: number,
  priority: RacePriority,
  adjustedWeeks: Set<number>,
  goalDistanceKm: number,
): void {
  const week = weeks[weekIdx];
  const volumeConfig = INTERMEDIATE_RACE_VOLUME[priority];

  // Save originals for adaptation tracking
  if (week._originalVolumePercent === undefined) {
    week._originalVolumePercent = week.volumePercent;
    week._originalTargetKm = week.targetKm;
  }

  // Right after a light week, a second light one would lose two weeks for one race
  const pct = weeks[weekIdx - 1]?.isRecoveryWeek ? Math.max(volumeConfig.preRaceWeekPct, 0.9) : volumeConfig.preRaceWeekPct;
  week.volumePercent = Math.round(week.volumePercent * pct);
  if (week.targetKm) {
    week.targetKm = Math.round(week.targetKm * pct);
  }

  // Cap long run: more aggressively for long races
  if (week.targetLongRunKm) {
    if (goalDistanceKm >= 21.1) {
      week.targetLongRunKm = Math.round(week.targetLongRunKm * 0.7);
    } else if (priority === "A") {
      week.targetLongRunKm = Math.round(week.targetLongRunKm * 0.7);
    }
  }

  adjustedWeeks.add(week.weekNumber);
}

function applyPostRaceAdjustment(
  weeks: PlanWeek[],
  weekIdx: number,
  priority: RacePriority,
  adjustedWeeks: Set<number>,
  goalDistanceKm: number,
  jogs: WorkoutTemplate[],
  easyPace: number,
): void {
  const week = weeks[weekIdx];
  const volumeConfig = INTERMEDIATE_RACE_VOLUME[priority];

  if (week._originalVolumePercent === undefined) {
    week._originalVolumePercent = week.volumePercent;
    week._originalTargetKm = week.targetKm;
    week._originalIsRecovery = week.isRecoveryWeek;
  }

  week.volumePercent = Math.round(week.volumePercent * volumeConfig.postRaceWeekPct);
  // A share of what has been run so far: a share of a bigger week to come was no lighter
  if (priority === "A") {
    const before = weeks.slice(0, weekIdx).filter((w) => !w.intermediateRace);
    const most = (key: "targetKm" | "targetLongRunKm") => Math.max(0, ...before.map((w) => w[key] ?? 0)) || Infinity;
    if (week.targetKm) week.targetKm = Math.min(week.targetKm, most("targetKm"));
    if (week.targetLongRunKm) week.targetLongRunKm = Math.min(week.targetLongRunKm, most("targetLongRunKm"));
  }
  if (week.targetKm) {
    week.targetKm = Math.round(week.targetKm * volumeConfig.postRaceWeekPct);
  }

  // Cap long run based on intermediate race distance
  if (week.targetLongRunKm) {
    if (goalDistanceKm >= 21.1) {
      // After semi+: cap long run at 60% of target
      week.targetLongRunKm = Math.round(week.targetLongRunKm * 0.6);
    } else if (goalDistanceKm >= 10 || priority === "A") {
      // After 10K+ or a race that mattered: cap long run at 80% of target
      week.targetLongRunKm = Math.round(week.targetLongRunKm * 0.8);
    }
  }

  // Priority A, which every race from the half marathon up is: a recovery week, nothing hard in it
  if (priority === "A") {
    easeSessions(week, (s) => s.isKeySession, (s) => Math.min(45, Math.round(s.estimatedDurationMin * 0.7)), jogs, easyPace);
    week.isRecoveryWeek = true;
  }

  adjustedWeeks.add(week.weekNumber);
}

// ── Helpers ───────────────────────────────────────────────────────

/**
 * Estimate race duration from distance, race type, and runner level.
 * Uses target pace if provided, otherwise estimates from runner level
 * with a trail penalty for off-road distances.
 */
function estimateRaceDurationMin(
  goal: IntermediateGoal,
  distanceKm: number,
  runnerLevel?: string,
): number {
  // If user specified a target pace, use it directly
  if (goal.targetPaceMinKm && goal.targetPaceMinKm > 0) {
    return Math.round(distanceKm * goal.targetPaceMinKm);
  }

  // Estimate pace from runner level (min/km, road)
  const basePace: Record<string, number> = {
    beginner: 6.5,
    intermediate: 5.5,
    advanced: 4.75,
    elite: 4.0,
  };
  let pace = basePace[runnerLevel ?? "intermediate"] ?? 5.5;

  // Trail penalty: off-road races are slower due to terrain + elevation
  const isTrail = ["trail_short", "trail", "ultra"].includes(goal.raceDistance);
  if (isTrail) pace *= 1.25;

  return Math.round(distanceKm * pace);
}

function findOpenerWorkout(workouts: WorkoutTemplate[]): WorkoutTemplate | undefined {
  // Look for opener/shakeout tagged workouts
  const openers = workouts.filter(
    w => w.selectionCriteria.tags.some(t => ["opener", "shakeout", "race-prep"].includes(t)),
  );
  if (openers.length > 0) return openers[0];

  // Fallback: any light recovery workout
  return workouts.find(
    w => w.category === "recovery" &&
    w.selectionCriteria.relativeLoad === "light",
  );
}
