import { useState, useEffect } from "react";
import type { AnyWorkoutTemplate, WorkoutTemplate } from "@/types";
import {
  loadAllWorkouts,
  getWorkoutByIdAsync,
  getAllWorkoutsSync,
  getWorkoutByIdSync,
  isAllWorkoutsLoaded,
} from "@/data/workouts";
import { getCustomWorkouts } from "@/lib/customWorkoutStorage";

interface UseWorkoutsResult {
  workouts: WorkoutTemplate[];
  isLoading: boolean;
  error: Error | null;
}

interface UseWorkoutResult {
  /** Union: an `STR-` id resolves to a strength session. Narrow before use. */
  workout: AnyWorkoutTemplate | null;
  isLoading: boolean;
  error: Error | null;
}

/**
 * Hook to load all workouts lazily
 * Returns workouts from cache immediately if available, otherwise loads asynchronously
 */
function mergeWithCustom(workouts: WorkoutTemplate[]): WorkoutTemplate[] {
  const custom = getCustomWorkouts();
  if (custom.length === 0) return workouts;
  return [...workouts, ...custom];
}

export function useWorkouts(
  options: { enabled?: boolean } = {}
): UseWorkoutsResult {
  const { enabled = true } = options;
  // `enabled: false` (accueil, avant idle) ne doit pas lire le cache :
  // le tirage au sort changerait entre le HTML et l'hydratation.
  const [workouts, setWorkouts] = useState<WorkoutTemplate[]>(() =>
    enabled ? mergeWithCustom(getAllWorkoutsSync()) : []
  );
  const [isLoading, setIsLoading] = useState(enabled && !isAllWorkoutsLoaded());
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // `enabled: false` postpones the fetch (e.g. HomePage waits for idle so
    // the 12 category chunks don't compete with LCP-critical resources).
    if (!enabled) return;
    if (isAllWorkoutsLoaded()) {
      setWorkouts(mergeWithCustom(getAllWorkoutsSync()));
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    loadAllWorkouts()
      .then((data) => {
        if (!cancelled) {
          setWorkouts(mergeWithCustom(data));
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { workouts, isLoading, error };
}

/**
 * Hook to load a single workout by ID
 */
export function useWorkout(id: string | undefined): UseWorkoutResult {
  const cached = id ? getWorkoutByIdSync(id) ?? null : null;
  const [resolved, setResolved] = useState<{
    id: string;
    workout: AnyWorkoutTemplate | null;
    error: Error | null;
  } | null>(null);
  const current = resolved?.id === id ? resolved : null;

  useEffect(() => {
    if (!id || cached) return;

    let cancelled = false;

    getWorkoutByIdAsync(id)
      .then((data) => {
        if (!cancelled) {
          setResolved({ id, workout: data ?? null, error: null });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setResolved({ id, workout: null, error: err instanceof Error ? err : new Error(String(err)) });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, cached]);

  return {
    workout: cached ?? current?.workout ?? null,
    isLoading: Boolean(id) && !cached && !current,
    error: cached ? null : current?.error ?? null,
  };
}
