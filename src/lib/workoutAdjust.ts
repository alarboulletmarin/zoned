import { LANGUAGES, isOptional, type LanguageRegistry } from "@/i18n/languages";
import type { WorkoutTemplate } from "@/types";
import { createCustomWorkoutId } from "@/lib/customWorkoutStorage";

/**
 * The custom-namespace copy an adjustment saves into. The catalogue template is
 * only read: everything below builds a new object.
 *
 * Both languages are carried over, a copy that lost its English half would
 * regress the bilingual contract the catalogue holds.
 *
 * `scaling` is kept: it describes how this session is meant to progress, which
 * stays true of a copy, and it is what gives the copy's own bounds a source.
 */
export function createAdjustedCopy(source: WorkoutTemplate, id = createCustomWorkoutId(), registry: LanguageRegistry = LANGUAGES): WorkoutTemplate {
  return {
    ...structuredClone(source),
    id,
    name: `${source.name} (ajusté)`,
    nameEn: `${source.nameEn} (adjusted)`,
    ...Object.fromEntries(Object.entries(registry).filter(([code]) => isOptional(code))
      .flatMap(([, { suffix }]) => {
        const name = (source as unknown as Record<string, string | undefined>)[`name${suffix}`];
        return name ? [[`name${suffix}`, `${name} (adjusted)`]] : [];
      })),
    sourceWorkoutId: source.id,
  };
}
