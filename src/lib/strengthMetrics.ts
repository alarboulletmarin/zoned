import type { StrengthBlock, StrengthWorkoutTemplate, StrengthExercise, MuscleGroup } from "@/types/strength";

/**
 * Estimate exercise duration in minutes.
 * - Numeric reps: sets x reps x 3s (tempo) + rest between sets
 * - String reps like "30s": sets x parsed seconds + rest
 */
export function estimateExerciseDuration(block: StrengthBlock): number {
  const restSeconds = parseRestToSeconds(block.restBetweenSets);

  let repDurationSeconds: number;
  if (typeof block.reps === "number") {
    repDurationSeconds = block.reps * 3; // ~3s per rep
  } else {
    // Parse strings like "30s", "45s", "1min"
    repDurationSeconds = parseTimeString(block.reps);
  }

  const totalWorkSeconds = block.sets * repDurationSeconds;
  const totalRestSeconds = (block.sets - 1) * restSeconds;
  return (totalWorkSeconds + totalRestSeconds) / 60;
}

function parseRestToSeconds(rest: string): number {
  const minMatch = rest.match(/(\d+)\s*min/);
  if (minMatch) return parseInt(minMatch[1]) * 60;
  const secMatch = rest.match(/(\d+)\s*s/);
  if (secMatch) return parseInt(secMatch[1]);
  return 60; // default 60s
}

function parseTimeString(time: string): number {
  const minMatch = time.match(/(\d+)\s*min/);
  if (minMatch) return parseInt(minMatch[1]) * 60;
  const secMatch = time.match(/(\d+)\s*s/);
  if (secMatch) return parseInt(secMatch[1]);
  return 30; // default 30s
}

/**
 * The session's duration, as its author wrote it: the middle of
 * `typicalDuration`. It is what cards, search, filters and the header show.
 * The block estimate below leaves out moving between exercises and setting
 * up, so it fell under the written minimum for every strength session
 * (8 min for a 25-35 min one).
 */
export function strengthDurationMinutes(workout: StrengthWorkoutTemplate): number {
  return Math.round((workout.typicalDuration.min + workout.typicalDuration.max) / 2);
}

/** Time under exercise and rest between sets, transitions left out. */
export function strengthWorkMinutes(workout: StrengthWorkoutTemplate): number {
  return Math.round([...workout.warmupBlocks, ...workout.mainBlocks, ...workout.cooldownBlocks]
    .reduce((sum, block) => sum + estimateExerciseDuration(block), 0));
}

/** Each displayed set contributes equally to its muscle's bar. */
export function muscleSetBreakdown(workout: StrengthWorkoutTemplate, exercises: Map<string, StrengthExercise>) {
  const counts = new Map<MuscleGroup, { sets: number; isPrimary: boolean }>();
  for (const block of [...workout.warmupBlocks, ...workout.mainBlocks, ...workout.cooldownBlocks]) {
    const exercise = exercises.get(block.exerciseId);
    if (!exercise) continue;
    for (const muscle of new Set([...exercise.primaryMuscles, ...exercise.secondaryMuscles])) {
      const current = counts.get(muscle) ?? { sets: 0, isPrimary: false };
      current.sets += block.sets;
      current.isPrimary ||= exercise.primaryMuscles.includes(muscle);
      counts.set(muscle, current);
    }
  }
  const maxSets = Math.max(0, ...[...counts.values()].map((c) => c.sets));
  return [...counts].map(([muscle, count]) => ({
    muscle, ...count, percent: maxSets > 0 ? count.sets / maxSets * 100 : 0,
  })).sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || b.percent - a.percent);
}
