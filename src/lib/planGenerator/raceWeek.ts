import type { RaceDistance, PlanWeek, PlanSession, TrainingGoal } from "@/types/plan";
import type { Difficulty, WorkoutTemplate } from "@/types";
import { DISTANCE_TAGS, OPENER_DAYS_BEFORE_RACE } from "./constants";
import { computeBlockLoad, sessionTypeToIntensity } from "./paceEngine";
import { INTENSITY_TO_ZONE } from "./sessionBuilder";

/** Floor for race-week jogs, shorter than this is not a run, it's a warm-up */
const RACE_WEEK_MIN_SESSION_MIN = 25;
/**
 * Ceiling for a race-week jog, above it the week stops being a taper. By
 * distance for beginners and intermediates: a 60-minute jog and a 60-minute
 * walk-run in the week of a half marathon read as a training week. Advanced
 * runners on big volumes keep the hour (Pfitzinger's race weeks).
 */
export const RACE_WEEK_MAX_SESSION_MIN: Record<RaceDistance, number> = {
  "5K": 35,
  "10K": 40,
  semi: 45,
  marathon: 50,
  trail_short: 45,
  trail: 50,
  ultra: 55,
};
const RACE_WEEK_MAX_SESSION_MIN_ADVANCED = 60;
/** A race-pace reminder sits at least this many days before the race */
export const SHARPENER_MIN_DAYS_BEFORE_RACE = 4;
/** The pre-race opener, easy jog plus strides */
export const OPENER_MIN = 25;

export const RACE_WEEK_JOG = {
  notes: "Footing léger - semaine de course",
  notesEn: "Easy jog - race week",
  notesIt: "Corsa facile - settimana gara",
  notesEs: "Trote suave - semana de carrera",
  notesDe: "Locker laufen - Wettkampfwoche",
};

export function getRaceLabel(raceDistance: RaceDistance): { fr: string; en: string; it: string; es: string; de: string } {
  switch (raceDistance) {
    case "5K": return { fr: raceDistance, en: raceDistance, it: "5 km", es: "5 km", de: "5 km" };
    case "10K": return { fr: raceDistance, en: raceDistance, it: "10 km", es: "10 km", de: "10 km" };
    case "semi": return { fr: "Semi-marathon", en: "Half Marathon", it: "Mezza maratona", es: "Medio maratón", de: "Halbmarathon" };
    case "marathon": return { fr: raceDistance, en: raceDistance, it: "Maratona", es: "Maratón", de: "Marathon" };
    case "trail_short": return { fr: "Trail court", en: "Short Trail", it: "Trail corto", es: "Trail corto", de: "Kurzer Trail" };
    case "trail": return { fr: "Trail", en: "Trail", it: "Trail", es: "Trail", de: "Trail" };
    case "ultra": return { fr: "Ultra trail", en: "Ultra Trail", it: "Ultra trail", es: "Ultratrail", de: "Ultratrail" };
    default: return { fr: raceDistance, en: raceDistance, it: raceDistance, es: raceDistance, de: raceDistance };
  }
}

/**
 * Generate the race week (last week of plan).
 */
export function generateRaceWeek(
  weekNumber: number,
  raceDistance: RaceDistance,
  daysPerWeek: number,
  longRunDay: number, // This becomes race day (0=Mon...6=Sun)
  difficulty: Difficulty,
  allWorkouts: WorkoutTemplate[],
  /** Average easy pace (min/km), states the jogs in km like every other week */
  easyPaceMinKm?: number,
  /** Training km the volume model plans for race week (the race excluded) */
  targetKm?: number,
  trainingGoal?: TrainingGoal,
): PlanWeek {
  const sessions: PlanSession[] = [];

  // Race day
  const raceLabel = getRaceLabel(raceDistance);
  const raceDaySession: PlanSession = {
    dayOfWeek: longRunDay,
    workoutId: "__race_day__",
    sessionType: "race_specific",
    isKeySession: true,
    estimatedDurationMin: 0, // Race duration varies
    notes: `Jour de course - ${raceLabel.fr}`,
    notesEn: `Race day - ${raceLabel.en}`,
    notesIt: `Giorno di gara - ${raceLabel.it}`,
    notesEs: `Día de carrera - ${raceLabel.es}`,
    notesDe: `Wettkampftag - ${raceLabel.de}`,
  };
  sessions.push(raceDaySession);

  // Opener session 2 days before race
  const openerDay = (longRunDay - OPENER_DAYS_BEFORE_RACE + 7) % 7;
  const openerWorkout = findOpenerWorkout(allWorkouts, difficulty);
  // Rien ne se court après la course dans sa propre semaine : une course du
  // lundi ou du mardi n'a pas d'activation dans la semaine, elle tombe dans
  // celle d'avant que le plan ne réécrit pas.
  const openerInWeek = openerDay < longRunDay;
  if (openerWorkout && openerInWeek) {
    sessions.push({
      dayOfWeek: openerDay,
      workoutId: openerWorkout.id,
      sessionType: "recovery",
      isKeySession: false,
      estimatedDurationMin: OPENER_MIN,
      notes: "Activation pré-course : footing léger + quelques accélérations",
      notesEn: "Pre-race activation: easy jog + a few strides",
      notesIt: "Attivazione pre-gara: corsa facile + qualche allungo",
      notesEs: "Activación precarrera: trote suave + algunas aceleraciones",
      notesDe: "Aktivierung vor dem Wettkampf: locker laufen + einige Steigerungen",
    });
  }

  // Fill easy days earlier in the week (avoid the day before race = rest day)
  const usedDays = new Set([longRunDay, openerDay]);
  const dayBeforeRace = (longRunDay - 1 + 7) % 7;
  usedDays.add(dayBeforeRace); // Keep day before race free (rest)

  const recoveryWorkouts = plainJogs(allWorkouts, difficulty);

  // Only add easy runs on non-consecutive days, well before the race
  const candidateDays = [0, 1, 2, 3, 4, 5, 6]
    .filter(d => !usedDays.has(d))
    .filter(d => d < longRunDay)
    .filter(d => {
      // At least 3 days before race (circular)
      const daysBeforeRace = (longRunDay - d + 7) % 7;
      return daysBeforeRace >= 3;
    })
    .filter(d => {
      // Not adjacent to opener day (ensure rest between)
      const distToOpener = Math.min(Math.abs(d - openerDay), 7 - Math.abs(d - openerDay));
      return distToOpener >= 2;
    });

  const maxExtraSessions = Math.max(0, daysPerWeek - 2);
  const easyDays = candidateDays.slice(0, maxExtraSessions);

  // Size the jogs on the volume model's race-week target. Fixed 25-minute
  // jogs delivered 20 % of peak on a marathon plan when the published
  // ladders keep 33-42 %; the opener is fixed, the jogs share the rest.
  let jogMinutes = RACE_WEEK_MIN_SESSION_MIN;
  if (targetKm && targetKm > 0 && easyPaceMinKm && easyPaceMinKm > 0 && easyDays.length > 0) {
    const openerKm = openerWorkout ? OPENER_MIN / easyPaceMinKm : 0;
    const perJogKm = Math.max(0, targetKm - openerKm) / easyDays.length;
    jogMinutes = Math.round(perJogKm * easyPaceMinKm);
  }
  const maxJog = getDifficultyLevel(difficulty) >= 3
    ? RACE_WEEK_MAX_SESSION_MIN_ADVANCED
    : RACE_WEEK_MAX_SESSION_MIN[raceDistance];
  jogMinutes = Math.min(maxJog, Math.max(RACE_WEEK_MIN_SESSION_MIN, jogMinutes));

  // Intensity is kept through the taper, volume is what drops (Bosquet 2007).
  // A runner chasing a time gets a few minutes at race pace early in the
  // week instead of a jog; "finish" plans and 3-day weeks keep their jogs.
  const sharpener = trainingGoal && trainingGoal !== "finish" && daysPerWeek >= 4
    ? findSharpenerWorkout(allWorkouts, difficulty, raceDistance)
    : undefined;
  const sharpenerDay = sharpener
    ? easyDays.find((d) => (longRunDay - d + 7) % 7 >= SHARPENER_MIN_DAYS_BEFORE_RACE)
    : undefined;
  if (sharpener && sharpenerDay !== undefined) {
    const minutes = Math.round((sharpener.typicalDuration.min + sharpener.typicalDuration.max) / 2);
    sessions.push({
      dayOfWeek: sharpenerDay,
      workoutId: sharpener.id,
      sessionType: "race_specific",
      isKeySession: true,
      estimatedDurationMin: Math.min(maxJog, minutes),
      notes: "Rappel d'allure : quelques minutes à l'allure de course, rien de plus",
      notesEn: "Pace reminder: a few minutes at race pace, nothing more",
      notesIt: "Richiamo di ritmo: qualche minuto al ritmo gara, niente di più",
      notesEs: "Recordatorio de ritmo: unos minutos a ritmo de carrera, nada más",
      notesDe: "Tempogefühl: nur wenige Minuten im Wettkampftempo",
    });
  }

  easyDays.filter((d) => d !== sharpenerDay).forEach((day, i) => {
    // Rotate through the pool so race week isn't the same jog three days running
    const workout = recoveryWorkouts[i % Math.max(1, recoveryWorkouts.length)];
    if (workout) {
      sessions.push({
        dayOfWeek: day,
        workoutId: workout.id,
        sessionType: "recovery",
        isKeySession: false,
        estimatedDurationMin: jogMinutes,
        ...RACE_WEEK_JOG,
      });
    }
  });

  // State the jogs in km so race week reads like every other week.
  // The race marker itself keeps no distance: it is an event, not training
  // volume, and counting it would double the week's reported load.
  if (easyPaceMinKm && easyPaceMinKm > 0) {
    for (const s of sessions) {
      if (s.workoutId === "__race_day__") continue;
      s.targetDistanceKm = Math.round((s.estimatedDurationMin / easyPaceMinKm) * 2) / 2;
      // Easy jogs carry little load, but not none. The pace reminder is
      // scored like any other key session, at its session type's zone.
      const zone = s.sessionType === "race_specific"
        ? INTENSITY_TO_ZONE[sessionTypeToIntensity(s.sessionType, raceDistance)]
        : 2;
      s.loadScore = Math.round(computeBlockLoad(s.estimatedDurationMin, zone) * 10) / 10;
    }
  }

  // Sort sessions by day
  sessions.sort((a, b) => a.dayOfWeek - b.dayOfWeek);

  return {
    weekNumber,
    phase: "taper",
    isRecoveryWeek: false,
    volumePercent: 40,
    sessions,
    weekLabel: "Semaine de course",
    weekLabelEn: "Race week",
    weekLabelIt: "Settimana gara",
    weekLabelEs: "Semana de carrera",
    weekLabelDe: "Wettkampfwoche",
  };
}

/**
 * A plain jog: no walk-run, nothing meant for after a race, nothing that
 * needs a pool or a yoga mat.
 */
export function plainJogs(workouts: WorkoutTemplate[], difficulty: Difficulty): WorkoutTemplate[] {
  const light = workouts.filter(
    (w) => w.category === "recovery" &&
    w.selectionCriteria.relativeLoad === "light" &&
    getDifficultyLevel(w.difficulty) <= getDifficultyLevel(difficulty)
  );
  const plain = light.filter((w) => {
    const tags = w.selectionCriteria.tags;
    return !tags.includes("walk-run") && !tags.includes("post-race") && !tags.includes("situational");
  });
  return plain.length > 0 ? plain : light;
}

/** `session` turned into an easy jog of `minutes`, on a template the week does not hold yet */
export function toEasyJog(
  session: PlanSession,
  minutes: number,
  week: PlanWeek,
  jogs: Pick<WorkoutTemplate, "id">[],
  easyPaceMinKm: number,
  notes: Pick<PlanSession, "notes" | "notesEn" | "notesIt" | "notesEs" | "notesDe">,
): PlanSession {
  const used = new Set(week.sessions.map((s) => s.workoutId));
  const free = jogs.filter((w) => !used.has(w.id));
  const pool = free.length > 0 ? free : jogs;
  return {
    dayOfWeek: session.dayOfWeek,
    workoutId: pool[session.dayOfWeek % Math.max(1, pool.length)]?.id ?? session.workoutId,
    sessionType: "recovery",
    isKeySession: false,
    estimatedDurationMin: minutes,
    targetDurationMin: minutes,
    targetDistanceKm: Math.round((minutes / easyPaceMinKm) * 2) / 2,
    loadScore: computeBlockLoad(minutes, 2),
    ...notes,
  };
}

const RACE_IS_CLOSE = {
  notes: "Footing léger, la course approche",
  notesEn: "Easy jog, the race is close",
  notesIt: "Corsa facile, la gara è vicina",
  notesEs: "Trote suave, la carrera está cerca",
  notesDe: "Locker laufen, der Wettkampf steht bevor",
};

/** The last long run and the last key session before a race, in days */
const LONG_RUN_MIN_DAYS_BEFORE_RACE = 5;

/**
 * Ease the week before a race that falls early in the next one.
 *
 * The race week only rules its own days: with a race on Monday, the Sunday
 * long run landed on the eve. `raceDay` is the weekday of the race, in the
 * week after `week`. Returns whether anything changed.
 */
export function easeWeekBeforeRace(
  week: PlanWeek,
  raceDay: number,
  raceDistance: RaceDistance,
  jogs: Pick<WorkoutTemplate, "id">[],
  easyPaceMinKm: number,
): boolean {
  const daysBefore = (s: PlanSession) => raceDay + 7 - s.dayOfWeek;
  let changed = false;
  for (const s of [...week.sessions]) {
    const days = daysBefore(s);
    if (s.workoutId.startsWith("__")) continue;
    // Rest on the eve, and no strength work two days out
    if (days <= (s.sessionType === "strength" ? 2 : 1)) {
      week.sessions = week.sessions.filter((x) => x !== s);
      changed = true;
      continue;
    }
    if (s.sessionType === "strength") continue;
    const tooLate = (s.sessionType === "long_run" && days < LONG_RUN_MIN_DAYS_BEFORE_RACE)
      || (s.isKeySession && days < SHARPENER_MIN_DAYS_BEFORE_RACE);
    const longest = days === OPENER_DAYS_BEFORE_RACE ? OPENER_MIN : RACE_WEEK_MAX_SESSION_MIN[raceDistance];
    if (!tooLate && (days >= SHARPENER_MIN_DAYS_BEFORE_RACE || s.estimatedDurationMin <= longest)) continue;
    const jog = toEasyJog(s, Math.min(longest, s.estimatedDurationMin), week, jogs, easyPaceMinKm, RACE_IS_CLOSE);
    week.sessions = week.sessions.map((x) => (x === s ? jog : x));
    changed = true;
  }
  if (changed) {
    week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    const longRun = week.sessions.find((s) => s.sessionType === "long_run");
    week.targetLongRunKm = longRun?.targetDistanceKm ?? 0;
  }
  return changed;
}

/**
 * Keep the pace reminder off the day after a hard Sunday: it moves to Tuesday
 * when the race leaves room for it, and becomes a jog otherwise.
 */
export function spaceSharpener(
  before: PlanWeek,
  raceWeek: PlanWeek,
  raceDay: number,
  jogs: Pick<WorkoutTemplate, "id">[],
  easyPaceMinKm: number,
): void {
  const hardSunday = before.sessions.some((s) => s.dayOfWeek === 6 && (s.isKeySession || s.sessionType === "long_run"));
  const sharpener = raceWeek.sessions.find((s) => s.dayOfWeek === 0 && s.isKeySession && !s.workoutId.startsWith("__"));
  if (!hardSunday || !sharpener) return;
  if (raceDay - 1 >= SHARPENER_MIN_DAYS_BEFORE_RACE) {
    raceWeek.sessions = raceWeek.sessions
      .map((s) => (s === sharpener ? { ...s, dayOfWeek: 1 } : s.dayOfWeek === 1 ? { ...s, dayOfWeek: 0 } : s))
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek);
    return;
  }
  const jog = toEasyJog(sharpener, sharpener.estimatedDurationMin, raceWeek, jogs, easyPaceMinKm, RACE_IS_CLOSE);
  raceWeek.sessions = raceWeek.sessions.map((s) => (s === sharpener ? jog : s));
}

/** A short race-pace session written for the taper, at or below the runner's level */
function findSharpenerWorkout(
  workouts: WorkoutTemplate[],
  difficulty: Difficulty,
  raceDistance: RaceDistance,
): WorkoutTemplate | undefined {
  const level = getDifficultyLevel(difficulty);
  const allDistanceTags = new Set(Object.values(DISTANCE_TAGS).flat());
  const ownTags = new Set(DISTANCE_TAGS[raceDistance]);
  // A template written for one distance ("6km confiance 10K") stays with it
  const fitsDistance = (w: WorkoutTemplate) => {
    const tagged = w.selectionCriteria.tags.filter((t) => allDistanceTags.has(t));
    return tagged.length === 0 || tagged.some((t) => ownTags.has(t));
  };
  return workouts
    .filter((w) =>
      w.category === "race_pace" &&
      w.selectionCriteria.phases.includes("taper") &&
      w.selectionCriteria.tags.includes("taper") &&
      w.selectionCriteria.tags.includes("pre-race") &&
      fitsDistance(w) &&
      !w.selectionCriteria.tags.includes("situational") &&
      getDifficultyLevel(w.difficulty) <= level,
    )
    .sort((a, b) =>
      getDifficultyLevel(b.difficulty) - getDifficultyLevel(a.difficulty)
      || b.selectionCriteria.priorityScore - a.selectionCriteria.priorityScore,
    )[0];
}

function findOpenerWorkout(workouts: WorkoutTemplate[], difficulty: Difficulty): WorkoutTemplate | undefined {
  // Look for opener/shakeout tagged workouts
  const openers = workouts.filter(
    w => w.selectionCriteria.tags.some(t => ["opener", "shakeout", "race-prep"].includes(t)) &&
    getDifficultyLevel(w.difficulty) <= getDifficultyLevel(difficulty)
  );
  if (openers.length > 0) return openers[0];

  // Fallback: any light recovery workout
  return workouts.find(
    w => w.category === "recovery" &&
    w.selectionCriteria.relativeLoad === "light" &&
    getDifficultyLevel(w.difficulty) <= getDifficultyLevel(difficulty)
  );
}

function getDifficultyLevel(d: Difficulty): number {
  const levels: Record<Difficulty, number> = { beginner: 1, intermediate: 2, advanced: 3, elite: 4 };
  return levels[d];
}

// getAvailableDays removed, race week uses inline day selection logic
