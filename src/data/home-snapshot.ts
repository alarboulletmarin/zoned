import { registerCollection } from "@/i18n/overlay";
import type { HomePlan } from "@/lib/homePlan";
import type { WorkoutCategory, WorkoutTemplate } from "@/types";
import data from "./home-snapshot.json";

/** Une sortie du plan De zéro à 30 minutes : ses blocs, et la phrase qui les dit. */
export interface WalkRunStep {
  week: number;
  /** [minutes, 1 pour la course et 0 pour la marche] */
  blocks: [minutes: number, run: 0 | 1][];
  /** N fois M minutes de course, ou une plage sans marcher. */
  run: { times: number; minutes: number } | { from: number; to: number };
}

export interface HomeSnapshot {
  /** Tout le catalogue, puis la course seule. */
  sessions: number;
  running: number;
  families: { category: WorkoutCategory; count: number }[];
  /** Le 10 km dans 12 semaines, trois fois par semaine. */
  plan: HomePlan;
  /** La première séance du jour. */
  draw: WorkoutTemplate;
  walkRun: WalkRunStep[];
}

/**
 * Ce que l'accueil montre avant que le générateur et le catalogue soient là,
 * donc aussi son HTML prérendu. Écrit par `bun run generate:home`, tenu juste
 * par `scripts/generate-home-snapshot.test.ts`.
 */
export const HOME_SNAPSHOT = data as unknown as HomeSnapshot;

// Les noms dans les autres langues viennent des mêmes surcouches que le catalogue.
const workouts = [...Object.values(HOME_SNAPSHOT.plan.workouts), HOME_SNAPSHOT.draw] as WorkoutTemplate[];
for (const category of new Set(workouts.map((w) => w.category))) {
  registerCollection(
    `workouts-${category === "vma_intervals" ? "vma" : category}`,
    workouts.filter((w) => w.category === category),
  );
}
