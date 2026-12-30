import type { AnyWorkoutTemplate, TrainingPhase } from "@/types";
import type { AssistedPlanConfig, PlanSession, RaceDistance } from "@/types/plan";
import { RECOMMENDED_PLAN_WEEKS } from "@/lib/planGenerator/constants";
import { calculatePlanWeekCount, defaultPlanStart, planLastDay } from "@/lib/planDates";

/**
 * Le plan de l'accueil, sans React : les réponses de la phrase à trous, ce
 * qu'elles demandent au générateur, et comment lire la semaine choisie.
 *
 * Rien de lourd ici. Ce qui a besoin du générateur ou du catalogue vit dans
 * `homePlanBuild.ts`, chargé à la première réponse changée.
 */

/** `zero` est le plan prêt De zéro à 30 minutes. Pas de trail : il passe par le parcours. */
export const HOME_GOALS = ["zero", "5K", "10K", "semi", "marathon"] as const satisfies readonly (
  | "zero"
  | RaceDistance
)[];
export type HomeGoal = (typeof HOME_GOALS)[number];

export const HOME_DAYS = [3, 4, 5] as const;
export type HomeDays = (typeof HOME_DAYS)[number];

export interface HomeAnswers {
  goal: HomeGoal;
  /** "YYYY-MM-DD", ou null tant que la phrase dit dans N semaines. */
  date: string | null;
  days: HomeDays;
}

/** Les réponses de l'instantané, celles du HTML prérendu. */
export const INITIAL_ANSWERS: HomeAnswers = { goal: "10K", date: null, days: 3 };

export const ZERO_SLUG = "zero-a-30-minutes";
export const RACE_DAY = "__race_day__";

const DEFAULT_WEEKS = 12;

export type HomeSession = Pick<
  PlanSession,
  "dayOfWeek" | "workoutId" | "estimatedDurationMin" | "targetDistanceKm" | "scaledRepetitions"
>;

export interface HomeWeek {
  phase: TrainingPhase;
  /** Semaine allégée. */
  light: boolean;
  km: number;
  /** Part du temps en Z3, puis en Z4 et plus, en %. Le reste est facile. */
  mid: number;
  hard: number;
  sessions: HomeSession[];
}

export interface HomePlan {
  weeks: HomeWeek[];
  /** Les gabarits des séances du plan, par identifiant. */
  workouts: Record<string, AnyWorkoutTemplate>;
}

export function isInitial(a: HomeAnswers): boolean {
  return a.goal === INITIAL_ANSWERS.goal && a.date === null && a.days === INITIAL_ANSWERS.days;
}

/** Le minimum conseillé pour cet objectif. */
export function minWeeksOf(goal: HomeGoal): number {
  return goal === "zero" ? 0 : RECOMMENDED_PLAN_WEEKS[goal].min;
}

/** Dans combien de semaines, tant qu'aucune date n'est choisie. */
export function relativeWeeksOf(goal: HomeGoal): number {
  return Math.max(DEFAULT_WEEKS, minWeeksOf(goal));
}

/** La date de la course : celle choisie, sinon le dimanche de la dernière semaine. */
export function raceDateOf(a: HomeAnswers, today: string): string {
  return a.date ?? planLastDay(defaultPlanStart(today), relativeWeeksOf(a.goal));
}

/** La date choisie laisse moins que le minimum conseillé. */
export function isTooSoon(a: HomeAnswers, today: string): boolean {
  return (
    a.goal !== "zero" &&
    a.date !== null &&
    calculatePlanWeekCount(defaultPlanStart(today), a.date) < minWeeksOf(a.goal)
  );
}

/**
 * Ce que le parcours demanderait au générateur pour ces réponses, avant que
 * la personne règle son niveau. Un test tient cette configuration égale à
 * celle de `buildAssistedConfig`, trop lourde pour la page.
 */
export function homeConfig(a: HomeAnswers, today: string): AssistedPlanConfig | null {
  if (a.goal === "zero" || isInitial(a) || isTooSoon(a, today)) return null;
  const raceDate = raceDateOf(a, today);
  return {
    id: "preview",
    createdAt: `${today}T00:00:00.000Z`,
    raceDistance: a.goal,
    raceDate,
    runnerLevel: "intermediate",
    daysPerWeek: a.days,
    longRunDay: 6,
    startDate: defaultPlanStart(today),
    endDate: raceDate,
    planPurpose: "race",
    trainingGoal: "time",
  };
}

/**
 * Le parcours, déjà rempli. Sans `today` (HTML prérendu), le lien part sans
 * date : le parcours la demande alors, il ne casse pas.
 */
export function startHref(a: HomeAnswers, today: string | null): string {
  if (a.goal === "zero") return `/plan/new?prebuilt=${ZERO_SLUG}`;
  const params = new URLSearchParams({ distance: a.goal, days: String(a.days) });
  const date = today ? raceDateOf(a, today) : a.date;
  if (date) params.set("date", date);
  return `/plan/new?${params}`;
}

export interface HomePhase {
  phase: TrainingPhase;
  /** Index de la première et de la dernière semaine. */
  start: number;
  end: number;
}

export function phasesOf(weeks: readonly Pick<HomeWeek, "phase">[]): HomePhase[] {
  const out: HomePhase[] = [];
  weeks.forEach(({ phase }, i) => {
    const last = out.at(-1);
    if (last?.phase === phase) last.end = i;
    else out.push({ phase, start: i, end: i });
  });
  return out;
}

/** La semaine montrée d'abord : vers le milieu, jamais une semaine allégée si une autre suit. */
export function openingWeek(weeks: readonly Pick<HomeWeek, "light">[]): number {
  const from = Math.round(weeks.length * 0.44);
  const i = weeks.findIndex((w, index) => index >= from && !w.light);
  return i === -1 ? Math.max(0, Math.min(from, weeks.length - 1)) : i;
}

/** La même place dans un plan d'une autre longueur. */
export function samePlace(index: number, from: number, to: number): number {
  if (to < 1) return 0;
  return from > 1 ? Math.round((index / (from - 1)) * (to - 1)) : Math.min(index, to - 1);
}

export type WeekPose = 1 | 2 | 3 | 4 | 5 | "finish";

/** La pose du Point dit la semaine : la ligne d'arrivée, l'allégée, puis la phase. */
export function poseOf(weeks: readonly Pick<HomeWeek, "phase" | "light">[], index: number): WeekPose {
  const week = weeks[index];
  if (index === weeks.length - 1) return "finish";
  if (week.light) return 1;
  switch (week.phase) {
    case "build":
      return 4;
    case "peak":
      return 5;
    case "taper":
      return 3;
    case "recovery":
      return 1;
    case "base":
      return 2;
  }
}
