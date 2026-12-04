import { useState, useEffect } from "react";
import type { Collection } from "@/data/collections/types";
import type { AnyWorkoutTemplate } from "@/types";
import { getAllCollections, getCollectionBySlug } from "@/data/collections";
import { getWorkoutByIdAsync, getWorkoutByIdSync } from "@/data/workouts";

// ============================================================
// Hook Interfaces
// ============================================================

interface UseCollectionResult {
  collection: Collection | null;
  workouts: AnyWorkoutTemplate[];
  isLoading: boolean;
  error: Error | null;
}

// ============================================================
// Hooks
// ============================================================

/**
 * Hook to get all collections (lightweight, synchronous)
 * Collections data is ~3KB and already imported, no async needed
 */
export function useCollections(): Collection[] {
  return getAllCollections();
}

/**
 * Hook to get a single collection by slug with its resolved workouts
 * Reads preloaded sessions immediately and falls back to asynchronous loading.
 * Preserves the order of workoutIds (important for progression collections).
 */
export function useCollection(slug: string | undefined): UseCollectionResult {
  const collection = slug ? getCollectionBySlug(slug) ?? null : null;
  const cached = collection?.workoutIds.map(getWorkoutByIdSync) ?? [];
  const complete = cached.every((workout) => workout !== undefined);
  const [resolved, setResolved] = useState<{
    slug: string;
    workouts: AnyWorkoutTemplate[];
    error: Error | null;
  } | null>(null);
  const current = resolved?.slug === slug ? resolved : null;

  useEffect(() => {
    if (!collection || complete) return;

    let cancelled = false;
    Promise.all(collection.workoutIds.map(getWorkoutByIdAsync))
      .then((workouts) => {
        if (!cancelled) {
          setResolved({
            slug: collection.slug,
            workouts: workouts.filter((workout): workout is AnyWorkoutTemplate => workout !== undefined),
            error: null,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setResolved({
            slug: collection.slug,
            workouts: [],
            error: err instanceof Error ? err : new Error(String(err)),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [collection, complete]);

  return {
    collection,
    workouts: complete ? cached as AnyWorkoutTemplate[] : current?.workouts ?? [],
    isLoading: !complete && !current,
    error: complete ? null : current?.error ?? null,
  };
}
