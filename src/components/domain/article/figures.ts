import type { ComponentType } from "react";
import { PolarizedWeek } from "./PolarizedWeek";

/**
 * The chart of each article rewritten as a short sheet (#298). An article
 * listed here gets the sheet layout: one centred column, its chart first, no
 * table of contents, no reading time, no progress bar.
 */
export const ARTICLE_FIGURES: Record<string, ComponentType> = {
  "polarized-training": PolarizedWeek,
};
