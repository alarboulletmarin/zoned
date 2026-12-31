/**
 * What the home page and the workout cards read from the catalogue: the zones
 * a session touches, its training stress, and the sessions the home page may draw.
 */

import type {
  WorkoutTemplate,
  WorkoutBlock,
  WorkoutStep,
  ZoneNumber,
} from "@/types";
import { getZoneNumber } from "@/types";

/** Recursively gather (zone, minutes) pairs from a structured step tree.
 *  Falls back to "1 minute" when a segment has no duration so a zone is
 *  still counted (better than dropping it entirely). */
function collectFromSteps(
  steps: WorkoutStep[],
  out: Array<{ zone: ZoneNumber; minutes: number }>,
): void {
  for (const step of steps) {
    if (step.kind === "segment") {
      if (!step.zone) continue;
      const matches = step.zone.match(/[1-6]/g) ?? [];
      if (matches.length === 0) continue;
      const durationMin = step.durationSec ? step.durationSec / 60 : 1;
      const per = durationMin / matches.length;
      for (const m of matches) {
        out.push({ zone: getZoneNumber(`Z${m}`), minutes: per });
      }
      continue;
    }
    // Repeat step, multiply by count and recurse on inner steps + between
    const inner: Array<{ zone: ZoneNumber; minutes: number }> = [];
    collectFromSteps(step.steps, inner);
    if (step.between) collectFromSteps(step.between, inner);
    for (const item of inner) {
      out.push({ zone: item.zone, minutes: item.minutes * step.count });
    }
  }
}

function collectFromBlocks(
  blocks: WorkoutBlock[],
  out: Array<{ zone: ZoneNumber; minutes: number }>,
): void {
  for (const block of blocks) {
    if (!block.zone) continue;
    const reps = block.repetitions ?? 1;
    const sets = block.sets ?? 1;
    const minutes = (block.durationMin ?? 1) * reps * sets;
    out.push({ zone: getZoneNumber(block.zone), minutes });
  }
}

/** Fit for the home page, where a first visitor lands: no advanced or elite
 *  session, and no single step of a plan, which means little out of it. */
export function isWelcomingPick(w: WorkoutTemplate): boolean {
  return (
    (w.difficulty === "beginner" || w.difficulty === "intermediate") &&
    !w.selectionCriteria?.tags?.includes("program-step")
  );
}

/** Estimate TSS for a workout, rough but consistent across the library.
 *  Uses Coggan-style IF² × duration_h × 100, with a zone→IF mapping. */
const ZONE_IF: Record<ZoneNumber, number> = {
  1: 0.55,
  2: 0.72,
  3: 0.85,
  4: 0.95,
  5: 1.05,
  6: 1.15,
};

export function estimateTSS(workout: WorkoutTemplate): number {
  const buffer: Array<{ zone: ZoneNumber; minutes: number }> = [];
  if (workout.warmupTemplate?.length) collectFromBlocks(workout.warmupTemplate, buffer);
  if (workout.mainSetStructure?.length) {
    collectFromSteps(workout.mainSetStructure, buffer);
  } else {
    collectFromBlocks(workout.mainSetTemplate, buffer);
  }
  if (workout.cooldownTemplate?.length) collectFromBlocks(workout.cooldownTemplate, buffer);

  let weightedHours = 0;
  for (const seg of buffer) {
    const ifVal = ZONE_IF[seg.zone];
    weightedHours += (seg.minutes / 60) * ifVal * ifVal;
  }
  return Math.round(weightedHours * 100);
}

/** Distinct zones touched by a workout's main set, sorted ascending. */
export function getWorkoutZones(workout: WorkoutTemplate): ZoneNumber[] {
  const set = new Set<ZoneNumber>();
  const buffer: Array<{ zone: ZoneNumber; minutes: number }> = [];
  if (workout.mainSetStructure?.length) {
    collectFromSteps(workout.mainSetStructure, buffer);
  } else {
    collectFromBlocks(workout.mainSetTemplate, buffer);
  }
  for (const seg of buffer) set.add(seg.zone);
  return [...set].sort((a, b) => a - b);
}
