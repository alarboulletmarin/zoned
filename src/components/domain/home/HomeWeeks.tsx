import { useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import Zone1 from "@/assets/doodles/zone-1.svg?react";
import Zone2 from "@/assets/doodles/zone-2.svg?react";
import Zone3 from "@/assets/doodles/zone-3.svg?react";
import Zone4 from "@/assets/doodles/zone-4.svg?react";
import Zone5 from "@/assets/doodles/zone-5.svg?react";
import Finish from "@/assets/doodles/finish.svg?react";
import { usePointThrow } from "@/components/domain/home/usePointThrow";
import { RunCycle } from "@/components/ui/run-cycle";
import { usePlanFormats } from "@/components/domain/plan/planFormat";
import { phasesOf, poseOf, type HomeWeek } from "@/lib/homePlan";

const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const POSES = { 1: Zone1, 2: Zone2, 3: Zone3, 4: Zone4, 5: Zone5, finish: Finish } as const;

interface HomeWeeksProps {
  weeks: HomeWeek[];
  /** L'index de la semaine choisie. */
  selected: number;
  onSelect: (index: number) => void;
}

/**
 * Le plan d'un coup d'œil : une barre par semaine, sa hauteur dit les
 * kilomètres et son encre la part de temps facile, soutenue et dure.
 *
 * Le Point se tient sur la semaine choisie, dans la pose de sa phase, et court
 * jusqu'à la suivante. On peut aussi l'attraper, et le poser ou le lancer sur
 * une autre. C'est le geste de la personne qui le porte : rien ne bouge à
 * l'arrivée sur la page, et sous mouvement réduit il est déjà arrivé
 * (docs/doodles.md, La coquille court).
 */
export function HomeWeeks({ weeks, selected, onSelect }: HomeWeeksProps) {
  const { t } = useTranslation("homepage");
  const f = usePlanFormats();
  const number = new Intl.NumberFormat(f.locale, { maximumFractionDigits: 1 });
  const top = Math.max(1, ...weeks.map((w) => w.km));
  const phases = phasesOf(weeks);
  const Pose = POSES[poseOf(weeks, selected)];

  /* Où est le Point, en % de la largeur, et dans quel sens il court. Arrondi :
     la même place dans un plan plus long ne déclenche pas de transition, donc
     rien ne viendrait dire que la course est finie. */
  const placeOf = (week: number) => Math.round(((week + 0.5) / weeks.length) * 1e4) / 100;
  const at = placeOf(selected);
  const [run, setRun] = useState<{ at: number; to: "left" | "right" | null }>({ at, to: null });
  if (run.at !== at) {
    setRun({ at, to: isStill() ? null : at > run.at ? "right" : "left" });
  }
  const { held, handlers } = usePointThrow({
    total: weeks.length,
    onCatch: () => setRun({ at, to: null }),
    onTap: onSelect,
    onLand: (week) => {
      setRun({ at: placeOf(week), to: null });
      onSelect(week);
    },
  });
  // En main, il court dans le vide.
  const running = held && !isStill() ? held.to : run.to;

  return (
    <div className="zn-hweeks" style={{ "--weeks": weeks.length } as CSSProperties}>
      <div className="zn-hweeks__plot">
        <div role="group" aria-label={t("home.plan.chart")} className="zn-hweeks__bars">
          {weeks.map((week, i) => (
            <button
              key={i}
              type="button"
              className="zn-hweeks__week"
              aria-label={week.km > 0 ? t("home.plan.week", { n: i + 1, km: number.format(week.km) }) : t("home.plan.title", { n: i + 1, total: weeks.length })}
              aria-pressed={i === selected}
              data-aim={held?.over === i || undefined}
              onClick={() => onSelect(i)}
            >
              <span
                className="zn-hweeks__bar"
                style={{ "--h": week.km / top, "--mid": `${week.mid}%`, "--hard": `${week.hard}%` } as CSSProperties}
              />
            </button>
          ))}
        </div>
        <span
          className="zn-hweeks__point"
          aria-hidden="true"
          data-held={held ? "" : undefined}
          {...handlers}
          style={{ "--h": weeks[selected].km / top, insetInlineStart: `${at}%` } as CSSProperties}
          onTransitionEnd={(e) => e.propertyName.includes("left") || e.propertyName.includes("inline-start") ? setRun({ at, to: null }) : undefined}
        >
          {running ? (
            <span className="zn-hweeks__run" data-to={running}>
              <RunCycle />
            </span>
          ) : (
            <Pose className="zn-figure" focusable="false" />
          )}
        </span>
      </div>
      <div className="zn-hweeks__phases" aria-hidden="true">
        {phases.map(({ phase, start, end }) => (
          <span
            key={start}
            className="zn-hweeks__phase"
            data-on={(selected >= start && selected <= end) || undefined}
            style={{ "--n": end - start + 1 } as CSSProperties}
          >
            <span>{f.phase(phase)}</span>
          </span>
        ))}
      </div>
      <div className="zn-hweeks__legend zn-body zn-body--sm zn-muted">
        <span>{t("home.plan.axes")}</span>
        <span className="zn-hweeks__inks">
          {(["easy", "steady", "hard"] as const).map((ink) => (
            <span key={ink} data-ink={ink}>
              {t(`home.plan.${ink}`)}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
