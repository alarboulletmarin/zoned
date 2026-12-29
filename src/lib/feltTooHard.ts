import type { PlanSession } from "@/types/plan";

const EASY: ReadonlySet<PlanSession["sessionType"]> = new Set(["recovery", "endurance", "long_run"]);

/** Une séance qui devait rester facile, notée 9 ou 10 sur 10. */
export function feltTooHard(session: Pick<PlanSession, "sessionType">, rpe: number | undefined): boolean {
  return rpe !== undefined && rpe >= 9 && EASY.has(session.sessionType);
}
