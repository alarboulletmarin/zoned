/**
 * Pour ce jour : les deux séances que la feuille Ajouter une séance propose
 * en tête, chacune avec la raison qu'elle affiche en une ligne. Elles se
 * lisent sur la semaine telle qu'elle est (ce qui y manque, les jours
 * voisins) et sur la phase quand le plan en a une ; l'éditeur de semaine
 * n'en a pas, et seules les règles sans phase s'y appliquent.
 *
 * Dans l'ordre : un voisin dur (la veille ou le lendemain, semaines voisines
 * comprises) ne laisse proposer que du facile, jamais une qualité ni la
 * longue, pas plus qu'une séance dure déjà posée ce jour-là ; sinon la longue
 * si la semaine n'en a pas (le week-end seulement), une qualité si elle n'en
 * a pas ; puis le renfo s'il manque, puis un footing.
 */

import type { SessionType, TrainingPhase, WorkoutCategory, WorkoutTemplate } from "@/types";
import { getWorkoutDiscipline } from "@/types";
import type { PlanSession } from "@/types/plan";
import type { StrengthCategory, StrengthWorkoutTemplate } from "@/types/strength";
import { measureWorkout } from "@/lib/libraryFilters";

export type SuggestionReason =
  | "afterHard"
  | "beforeHard"
  | "noLong"
  | "noQuality"
  | "noStrength"
  | "likeEasy"
  | "easy";

export interface DaySuggestion {
  workout: WorkoutTemplate | StrengthWorkoutTemplate;
  reason: SuggestionReason;
}

export type WeekSession = Pick<PlanSession, "dayOfWeek" | "sessionType" | "estimatedDurationMin" | "workoutId">;

const QUALITY: ReadonlySet<SessionType> = new Set<SessionType>([
  "tempo",
  "threshold",
  "vo2max",
  "speed",
  "hills",
  "fartlek",
  "race_specific",
]);

const EASY: ReadonlySet<SessionType> = new Set<SessionType>(["recovery", "endurance"]);

/** Le renfo qui manque à une semaine : du renforcement, pas de la mobilité ni du foam roller. */
const STRENGTH_FOR_WEEK: ReadonlySet<StrengthCategory> = new Set<StrengthCategory>([
  "runner_full_body",
  "runner_lower",
  "runner_core",
]);

/** La qualité qui sert la phase. Pas de qualité en phase de récupération. */
const QUALITY_BY_PHASE: Record<Exclude<TrainingPhase, "recovery">, WorkoutCategory> = {
  base: "fartlek",
  build: "threshold",
  peak: "vma_intervals",
  taper: "race_pace",
};

// ponytail: durées cibles fixes hors footing, à lire sur le plan (longue
// prévue, niveau) si les suggestions tombent trop loin.
const LONG_TARGET_MIN = 90;
const QUALITY_TARGET_MIN = 50;
const STRENGTH_TARGET_MIN = 25;
const EASY_TARGET_MIN = 45;

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
}

/** La séance dont la durée est la plus proche de la cible, l'id départage. */
function closest<T extends WorkoutTemplate | StrengthWorkoutTemplate>(
  pool: readonly T[],
  target: number,
): T | undefined {
  let best: T | undefined;
  let bestGap = Infinity;
  for (const w of pool) {
    const gap = Math.abs(measureWorkout(w).duration - target);
    if (gap < bestGap || (gap === bestGap && best && w.id < best.id)) {
      best = w;
      bestGap = gap;
    }
  }
  return best;
}

export function suggestForDay(args: {
  day: number;
  week: readonly WeekSession[];
  phase?: TrainingPhase;
  /** Le catalogue de course ; les autres sports et les séances à soi sont écartés. */
  workouts: readonly WorkoutTemplate[];
  strength: readonly StrengthWorkoutTemplate[];
  /**
   * Les séances des semaines voisines qui touchent celle-ci : le dimanche
   * d'avant (`dayOfWeek` -1) et le lundi d'après (7). Elles ne comptent que
   * comme voisines, jamais dans ce qui manque à la semaine.
   */
  around?: readonly WeekSession[];
}): DaySuggestion[] {
  const { day, week, phase } = args;
  const near = [...week, ...(args.around ?? [])];
  const used = new Set(week.map((s) => s.workoutId));
  const running = args.workouts.filter(
    (w) => getWorkoutDiscipline(w) === "running" && !used.has(w.id),
  );
  const ofCategory = (category: WorkoutCategory) => running.filter((w) => w.category === category);
  const isHard = (s: WeekSession) => QUALITY.has(s.sessionType) || s.sessionType === "long_run";
  const hardOn = (d: number) => near.some((s) => s.dayOfWeek === d && isHard(s));
  const easyTarget = median(week.filter((s) => EASY.has(s.sessionType)).map((s) => s.estimatedDurationMin));

  const candidates: [SuggestionReason, DaySuggestion["workout"] | undefined][] = [];
  if (hardOn(day - 1)) {
    candidates.push(["afterHard", closest(ofCategory("recovery"), easyTarget ?? EASY_TARGET_MIN)]);
  } else if (hardOn(day + 1)) {
    candidates.push(["beforeHard", closest(ofCategory("endurance"), easyTarget ?? EASY_TARGET_MIN)]);
  } else if (!hardOn(day)) {
    // Le jour porte déjà une séance dure : on n'en ajoute pas une seconde.
    if (day >= 5 && !week.some((s) => s.sessionType === "long_run")) {
      candidates.push(["noLong", closest(ofCategory("long_run"), LONG_TARGET_MIN)]);
    }
    if (phase !== "recovery" && !week.some((s) => QUALITY.has(s.sessionType))) {
      candidates.push(["noQuality", closest(ofCategory(QUALITY_BY_PHASE[phase ?? "build"]), QUALITY_TARGET_MIN)]);
    }
  }
  if (!week.some((s) => s.sessionType === "strength")) {
    const strength = args.strength.filter((s) => STRENGTH_FOR_WEEK.has(s.category) && !used.has(s.id));
    candidates.push(["noStrength", closest(strength, STRENGTH_TARGET_MIN)]);
  }
  candidates.push([
    easyTarget === null ? "easy" : "likeEasy",
    closest(ofCategory("endurance"), easyTarget ?? EASY_TARGET_MIN),
  ]);

  const out: DaySuggestion[] = [];
  for (const [reason, workout] of candidates) {
    if (!workout || out.some((s) => s.workout.id === workout.id)) continue;
    out.push({ workout, reason });
    if (out.length === 2) break;
  }
  return out;
}
