import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import type { PlanCardModel } from "@/lib/planCardModel";
import type { PlanWeekModel } from "@/lib/planWeekModel";
import { planWeekRange } from "@/lib/weekReview";
import type { TrainingPlan } from "@/types/plan";
import { usePlanFormats } from "./planFormat";

interface PlanWeekBarProps {
  plan: TrainingPlan;
  model: PlanWeekModel;
  card: PlanCardModel;
  currentWeek: number;
  onNavigate: (weekNumber: number) => void;
  onOpenPlan: () => void;
  barRef?: RefObject<HTMLElement | null>;
}

/**
 * Où l'on est, et comment en changer : les deux flèches, Semaine N sur M (qui
 * ouvre Le plan), la phase et les dates, puis la frise de toutes les semaines.
 * Sous 1024 px elle colle sous la barre du site ; au-delà elle ouvre la
 * colonne de gauche. Voir docs/plan-page.md.
 *
 * La frise reprend les barres de `.zn-planline` : hauteur du prévu, remplie
 * quand la semaine est passée, trait épais en cours, pointillé à venir.
 */
export function PlanWeekBar({ plan, model, card, currentWeek, onNavigate, onOpenPlan, barRef }: PlanWeekBarProps) {
  const { t } = useTranslation("plan");
  const f = usePlanFormats();
  const n = model.weekNumber;
  const title = t("page.week.title", { n });
  const of = t("page.week.of", { total: model.totalWeeks });
  const meta = t("page.week.meta", { phase: f.phase(model.phase), dates: f.range(model.from, model.to) });

  /* La semaine choisie reste visible dans la frise, sans jamais faire défiler
     la page. Au chargement elle y est déjà ; seul un changement glisse. */
  const ribbon = useRef<HTMLDivElement>(null);
  const shown = useRef(false);
  useEffect(() => {
    const el = ribbon.current;
    const chosen = el?.querySelector<HTMLElement>("[aria-current]");
    if (!el || !chosen) return;
    const still = !shown.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    shown.current = true;
    el.scrollTo({
      left: chosen.offsetLeft - (el.clientWidth - chosen.offsetWidth) / 2,
      behavior: still ? "instant" : "smooth",
    });
  }, [n, card.weeks.length]);

  // Pas commencé, ou au-delà de la dernière semaine : rien où revenir.
  const started = currentWeek >= 1 && currentWeek <= model.totalWeeks;
  const titleButton = useRef<HTMLButtonElement>(null);

  return (
    <nav className="zn-weekbar" aria-label={t("page.week.nav")} ref={barRef}>
      <div className="zn-weekbar__head">
        <button
          type="button"
          className="zn-iconbtn zn-iconbtn--flat"
          aria-label={t("page.week.prev")}
          disabled={n <= 1}
          onClick={() => onNavigate(n - 1)}
        >
          <ChevronLeft size={20} />
        </button>
        <h2 className="zn-weekbar__h">
          <button
            type="button"
            ref={titleButton}
            className="zn-weekbar__open"
            aria-haspopup="dialog"
            aria-label={t("page.week.open", { week: `${title} ${of}`, meta })}
            onClick={onOpenPlan}
          >
            <span className="zn-weekbar__title">
              {title} <span className="zn-weekbar__of">{of}</span>
            </span>
            <span className="zn-weekbar__meta">{meta}</span>
          </button>
        </h2>
        <button
          type="button"
          className="zn-iconbtn zn-iconbtn--flat"
          aria-label={t("page.week.next")}
          disabled={n >= model.totalWeeks}
          onClick={() => onNavigate(n + 1)}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      <span className="sr-only" role="status">{`${title} ${of}, ${meta}`}</span>

      <div className="zn-weekbar__row">
        <div className="zn-weekbar__ribbon" ref={ribbon}>
          {card.weeks.map((w) => {
            const range = planWeekRange(plan, w.number);
            const label = t("page.sheet.weekItem", {
              n: w.number,
              phase: f.phase(w.phase),
              dates: f.range(range.from, range.to),
              done: formatDurationMinutes(w.doneMin),
              planned: formatDurationMinutes(w.plannedMin),
            });
            const height = card.maxWeekMin > 0 ? (w.plannedMin / card.maxWeekMin) * 100 : 0;
            return (
              <button
                key={w.number}
                type="button"
                className="zn-weekbar__week"
                aria-current={w.number === n ? "true" : undefined}
                aria-label={w.state === "current" ? t("page.week.now", { label }) : label}
                onClick={() => onNavigate(w.number)}
              >
                <span className="zn-weekbar__col">
                  <span
                    className="zn-planline__bar"
                    data-state={w.state}
                    style={{ "--zn-h": `${height}%` } as CSSProperties}
                  >
                    {w.state === "past" && (
                      <span className="zn-planline__done" style={{ "--zn-fill": "100%" } as CSSProperties} />
                    )}
                  </span>
                </span>
                <span className="zn-weekbar__n">{t("page.sheet.weekShort", { n: w.number })}</span>
              </button>
            );
          })}
        </div>
        {started && model.totalWeeks > 1 && (
          <button
            type="button"
            className="zn-weekbar__today"
            data-hidden={currentWeek === n || undefined}
            aria-label={t("page.week.todayLabel", { n: currentWeek })}
            onClick={() => {
              // Le lien s'efface en arrivant : le focus passe au titre.
              titleButton.current?.focus({ preventScroll: true });
              onNavigate(currentWeek);
            }}
          >
            {t("page.week.today")}
          </button>
        )}
      </div>
    </nav>
  );
}
