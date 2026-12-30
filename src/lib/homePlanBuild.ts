import { getWorkoutById } from "@/data/workouts";
import { planZeroA30Minutes } from "@/data/prebuilt-plans/plans/zero-a-30-minutes";
import { RACE_DAY, type HomePlan, type HomeWeek } from "@/lib/homePlan";
import { planSessionWorkout } from "@/lib/planSessionWorkout";
import { addSessionZoneMinutes, computeWeekKm } from "@/lib/planStats";
import { isStrengthWorkout, type AnyWorkoutTemplate } from "@/types";
import type { PlanWeek } from "@/types/plan";

/**
 * Un plan, réduit à ce que l'accueil dessine. Module chargé à la demande, avec
 * le catalogue : la page part d'un instantané (`src/data/home-snapshot.json`)
 * que `scripts/generate-home-snapshot.ts` écrit avec cette même fonction.
 */
export async function toHomePlan(weeks: readonly PlanWeek[]): Promise<HomePlan> {
  // La récupération d'après course n'est plus la préparation que la phrase annonce.
  const prep = weeks.filter((w) => w.phase !== "recovery");
  const ids = new Set(prep.flatMap((w) => w.sessions.map((s) => s.workoutId)));
  ids.delete(RACE_DAY);
  const workouts: Record<string, AnyWorkoutTemplate> = {};
  await Promise.all(
    [...ids].map(async (id) => {
      const workout = await getWorkoutById(id);
      if (!workout) throw new Error(`Unknown session in a plan: ${id}`);
      workouts[id] = workout;
    }),
  );
  return { weeks: prep.map((w) => toHomeWeek(w, workouts)), workouts };
}

export const beginnerHomePlan = () => toHomePlan(planZeroA30Minutes.weeks);

function toHomeWeek(week: PlanWeek, workouts: Record<string, AnyWorkoutTemplate>): HomeWeek {
  const zones: Record<string, number> = {};
  for (const s of week.sessions) {
    const workout = workouts[s.workoutId];
    if (!workout || isStrengthWorkout(workout)) continue;
    addSessionZoneMinutes(planSessionWorkout(workout, s), s.estimatedDurationMin, zones);
  }
  let total = 0;
  let mid = 0;
  let hard = 0;
  for (const [zone, minutes] of Object.entries(zones)) {
    const n = Number(/\d/.exec(zone)?.[0]);
    total += minutes;
    if (n === 3) mid += minutes;
    else if (n >= 4) hard += minutes;
  }
  const share = (minutes: number) => (total > 0 ? Math.round((minutes / total) * 100) : 0);
  return {
    phase: week.phase,
    light: week.isRecoveryWeek,
    km: Math.round(computeWeekKm(week) * 10) / 10,
    mid: share(mid),
    hard: share(hard),
    sessions: week.sessions
      .map(({ dayOfWeek, workoutId, estimatedDurationMin, targetDistanceKm, scaledRepetitions }) => ({
        dayOfWeek,
        workoutId,
        estimatedDurationMin,
        ...(targetDistanceKm ? { targetDistanceKm } : {}),
        ...(scaledRepetitions ? { scaledRepetitions } : {}),
      }))
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek),
  };
}
