/**
 * Zone colours, the one place a zone becomes a colour.
 *
 * The redesign replaced the six-hue system (grey/green/yellow/orange/red/violet)
 * with a single ink ramp: Z1 is 14% ink on paper, Z6 is solid ink. Darker means
 * harder, the scale is learned once, and it survives greyscale, which is what
 * frees the vermillon accent for the primary action. Intensity is always coded
 * twice, by ink density and by block height; this file owns the first channel
 * only. Thresholds, zone numbers and every calculation are unchanged.
 *
 * `src/styles/design/zones.css` owns the values for anything the browser paints
 * (`var(--zone-N)`), because only CSS can composite an rgba ink over whatever
 * paper it lands on and follow the theme. But exports have no DOM: pdfmake and
 * the share-image renderers need literal hex, and each of them used to carry
 * its own copy. Those copies drifted, the PDF ramp was off by one zone,
 * colouring recovery green and endurance blue.
 *
 * The tables below are that ramp already composited over the card surface.
 * `bun run scripts/qa-zone-colors.ts` recomputes the compositing from the CSS
 * and fails if a single byte differs, so the duplication cannot rot silently.
 *
 * The three disciplines share one ramp. An effort in Z4 is an effort in Z4
 * whether you run, ride or swim, and the discipline is already named in words
 * next to every chart that shows one.
 */

import type { Discipline, ZoneNumber } from "@/types";

export type ThemeMode = "light" | "dark";

type ZoneHexMap = Record<ZoneNumber, string>;

/** The ink ramp, light theme, `--zone-1..6` composited over `--paper-raised`. */
export const ZONE_HEX_LIGHT: ZoneHexMap = {
  1: "#dfdede",
  2: "#b9b9b9",
  3: "#949493",
  4: "#6f6f6d",
  5: "#454543",
  6: "#171614",
};

/** The ink ramp, dark theme, the same alphas, cream over the dark card. */
export const ZONE_HEX_DARK: ZoneHexMap = {
  1: "#3e3c39",
  2: "#5e5c5a",
  3: "#7f7d7a",
  4: "#9f9d9a",
  5: "#c4c2bf",
  6: "#edebe7",
};

const BY_THEME: Record<ThemeMode, ZoneHexMap> = {
  light: ZONE_HEX_LIGHT,
  dark: ZONE_HEX_DARK,
};

/** Whole ramp, for renderers that need to build their own lookup. */
export function getZoneHexMap(
  { theme = "light", discipline = "running" }: { theme?: ThemeMode; discipline?: Discipline } = {},
): ZoneHexMap {
  void discipline;
  return BY_THEME[theme];
}

/**
 * Used wherever a step carries no zone (drills, rest, cross-training).
 * A recovery block is not a zone, so it never takes a ramp value: on screen it
 * is a 45 degree hatch, and where only a flat fill is possible, PDF, PNG, it
 * falls back to the sunken paper it would be cut out of.
 */
export const UNZONED_HEX = "#efeeea";
