import { registerCollection } from "@/i18n/overlay";
import type { PrebuiltPlan } from "./types";
import { planZeroA30Minutes } from "./plans/zero-a-30-minutes";
import { plan5kDebutant } from "./plans/5k-debutant";
import { plan5kIntermediaire } from "./plans/5k-intermediaire";
import { plan10kDebutant } from "./plans/10k-debutant";
import { plan10kIntermediaire } from "./plans/10k-intermediaire";
import { planSemiDebutant } from "./plans/semi-debutant";
import { planSemiMarathon } from "./plans/semi-marathon";
import { planMarathon } from "./plans/marathon";
import { planTrailCourtIntermediaire } from "./plans/trail-court-intermediaire";
import { planBaseBuilding } from "./plans/base-building";
import { planRetourBlessure } from "./plans/retour-blessure";
import { planRepriseLonguePause } from "./plans/reprise-longue-pause";

const allPlans: PrebuiltPlan[] = [
  planZeroA30Minutes,
  plan5kDebutant,
  plan5kIntermediaire,
  plan10kDebutant,
  plan10kIntermediaire,
  planSemiDebutant,
  planSemiMarathon,
  planMarathon,
  planTrailCourtIntermediaire,
  planBaseBuilding,
  planRetourBlessure,
  planRepriseLonguePause,
];

const bySlug = new Map(allPlans.map((p) => [p.slug, p]));

export function getAllPrebuiltPlans(): PrebuiltPlan[] {
  return allPlans;
}

export function getPrebuiltBySlug(slug: string): PrebuiltPlan | undefined {
  return bySlug.get(slug);
}

export type { PrebuiltPlan } from "./types";

// Overlay keys are plan slugs.
registerCollection("prebuilt-plans", allPlans, "slug");
