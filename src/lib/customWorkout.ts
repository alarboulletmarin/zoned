import { LANGUAGES, LANGUAGE_CODES, type SupportedLanguage } from "@/i18n/languages";
import type { WorkoutTemplate } from "@/types";

const CUSTOM_ID_PREFIX = "CUSTOM-";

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

const FIELDS = ["name", "description"] as const;
export type WorkoutDetails = Record<typeof FIELDS[number], Partial<Record<SupportedLanguage, string>>>;

/** Read only authored fields. A fallback shown in the UI is never a translation to save. */
export function readWorkoutDetails(workout?: WorkoutTemplate): WorkoutDetails {
  const details: WorkoutDetails = { name: {}, description: {} };
  if (!workout) return details;
  const record = workout as unknown as Record<string, unknown>;
  for (const field of FIELDS) {
    for (const code of LANGUAGE_CODES) {
      const text = record[`${field}${LANGUAGES[code].suffix}`];
      if (typeof text === "string" && text.trim()) details[field][code] = text;
    }
  }
  return details;
}

/** Keep the required template fields as strings and omit cleared optional translations. */
export function withWorkoutDetails(workout: WorkoutTemplate, details: WorkoutDetails): WorkoutTemplate {
  const next = { ...workout };
  const record = next as unknown as Record<string, unknown>;
  for (const field of FIELDS) {
    for (const code of LANGUAGE_CODES) {
      const { suffix, required } = LANGUAGES[code];
      const key = `${field}${suffix}`;
      const text = details[field][code]?.trim();
      if (text || required) record[key] = text ?? "";
      else delete record[key];
    }
  }
  return next;
}
