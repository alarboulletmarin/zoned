import { LANGUAGE_CODES } from "@/i18n/languages";
import { isCustomWorkoutId } from "@/lib/customWorkout";
import { getLanguage, pickField, pickLang, pickLocaleValue } from "@/lib/i18n-utils";
/**
 * FIT Export - Garmin format
 *
 * Creates Garmin FIT workout files from workout templates
 */

import type { WorkoutTemplate } from "@/types";
import { transformSessionBlocks } from "@/components/visualization/transforms";
import type { TimelineSegment, BlockType } from "@/components/visualization/types";
import { triggerDownload } from "./download";
import { encodeFitWorkout } from "./fitEncoder";

/**
 * FIT intensity values (FIT profile)
 * 0 = active, 1 = rest, 2 = warmup, 3 = cooldown, 4 = recovery
 */
const FIT_INTENSITY = {
  ACTIVE: 0,
  REST: 1,
  WARMUP: 2,
  COOLDOWN: 3,
} as const;

/**
 * Zone cardiaque la plus haute que le format connait. Le profil FIT compte
 * cinq zones, l'app en compte six : une Z6 sprint sort donc en Z5.
 */
const FIT_MAX_HR_ZONE = 5;

/**
 * Map block type to FIT workout step intensity
 */
function getIntensity(type: BlockType, isRecovery: boolean): number {
  if (isRecovery) return FIT_INTENSITY.REST;
  switch (type) {
    case "warmup":
      return FIT_INTENSITY.WARMUP;
    case "cooldown":
      return FIT_INTENSITY.COOLDOWN;
    case "main":
    default:
      return FIT_INTENSITY.ACTIVE;
  }
}

/**
 * Export workout to Garmin FIT format
 *
 * @param workout - The workout template to export
 * @returns Promise that resolves when download is triggered
 */
export async function exportToFIT(workout: WorkoutTemplate): Promise<void> {
  try {
    const { segments } = transformSessionBlocks(workout);
    const name = isCustomWorkoutId(workout.id) ? pickLang(workout, "name") : pickLocaleValue({
      ...Object.fromEntries(LANGUAGE_CODES.map((code) => [code, pickField(workout, "name", code) as string])),
      fr: workout.nameEn || workout.name,
      en: workout.nameEn || workout.name,
    }, getLanguage());
    const fitData = encodeFitWorkout(name, segments.map((segment: TimelineSegment) => ({
      name: pickLang(segment, "description"),
      durationMs: Math.round(segment.durationMin * 60 * 1000),
      distanceM: segment.distanceM,
      open: segment.lapButton,
      zone: Math.min(segment.zoneNumber || 2, FIT_MAX_HR_ZONE),
      intensity: getIntensity(segment.type, segment.isRecovery),
    })));

    triggerDownload(
      new Blob([fitData], { type: "application/octet-stream" }),
      `${workout.id}.fit`,
    );
  } catch (error) {
    console.error("Export failed:", error);
    throw error;
  }
}
