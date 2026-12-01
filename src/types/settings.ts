import type { Practice } from "@/types/practice";

/**
 * User Settings Types
 */

export type UnitSystem = "metric" | "imperial";

/**
 * Les surfaces que l'on peut masquer.
 *
 * Une liste d'opt-OUT, pas une carte de booléens : la valeur par défaut est
 * alors le tableau vide, ce qui fait traverser le `{ ...DEFAULT_SETTINGS,
 * ...parsed }` du provider sans une ligne de migration. Un objet
 * `zoned-settings` écrit avant ce champ gagne le défaut à la lecture.
 *
 * Masquer n'est pas désactiver : la route reste vivante et indexée, seule la
 * navigation cesse d'y mener. Voir `ModuleGate`.
 */
export type ModuleId =
  | "raceSimulator"
  | "learn"
  | "collections"
  | "strength";

export const MODULE_IDS: readonly ModuleId[] = [
  "raceSimulator",
  "learn",
  "collections",
  "strength",
] as const;

/**
 * The opening animation on app launch, three-state like the theme.
 *
 * `system` follows prefers-reduced-motion: the shell is held either way, but
 * the runner freezes on its contact pose when the OS asks for less motion.
 * `always` plays it regardless, the ONLY legitimate way to override an
 * accessibility preference is the same person asking for it, here, on purpose.
 * `never` skips the hold entirely and hands over as soon as the app mounts.
 */
export type OpeningAnimation = "system" | "always" | "never";

/** La structure d'une séance : la liste imbriquée, ou des phrases. */
export type StructureView = "visual" | "text";

/** Ce que le cockpit montre. Tout à `true` par défaut. */
export interface CockpitSettings {
  /** La ligne reprendre : le plan ou la semaine en cours. */
  resume: boolean;
  /** Les deux gestes courts : tirer une séance, composer ma semaine. */
  shortcuts: boolean;
  /** La figure de clôture. */
  art: boolean;
  /**
   * La mesure des anneaux de la semaine, telle que la personne l'a choisie.
   * Absente tant qu'elle n'a rien choisi : le défaut suit alors la pratique
   * du plan (D+ en trail et en ultra, temps sinon), voir `lib/weekRings.ts`.
   */
  ringsMetric?: RingMetric;
}

/** La mesure des anneaux de la semaine : temps, kilomètres, dénivelé positif. */
export type RingMetric = "time" | "km" | "dplus";
export const RING_METRICS: readonly RingMetric[] = ["time", "km", "dplus"] as const;

export interface UserSettings {
  unitSystem: UnitSystem;
  /**
   * Whether the launch screen plays its run cycle. Read before any bundle by
   * the inline script in index.html, which mirrors it onto
   * `document.documentElement.dataset.opening`.
   */
  openingAnimation: OpeningAnimation;
  /**
   * Les pratiques que l'app met en avant. **Vide = toutes**, et c'est le
   * défaut : rien n'est demandé au premier lancement, la pratique est apprise
   * au premier choix.
   */
  enabledPractices: Practice[];
  /** Les surfaces masquées. Vide = tout est visible. */
  disabledModules: ModuleId[];
  cockpit: CockpitSettings;
  /** La vue choisie sur la page de séance. */
  structureView: StructureView;
}

export const DEFAULT_COCKPIT: CockpitSettings = {
  resume: true,
  shortcuts: true,
  art: true,
};

export const DEFAULT_SETTINGS: UserSettings = {
  unitSystem: "metric",
  openingAnimation: "system",
  enabledPractices: [],
  disabledModules: [],
  cockpit: DEFAULT_COCKPIT,
  structureView: "visual",
};
