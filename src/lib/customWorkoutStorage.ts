import type { WorkoutTemplate, WorkoutBlock, WorkoutStepRole, WorkoutStepSegment } from "@/types";
import { LANGUAGES, isOptional, type LanguageRegistry } from "@/i18n/languages";
import { normalizeWorkoutStructureSource } from "@/lib/workoutStructure";
import { triggerDownload } from "@/lib/export/download";
import { AppFailure } from "@/lib/failure";

const STORAGE_KEY = "zoned-custom-workouts";
const MAX_WORKOUTS = 20;
const CUSTOM_ID_PREFIX = "CUSTOM-";

export function getCustomWorkouts(): WorkoutTemplate[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const workouts = stored ? JSON.parse(stored) as WorkoutTemplate[] : [];
    return workouts.map((workout) => normalizeWorkoutStructureSource(workout));
  } catch {
    return [];
  }
}

export function getCustomWorkout(id: string): WorkoutTemplate | undefined {
  return getCustomWorkouts().find((w) => w.id === id);
}

export function saveCustomWorkout(workout: WorkoutTemplate): void {
  const workouts = getCustomWorkouts();
  const normalized = normalizeWorkoutStructureSource(workout);
  const index = workouts.findIndex((w) => w.id === workout.id);
  if (index >= 0) {
    workouts[index] = normalized;
  } else {
    // A named failure, so the page can tell the cap from a full storage:
    // the two used to share one message, and only one of them was true.
    if (workouts.length >= MAX_WORKOUTS) {
      throw new AppFailure("limit", "Maximum custom workouts reached");
    }
    workouts.push(normalized);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts));
}

export function deleteCustomWorkout(id: string): void {
  const workouts = getCustomWorkouts().filter((w) => w.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts));
}

/**
 * A fresh id in the custom namespace. Every workout stored here must carry one:
 * plans, favourites and share links all resolve by id, so reusing a catalogue
 * id would silently reroute them to the copy.
 */
export function createCustomWorkoutId(): string {
  return `${CUSTOM_ID_PREFIX}${Date.now().toString(36)}`;
}

/**
 * Whether an id belongs to this store rather than to the catalogue.
 *
 * The distinction is not cosmetic: a catalogue id resolves for everyone, a
 * custom one only inside its author's browser. Anything building a link, a QR
 * code or a share text has to know which it is holding.
 */
export function isCustomWorkoutId(id: string): boolean {
  return id.startsWith(CUSTOM_ID_PREFIX);
}

export function createEmptyWorkout(): WorkoutTemplate {
  const id = createCustomWorkoutId();
  const emptyBlock: WorkoutBlock = {
    description: "",
    durationMin: 10,
    zone: "Z2",
  };
  return normalizeWorkoutStructureSource({
    id,
    name: "",
    nameEn: "",
    description: "",
    descriptionEn: "",
    category: "endurance",
    sessionType: "endurance",
    targetSystem: "aerobic_base",
    difficulty: "intermediate",
    typicalDuration: { min: 30, max: 60 },
    environment: { requiresHills: false, requiresTrack: false },
    warmupTemplate: [{ description: "", durationMin: 10, zone: "Z1" }],
    mainSetTemplate: [emptyBlock],
    cooldownTemplate: [{ description: "", durationMin: 5, zone: "Z1" }],
    coachingTips: [],
    coachingTipsEn: [],
    commonMistakes: [],
    commonMistakesEn: [],
    variationIds: [],
    selectionCriteria: {
      phases: [],
      weekPositions: [],
      relativeLoad: "moderate",
      tags: ["custom"],
      priorityScore: 0,
    },
  });
}

/** Export workouts as JSON and trigger browser download */
export function exportWorkoutsToJSON(workouts: WorkoutTemplate[]): void {
  const json = JSON.stringify(workouts, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  triggerDownload(
    blob,
    workouts.length === 1
      ? `zoned-workout-${workouts[0].id}.json`
      : `zoned-workouts-${Date.now()}.json`,
  );
}

/** Import workouts from a JSON file, returns count of imported workouts. Throws on invalid data or limit reached. */
export function importWorkoutsFromJSON(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const raw = JSON.parse(e.target?.result as string);
        const incoming: WorkoutTemplate[] = Array.isArray(raw) ? raw : [raw];

        // Basic validation: each item must have id and mainSetTemplate
        for (const w of incoming) {
          if (!w.id || !Array.isArray(w.mainSetTemplate)) {
            reject(new Error("Invalid workout format"));
            return;
          }
        }

        const existing = getCustomWorkouts();
        let imported = 0;

        for (const w of incoming) {
          if (existing.length + imported >= MAX_WORKOUTS) break;
          const normalized = normalizeWorkoutStructureSource(w);
          // Re-ID to avoid collisions
          const existingIndex = existing.findIndex((ex) => ex.id === normalized.id);
          if (existingIndex >= 0) {
            existing[existingIndex] = normalized; // overwrite
            imported++;
          } else {
            existing.push(normalized);
            imported++;
          }
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
        resolve(imported);
      } catch {
        reject(new Error("Invalid JSON file"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}

/** In an optional language no field edits that language: a blank English twin would hide the typed text. */
export function createDefaultSegment(role: WorkoutStepRole, lang: string): WorkoutStepSegment {
  return {
    kind: "segment",
    description: "",
    ...(isOptional(lang) ? {} : { descriptionEn: "" }),
    durationSec: role === "recovery" ? 60 : 300,
    zone: role === "recovery" ? "Z1" : "Z2",
    role,
  };
}

/** Without the optional translations of one field: its text was just rewritten. */
function withoutOptional<T extends object>(item: T, field: string, registry: LanguageRegistry): T {
  const stale = Object.entries(registry).filter(([code]) => isOptional(code)).map(([, { suffix }]) => `${field}${suffix}`);
  return Object.fromEntries(Object.entries(item).filter(([key]) => !stale.includes(key))) as T;
}

/** Typed in an optional language, which has no field here, the instruction must show there too. */
export function describeStep(
  step: WorkoutStepSegment, description: string, lang: string, registry: LanguageRegistry = LANGUAGES,
): WorkoutStepSegment {
  const kept = withoutOptional(step, "description", registry);
  return { ...kept, description, ...(isOptional(lang) ? { descriptionEn: description || undefined } : {}) };
}

/**
 * The builder is single-language (#67), so it mirrors the name into its English
 * twin. A workout adapted from the catalogue arrives with a real translation,
 * though, and mirroring would destroy it on the first keystroke, so mirror only
 * while the two are already the same, i.e. a workout built from scratch. Typed
 * in an optional language, the name shows everywhere, that language included.
 * Optional twins always go: they carry the previous name.
 */
export function renameCustomWorkout(
  workout: WorkoutTemplate, name: string, lang: string, registry: LanguageRegistry = LANGUAGES,
): WorkoutTemplate {
  return { ...withoutOptional(workout, "name", registry), name, nameEn: isOptional(lang) || workout.nameEn === workout.name ? name : workout.nameEn };
}
