import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import type { WalkRunStep } from "@/data/home-snapshot";

/**
 * Six sorties du plan De zéro à 30 minutes, l'une sous l'autre : les blocs
 * noirs courent et s'allongent, les traits gris marchent et disparaissent.
 * La largeur est le temps, à la même échelle partout. Les barres répètent la
 * phrase au-dessus d'elles, un lecteur d'écran n'entend que la phrase.
 */
export function WalkRunSteps({ steps }: { steps: WalkRunStep[] }) {
  const { t } = useTranslation(["homepage", "plan"]);
  const total = (step: WalkRunStep) => step.blocks.reduce((sum, [minutes]) => sum + minutes, 0);
  const longest = Math.max(...steps.map(total));
  return (
    <div className="zn-walkrun">
      <ol className="zn-walkrun__list">
        {steps.map((step) => (
          <li key={step.week}>
            <span className="zn-walkrun__week">{t("plan:page.week.title", { n: step.week })}</span>
            <span className="zn-walkrun__step">
              <span className="zn-body zn-body--sm">
                {"times" in step.run
                  ? t("home.zero.times", { count: step.run.times, minutes: step.run.minutes })
                  : t("home.zero.range", step.run)}
              </span>
              <span
                className="zn-walkrun__blocks"
                aria-hidden="true"
                style={{ inlineSize: `${(total(step) / longest) * 100}%` }}
              >
                {step.blocks.map(([minutes, run], i) => (
                  <span key={i} data-run={run || undefined} style={{ "--min": minutes } as CSSProperties} />
                ))}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <div className="zn-walkrun__legend zn-body zn-body--sm" aria-hidden="true">
        <span data-run="">{t("home.zero.run")}</span>
        <span>{t("home.zero.walk")}</span>
      </div>
    </div>
  );
}
