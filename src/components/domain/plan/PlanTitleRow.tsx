import { useTranslation } from "react-i18next";
import type { PlanCountdown } from "@/lib/planCardModel";

interface PlanWeekTodayProps {
  week: number;
  currentWeek: number;
  totalWeeks: number;
  onGo: () => void;
}

/**
 * Revenir à la semaine en cours. Sa place est gardée quand on y est ; plan pas
 * commencé, au-delà de sa dernière semaine ou d'une seule : rien où revenir.
 */
function PlanWeekToday({ week, currentWeek, totalWeeks, onGo }: PlanWeekTodayProps) {
  const { t } = useTranslation("plan");
  if (totalWeeks <= 1 || currentWeek < 1 || currentWeek > totalWeeks) return null;
  return (
    <button
      type="button"
      className="zn-weektoday"
      data-hidden={currentWeek === week || undefined}
      aria-label={t("page.week.todayLabel", { n: currentWeek })}
      onClick={onGo}
    >
      {t("page.week.today")}
    </button>
  );
}

interface PlanTitleRowProps extends PlanWeekTodayProps {
  name: string;
  /** Le nom rejoint celui de la carte activée. */
  transitionName?: string;
  /** Seule une course se compte en J-N ; `null` pour un plan terminé. */
  countdown: PlanCountdown | null;
}

/**
 * Le nom du plan, J-N et Cette semaine, sur une seule ligne : sous les outils
 * en dessous de 1024 px, dans leur rangée au-delà.
 */
export function PlanTitleRow({ name, transitionName, countdown, ...today }: PlanTitleRowProps) {
  const { t } = useTranslation("plan");
  return (
    <div className="zn-plantitle">
      <h1 className="zn-plantitle__name" title={name} style={{ viewTransitionName: transitionName }}>
        {name}
      </h1>
      {countdown?.kind === "race" && (
        <span className="zn-plantitle__days">
          {countdown.days === 0
            ? t("plansPage.countdown.today_race")
            : t("page.countdown.days", { count: countdown.days })}
        </span>
      )}
      <PlanWeekToday {...today} />
    </div>
  );
}
