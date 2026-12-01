import { LANGUAGES } from "@/i18n/languages";
/**
 * Le lien entre le profil et les étapes de la page de séance.
 *
 * Un segment aplati (`flattenWorkoutSegments`) ne dit pas de quelle étape il
 * vient. Plutôt que de réécrire le parcours (et ses règles : durée estimée
 * d'une distance, bloc sans durée écarté, dernière récupération retirée), on
 * aplatit une copie de la séance dont chaque libellé est remplacé par le
 * chemin de son étape.
 *
 * Un chemin : `main.0`, puis `.s.1` pour une étape d'une répétition, `.b.0`
 * pour une étape jouée entre deux tours.
 */

import { formatDurationMinutes } from "@/components/visualization/transforms";
import {
  flattenWorkoutSegments,
  getWorkoutPhaseSteps,
  type FlattenedWorkoutSegment,
  type WorkoutStructureSource,
} from "@/lib/workoutStructure";
import type { WorkoutPhaseKey, WorkoutStep, WorkoutStepSegment } from "@/types";

export const PHASES: WorkoutPhaseKey[] = ["warmup", "main", "cooldown"];

export interface LinkedSegment extends FlattenedWorkoutSegment {
  path: string;
}

function tag(steps: WorkoutStep[], paths: string, sink: Map<string, WorkoutStepSegment>): WorkoutStep[] {
  return steps.map((step, index) => {
    const path = `${paths}.${index}`;
    if (step.kind === "segment") {
      sink.set(path, step);
      return { ...step, description: path };
    }
    return {
      ...step,
      steps: tag(step.steps, `${path}.s`, sink),
      ...(step.between ? { between: tag(step.between, `${path}.b`, sink) } : {}),
    };
  });
}

/** Les segments aplatis, dans l'ordre du profil, chacun avec le chemin de son étape. */
export function linkSegments(workout: WorkoutStructureSource): LinkedSegment[] {
  const originals = new Map<string, WorkoutStepSegment>();
  const [warmup, main, cooldown] = PHASES.map((phase) =>
    tag(getWorkoutPhaseSteps(workout, phase), phase, originals),
  );
  return flattenWorkoutSegments({
    ...workout,
    warmupStructure: warmup,
    mainSetStructure: main,
    cooldownStructure: cooldown,
  }).map((segment) => {
    const step = originals.get(segment.description)!;
    return {
      ...segment,
      path: segment.description,
      description: step.description,
      descriptionEn: step.descriptionEn,
      ...Object.fromEntries(Object.values(LANGUAGES).flatMap(({ suffix }) => {
        const key = `description${suffix}`;
        const value = (step as unknown as Record<string, unknown>)[key];
        return value != null ? [[key, value]] : [];
      })),
    };
  });
}

/** `path` est l'étape `id`, ou l'une de celles qu'elle contient. */
export function isUnder(path: string, id: string): boolean {
  return path === id || path.startsWith(`${id}.`);
}

/** L'étape (segment ou répétition) au bout d'un chemin. */
export function stepAt(workout: WorkoutStructureSource, path: string): WorkoutStep | null {
  const [phase, first, ...rest] = path.split(".");
  let step: WorkoutStep | undefined = getWorkoutPhaseSteps(workout, phase as WorkoutPhaseKey)[Number(first)];
  for (let i = 0; i + 1 < rest.length; i += 2) {
    if (step?.kind !== "repeat") return null;
    step = (rest[i] === "b" ? step.between : step.steps)?.[Number(rest[i + 1])];
  }
  return step ?? null;
}

/** La taille d'une étape : sa durée, sinon sa distance. */
export function stepSize(step: WorkoutStepSegment): string | null {
  if (step.durationSec != null && step.durationSec > 0) return formatDurationMinutes(step.durationSec / 60);
  if (step.distanceKm != null) return `${step.distanceKm}\u00a0km`;
  if (step.distanceM != null) return `${step.distanceM}\u00a0m`;
  return null;
}
