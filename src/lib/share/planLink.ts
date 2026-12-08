import { sharedWeekUrl } from "@/lib/weekShare";
import type { TrainingPlan } from "@/types/plan";
import { isShareablePlan, sharedPlanUrl } from "./planShare";

/** Why a plan has no link of its own. */
export type NoLinkReason = "free" | "prebuilt" | "noRaceDate";

/**
 * The link of a plan or of a standalone week, or why there is none.
 * A week link carries its sessions; a plan link only its settings.
 */
export function planLink(
  plan: TrainingPlan,
  name: string,
): { url: string } | { reason: NoLinkReason } {
  if (plan.config.isSingleWeek) return { url: sharedWeekUrl(plan, name) };
  if (isShareablePlan(plan.config)) return { url: sharedPlanUrl(plan.config) };
  const mode = plan.config.planMode;
  return { reason: mode === "free" || mode === "prebuilt" ? mode : "noRaceDate" };
}
