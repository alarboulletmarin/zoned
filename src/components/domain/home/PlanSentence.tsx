import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { DateInput } from "@/components/ui/date-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HOME_DAYS, HOME_GOALS, relativeWeeksOf, type HomeAnswers } from "@/lib/homePlan";
import { formatDate } from "@/lib/i18n-utils";

/**
 * La phrase à trous, le titre de l'accueil : Je prépare un 10 km dans 12
 * semaines et je cours 3 fois par semaine.
 *
 * Le texte du titre est la phrase seule. Chaque trou est un bouton, qui dit
 * sa question à un lecteur d'écran et ouvre la liste ou le calendrier de
 * l'app ; les autres réponses n'entrent dans la page qu'à son ouverture.
 *
 * Les coupes sont écrites dans la traduction, `<l>` une ligne de téléphone et
 * `<r>` une ligne plus large : une réponse plus longue n'ajoute jamais de ligne,
 * donc rien ne se décale dessous. Les deux phrases d'une langue en ont autant.
 */
export function PlanSentence({
  answers,
  onAnswer,
  minDate,
  maxDate,
  zeroWeeks,
}: {
  answers: HomeAnswers;
  onAnswer: (next: Partial<HomeAnswers>) => void;
  /** Les bornes du calendrier, connues après le premier rendu. */
  minDate?: string;
  maxDate?: string;
  /** La longueur du plan De zéro à 30 minutes. */
  zeroWeeks: number;
}) {
  const { t } = useTranslation("homepage");
  const goalText = t(`home.build.goal.${answers.goal}`);
  const daysText = t("home.build.days", { count: answers.days });
  const dateText = answers.date
    ? t("home.build.onDate", { date: formatDate(answers.date, { day: "numeric", month: "long" }) })
    : t("home.build.inWeeks", { count: relativeWeeksOf(answers.goal) });

  const goal = (
    <Choice
      label={t("home.build.goalLabel", { value: goalText })}
      text={goalText}
      value={answers.goal}
      options={HOME_GOALS.map((value) => ({ value, text: t(`home.build.goal.${value}`) }))}
      onChange={(value) => onAnswer({ goal: value })}
    />
  );

  const lines = { r: <span className="zn-hole-row" />, l: <span className="zn-hole-line" /> };

  return (
    <h1 className="zn-display zn-hole-title">
      {answers.goal === "zero" ? (
        <Trans t={t} i18nKey="home.build.sentenceZero" count={zeroWeeks} components={{ ...lines, goal }} />
      ) : (
        <Trans
          t={t}
          i18nKey="home.build.sentence"
          components={{
            ...lines,
            goal,
            date: (
              <DateInput
                className="zn-hole"
                aria-label={t("home.build.dateLabel", { value: dateText })}
                value={answers.date ?? undefined}
                min={minDate}
                max={maxDate}
                onChange={(e) => onAnswer({ date: e.target.value })}
                face={<Face>{dateText}</Face>}
              />
            ),
            days: (
              <Choice
                label={t("home.build.daysLabel", { value: daysText })}
                text={daysText}
                value={String(answers.days)}
                options={HOME_DAYS.map((n) => ({ value: String(n), text: t("home.build.days", { count: n }) }))}
                onChange={(value) => onAnswer({ days: Number(value) as HomeAnswers["days"] })}
              />
            ),
          }}
        />
      )}
    </h1>
  );
}

function Choice<T extends string>({
  label,
  text,
  value,
  options,
  onChange,
}: {
  label: string;
  text: string;
  value: T;
  options: { value: T; text: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as T)}>
      {/* Un span, car un button ne se coupe pas entre deux lignes du titre. */}
      <SelectTrigger bare asChild className="zn-hole" aria-label={label}>
        <span tabIndex={0}>
          {/* La liste s'aligne sur SelectValue : sans lui, elle s'ouvre hors de l'écran. */}
          <SelectValue>
            <Face>{text}</Face>
          </SelectValue>
        </span>
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** La réponse, soulignée jusqu'au chevron, qui ne passe jamais seul à la ligne. */
function Face({ children }: { children: ReactNode }) {
  return (
    <span className="zn-hole__text">
      {children}
      <svg className="zn-hole__chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M3 7L10 14L17 7" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
