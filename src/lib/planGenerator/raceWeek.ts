import type { RaceDistance, PlanWeek, PlanSession } from "@/types/plan";
import type { Difficulty, WorkoutTemplate } from "@/types";
import { OPENER_DAYS_BEFORE_RACE } from "./constants";
import { computeBlockLoad } from "./paceEngine";

/**
 * Ceiling for a race-week jog, above it the week stops being a taper: a
 * 60-minute jog in the week of a half marathon read as a training week.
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

/** The last week of the plan: the race, after the few runs that lead to it */
export function generateRaceWeek(weekNumber: number, raceDistance: RaceDistance, raceDay: number, runs: PlanSession[]): PlanWeek {
  const raceLabel = getRaceLabel(raceDistance);
  const race: PlanSession = {
    dayOfWeek: raceDay,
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

  return {
    weekNumber,
    phase: "taper",
    isRecoveryWeek: false,
    volumePercent: 40,
    sessions: [...runs, race],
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

function getDifficultyLevel(d: Difficulty): number {
  const levels: Record<Difficulty, number> = { beginner: 1, intermediate: 2, advanced: 3, elite: 4 };
  return levels[d];
}

// getAvailableDays removed, race week uses inline day selection logic
