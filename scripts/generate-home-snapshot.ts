/**
 * USAGE: bun run generate:home
 *
 * Writes src/data/home-snapshot.json: what the home page shows before the
 * generator and the catalogue are loaded, hence what its prerendered HTML says.
 * The plan comes from the real generator, the counts from the real catalogue.
 * scripts/generate-home-snapshot.test.ts fails when the file is out of date.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { getAllStrengthSessionsSync, loadAllStrengthSessions } from "@/data/strength";
import { planZeroA30Minutes } from "@/data/prebuilt-plans/plans/zero-a-30-minutes";
import { getWorkoutById, loadAllWorkouts, loadDisciplineWorkouts } from "@/data/workouts";
import type { HomeSnapshot, WalkRunStep } from "@/data/home-snapshot";
import { INITIAL_ANSWERS, raceDateOf } from "@/lib/homePlan";
import { toHomePlan } from "@/lib/homePlanBuild";
import { familyIndex } from "@/lib/libraryFilters";
import { buildAssistedConfig, emptyPlanForm } from "@/lib/planCreate";
import { generatePlan } from "@/lib/planGenerator";
import { planSessionWorkout } from "@/lib/planSessionWorkout";
import { flattenWorkoutSegments } from "@/lib/workoutStructure";
import type { AnyWorkoutTemplate, WorkoutTemplate } from "@/types";
import type { RaceDistance } from "@/types/plan";

const FILE = join(import.meta.dirname, "../src/data/home-snapshot.json");
/** The first session of the day, a threshold pyramid: a profile that reads at a glance. */
const FIRST_DRAW = "THR-005";
/** The weeks of the beginner plan where the outing really changes. */
const WALK_RUN_WEEKS = [1, 3, 5, 7, 8, 10];

/** What a card never shows. The languages other than French and English come from the overlays. */
const UNSEEN = /^(description|coachingTips|commonMistakes)(En)?$|^(variationIds|selectionCriteria|scientific\w*|references|sources)$/;

export function slim<T extends AnyWorkoutTemplate>(workout: T): T {
  return Object.fromEntries(Object.entries(workout).filter(([key]) => !UNSEEN.test(key))) as T;
}

/** The plan does not depend on the day it is asked for: the test asks on several. */
export async function buildHomeSnapshot(today = "2026-01-05"): Promise<HomeSnapshot> {
  const [running, cycling, swimming] = await Promise.all([
    loadAllWorkouts(),
    loadDisciplineWorkouts("cycling"),
    loadDisciplineWorkouts("swimming"),
    loadAllStrengthSessions(),
  ]);
  const all = [...running, ...cycling, ...swimming, ...(getAllStrengthSessionsSync() ?? [])];

  const generated = await generatePlan(
    buildAssistedConfig(
      {
        ...emptyPlanForm(),
        raceDistance: INITIAL_ANSWERS.goal as RaceDistance,
        raceDate: raceDateOf(INITIAL_ANSWERS, today),
        daysPerWeek: INITIAL_ANSWERS.days,
      },
      today,
    ),
  );
  const plan = await toHomePlan(generated.weeks);
  const draw = await getWorkoutById(FIRST_DRAW);

  return {
    sessions: all.length,
    running: running.length,
    families: familyIndex(all, { practice: null, activityType: "all" }).map(({ category, count }) => ({
      category,
      count,
    })),
    plan: {
      ...plan,
      workouts: Object.fromEntries(
        Object.entries(plan.workouts)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([id, w]) => [id, slim(w)]),
      ),
    },
    draw: slim(draw as WorkoutTemplate),
    walkRun: await Promise.all(WALK_RUN_WEEKS.map(walkRunStep)),
  };
}

async function walkRunStep(week: number): Promise<WalkRunStep> {
  const outings = await Promise.all(
    planZeroA30Minutes.weeks[week - 1].sessions.map(async (session) => {
      const workout = (await getWorkoutById(session.workoutId)) as WorkoutTemplate;
      const blocks: [number, 0 | 1][] = [];
      // In these sessions a walk is the segment without a zone.
      for (const s of flattenWorkoutSegments(planSessionWorkout(workout, session))) {
        blocks.push([s.durationSec / 60, s.zone ? 1 : 0]);
      }
      return blocks;
    }),
  );
  const runs = outings[0].filter(([, run]) => run).map(([minutes]) => minutes);
  if (runs.length > 1) {
    if (new Set(runs).size > 1) throw new Error(`Week ${week}: the runs are not equal, no short label says it`);
    return { week, blocks: outings[0], run: { times: runs.length, minutes: runs[0] } };
  }
  const longest = outings.map((blocks) => Math.max(...blocks.map(([minutes, run]) => (run ? minutes : 0))));
  return { week, blocks: outings[0], run: { from: Math.min(...longest), to: Math.max(...longest) } };
}

if (import.meta.main) {
  writeFileSync(FILE, `${JSON.stringify(await buildHomeSnapshot())}\n`);
  console.log(`Wrote ${FILE}`);
}
