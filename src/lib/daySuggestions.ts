/**
 * Pour ce jour : les deux séances que la feuille Ajouter une séance propose
 * en tête, chacune avec la raison qu'elle affiche en une ligne.
 *
 * Les règles sont celles du générateur de plans, appliquées à un seul jour :
 *
 * - Jamais deux jours durs de suite (Daniels, Pfitzinger ; `weekTemplate.ts`
 *   espace les séances clés de la longue et entre elles). Un voisin dur, la
 *   veille ou le lendemain, semaines voisines comprises, ou une séance dure
 *   déjà posée ce jour-là, ne laisse proposer que du facile.
 * - La longue, le jour de la longue du plan (le week-end sans plan).
 * - Une ou deux séances de qualité : une en phase de base jusqu'à cinq jours
 *   par semaine, deux ensuite, aucune en semaine ou en phase de récupération
 *   (80/20 de Seiler, `buildWeekTemplate`). Son type suit la phase et la
 *   distance visée (`getKeySessionTypes`), en tournant d'une semaine à
 *   l'autre comme le générateur.
 * - Le renfo s'il manque (Rønnestad 2014, `strengthIntegration.ts`), du
 *   renforcement, pas de la mobilité.
 * - Sinon un footing.
 *
 * Le choix d'une séance suit aussi le sélecteur (`selector.ts`) : rien au
 * dessus du niveau du coureur, rien de situationnel, de social ou d'expert
 * pour qui n'est pas avancé, et la phase quand le catalogue le permet. La
 * durée visée est celle des séances du même type déjà posées (la semaine,
 * puis la précédente), et la durée comparée est celle que la séance aura une
 * fois posée (`placedDurationFor`).
 */

import type { Difficulty, SessionType, TrainingPhase, WorkoutTemplate } from "@/types";
import { getWorkoutDiscipline } from "@/types";
import type { PlanSession, RaceDistance } from "@/types/plan";
import type { StrengthCategory, StrengthWorkoutTemplate } from "@/types/strength";
import { DIFFICULTIES } from "@/lib/libraryFilters";
import { getKeySessionTypes } from "@/lib/planGenerator/constants";
import { isPlanEligible } from "@/lib/planGenerator/selector";
import { placedDurationFor } from "@/lib/sessionPrecision";

export type SuggestionReason =
  | "afterHard"
  | "beforeHard"
  | "noLong"
  | "noQuality"
  | "secondQuality"
  | "noStrength"
  | "likeEasy"
  | "easy";

export interface DaySuggestion {
  workout: WorkoutTemplate | StrengthWorkoutTemplate;
  reason: SuggestionReason;
}

export type WeekSession = Pick<PlanSession, "dayOfWeek" | "sessionType" | "estimatedDurationMin" | "workoutId">;

/** Ce que l'on sait de la semaine du jour. Tout est facultatif hors `week`. */
export interface DayContext {
  week: readonly WeekSession[];
  /**
   * Les séances des semaines voisines qui touchent celle-ci : le dimanche
   * d'avant (`dayOfWeek` -1) et le lundi d'après (7). Elles ne comptent que
   * comme voisines, jamais dans ce qui manque à la semaine.
   */
  around?: readonly WeekSession[];
  /** La semaine précédente, pour les durées visées seulement. */
  reference?: readonly WeekSession[];
  phase?: TrainingPhase;
  recoveryWeek?: boolean;
  weekNumber?: number;
  raceDistance?: RaceDistance;
  level?: Difficulty;
  longRunDay?: number;
  daysPerWeek?: number;
}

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

/** Sans séance du même type posée nulle part, ce que vise chaque suggestion. */
const FALLBACK_MIN = { easy: 45, long: 90, quality: 50, strength: 25 };

/** Sans plan (l'éditeur de semaine), le niveau que l'on suppose. */
const DEFAULT_LEVEL: Difficulty = "intermediate";

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
}

/** Garde le filtre seulement s'il laisse quelque chose, comme `soft` du sélecteur. */
function soft<T>(pool: T[], keep: (item: T) => boolean): T[] {
  const kept = pool.filter(keep);
  return kept.length > 0 ? kept : pool;
}

/** La séance dont la durée posée est la plus proche de la cible, l'id départage. */
function closest<T extends WorkoutTemplate | StrengthWorkoutTemplate>(
  pool: readonly T[],
  target: number,
): T | undefined {
  let best: T | undefined;
  let bestGap = Infinity;
  for (const w of pool) {
    const gap = Math.abs(placedDurationFor(w) - target);
    if (gap < bestGap || (gap === bestGap && best && w.id < best.id)) {
      best = w;
      bestGap = gap;
    }
  }
  return best;
}

export function suggestForDay(
  args: DayContext & {
    day: number;
    /** Le catalogue de course ; les autres sports et les séances à soi sont écartés. */
    workouts: readonly WorkoutTemplate[];
    strength: readonly StrengthWorkoutTemplate[];
  },
): DaySuggestion[] {
  const { day, week, phase } = args;
  const level = args.level ?? DEFAULT_LEVEL;
  const rank = DIFFICULTIES.indexOf(level);
  const used = new Set(week.map((s) => s.workoutId));

  // Le vivier du sélecteur : la course, rien au-dessus du niveau, rien que
  // le plan ne saurait promettre, la phase si le catalogue le permet.
  let running = args.workouts.filter(
    (w) =>
      getWorkoutDiscipline(w) === "running" &&
      !used.has(w.id) &&
      DIFFICULTIES.indexOf(w.difficulty) <= rank &&
      isPlanEligible(w, level),
  );
  if (phase) running = soft(running, (w) => w.selectionCriteria.phases.includes(phase));
  const ofType = (type: SessionType) => running.filter((w) => w.sessionType === type);

  const near = [...week, ...(args.around ?? [])];
  const isHard = (s: WeekSession) => QUALITY.has(s.sessionType) || s.sessionType === "long_run";
  const hardOn = (d: number) => near.some((s) => s.dayOfWeek === d && isHard(s));

  const measured = [...week, ...(args.reference ?? [])];
  const typical = (keep: (s: WeekSession) => boolean) =>
    median(measured.filter(keep).map((s) => s.estimatedDurationMin));
  const easyTarget = typical((s) => EASY.has(s.sessionType)) ?? FALLBACK_MIN.easy;

  const candidates: [SuggestionReason, DaySuggestion["workout"] | undefined][] = [];
  if (hardOn(day - 1)) {
    candidates.push(["afterHard", closest(ofType("recovery"), easyTarget)]);
  } else if (hardOn(day + 1)) {
    candidates.push(["beforeHard", closest(ofType("endurance"), easyTarget)]);
  } else if (!hardOn(day)) {
    const isLongRunDay = args.longRunDay != null ? day === args.longRunDay : day >= 5;
    if (isLongRunDay && !week.some((s) => s.sessionType === "long_run")) {
      const target = typical((s) => s.sessionType === "long_run") ?? FALLBACK_MIN.long;
      candidates.push(["noLong", closest(ofType("long_run"), target)]);
    }
    const qualityCount = week.filter((s) => QUALITY.has(s.sessionType)).length;
    const qualityCap =
      args.recoveryWeek || phase === "recovery"
        ? 0
        : !phase || (phase === "base" && (args.daysPerWeek ?? 4) <= 5)
          ? 1
          : 2;
    if (qualityCount < qualityCap) {
      // Le type du générateur, tourné d'une semaine à l'autre : le premier
      // qui a une séance dans le vivier.
      const types = getKeySessionTypes(phase ?? "build", args.raceDistance);
      const offset = types.length > 0 ? (args.weekNumber ?? 0) % types.length : 0;
      const rotated = [...types.slice(offset), ...types.slice(0, offset)];
      const pool = rotated.map(ofType).find((list) => list.length > 0) ?? [];
      const target = typical((s) => QUALITY.has(s.sessionType)) ?? FALLBACK_MIN.quality;
      candidates.push([qualityCount === 0 ? "noQuality" : "secondQuality", closest(pool, target)]);
    }
  }
  if (!week.some((s) => s.sessionType === "strength")) {
    const strength = args.strength.filter(
      (s) => STRENGTH_FOR_WEEK.has(s.category) && !used.has(s.id) && DIFFICULTIES.indexOf(s.difficulty) <= rank,
    );
    const target = typical((s) => s.sessionType === "strength") ?? FALLBACK_MIN.strength;
    candidates.push(["noStrength", closest(strength, target)]);
  }
  candidates.push([
    week.some((s) => EASY.has(s.sessionType)) ? "likeEasy" : "easy",
    closest(ofType("endurance"), easyTarget),
  ]);

  const out: DaySuggestion[] = [];
  for (const [reason, workout] of candidates) {
    if (!workout || out.some((s) => s.workout.id === workout.id)) continue;
    out.push({ workout, reason });
    if (out.length === 2) break;
  }
  return out;
}
