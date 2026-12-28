import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "@/components/icons";
import { computePlanStats } from "@/lib/planStats";
import { hasRaceRecovery } from "@/lib/planGenerator/raceRecovery";
import type { TrainingPlan } from "@/types/plan";
import { usePlanFormats } from "./planFormat";
import { preparationWeeks, raceDateOf } from "@/lib/planUtils";

interface PlanSummaryRowProps {
  plan: TrainingPlan;
  /** Fin du plan, quand il n'a pas de course. */
  end: string;
  onOpen: () => void;
}

/**
 * Le plan en une phrase sous son titre (14 semaines, 526 km, course le
 * dim. 14 mars), et la porte de ses chiffres. Sur un téléphone, c'était
 * la seule entrée visible de la feuille Le plan, onglet Chiffres (#307).
 */
export function PlanSummaryRow({ plan, end, onOpen }: PlanSummaryRowProps) {
  const { t } = useTranslation("plan");
  const f = usePlanFormats();
  const km = useMemo(() => Math.round(computePlanStats(plan).totalEstimatedKm), [plan]);
  const raceDate = raceDateOf(plan);
  const count = preparationWeeks(plan);
  const date = f.dayDate(raceDate ?? end);
  // Un plan sans kilomètres (renfo, vélo seul) ne dit pas 0 km.
  const base =
    km > 0
      ? t(raceDate ? "page.summary.race" : "page.summary.end", { count, km, date })
      : t(raceDate ? "page.sheet.subtitleRace" : "page.sheet.subtitle", { count, date });
  const text = hasRaceRecovery(plan) ? base + t("raceRecovery.included", { count: plan.totalWeeks - count }) : base;

  return (
    <button type="button" className="zn-plansummary" aria-label={`${text}. ${t("page.summary.label")}`} onClick={onOpen}>
      <span className="zn-plansummary__text">{text}</span>
      <span className="zn-plansummary__go" aria-hidden="true">
        {t("page.sheet.numbers")}
        <ChevronRight size={16} />
      </span>
    </button>
  );
}
