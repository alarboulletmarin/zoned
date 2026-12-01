import { useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "@/components/icons";
import { useRadioRail } from "@/hooks/useRadioRail";
import {
  EMPTY_CHOICES,
  PREVIEW_MAX_MIN,
  previewBars,
  weekdayIndex,
  type EmptyChoice,
} from "@/lib/todayEmpty";
import DoorPlan from "@/assets/doodles/door-plan.svg?react";
import DoorSessions from "@/assets/doodles/door-sessions.svg?react";
import DoorToday from "@/assets/doodles/door-today.svg?react";

const CHOICES = {
  plan: { to: "/plan/new", Art: DoorPlan },
  draw: { to: "/library/draw", Art: DoorSessions },
  week: { to: "/weeks/new", Art: DoorToday },
} as const;

/**
 * Le cockpit sans plan : une question, trois réponses, l'aperçu de ce que la
 * semaine deviendrait, et un seul bouton qui suit le choix.
 *
 * Monté seulement après la lecture du stockage, donc jamais prérendu : il peut
 * lire la date sans désaccorder l'hydratation.
 */
export function TodayEmpty({ today }: { today: Date }) {
  const { t } = useTranslation("today");
  const [choice, setChoice] = useState<EmptyChoice>("plan");
  const railRef = useRef<HTMLDivElement>(null);
  const rail = useRadioRail<EmptyChoice>({
    items: EMPTY_CHOICES,
    value: choice,
    onChange: setChoice,
    railRef,
  });
  const day = weekdayIndex(today);
  const letters = t("week.letters").split(",");

  return (
    <div className="zn-tempty">
      <h1 className="zn-display zn-tempty__title" data-level="3">
        {t("empty.title")}
      </h1>

      <div
        ref={railRef}
        className="zn-tempty__choices"
        role="radiogroup"
        aria-label={t("empty.group")}
        onKeyDown={rail.onKeyDown}
      >
        {EMPTY_CHOICES.map((id) => {
          const { Art } = CHOICES[id];
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={id === choice}
              tabIndex={id === choice ? 0 : -1}
              className="zn-tempty__choice"
              onClick={() => setChoice(id)}
            >
              <Art className="zn-tempty__art" aria-hidden="true" focusable="false" />
              <span className="zn-tempty__words">
                <span className="zn-tempty__name">{t(`empty.${id}.title`)}</span>
                <span className="zn-tempty__text">{t(`empty.${id}.text`)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="zn-tempty__answer">
        <div className="zn-tempty__preview">
          <p className="zn-tempty__head zn-mono">
            <span>{t("empty.preview")}</span>
            <span>{t(`empty.${choice}.head`)}</span>
          </p>
          <div className="zn-tempty__bars" aria-hidden="true">
            {previewBars(choice, day).map((minutes, index) => (
              <span
                key={index}
                className="zn-tempty__day"
                data-today={index === day || undefined}
              >
                <span className="zn-tempty__track">
                  <span
                    className="zn-tempty__bar"
                    data-filled={(index === day && minutes > 0) || undefined}
                    style={{ "--part": minutes / PREVIEW_MAX_MIN } as CSSProperties}
                  />
                </span>
                {letters[index]}
              </span>
            ))}
          </div>
          <p className="zn-tempty__line" aria-live="polite">
            {t(`empty.${choice}.line`, { day: t("week.dayNames").split(",")[day] })}
          </p>
        </div>
        <Button asChild size="lg" className="zn-tempty__cta">
          <Link to={CHOICES[choice].to}>
            {t(`empty.${choice}.cta`)}
            <ArrowRight />
          </Link>
        </Button>
      </div>
    </div>
  );
}
