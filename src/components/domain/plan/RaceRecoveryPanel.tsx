import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { DoorCard } from "@/components/domain/DoorCard";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ChronoInput } from "@/components/ui/chrono-input";
import { adviceOfWeek, doctorAdvice, emergencyAdvice, painAdvice, stopAdvice } from "@/data/race-recovery";
import { usePickLang } from "@/lib/i18n-utils";
import { secondsToTimeDigits, timeDigitsToSeconds } from "@/lib/paceFields";
import { addDaysToDate, getPlanMonday, getSessionCalendarDate, isoDateOnly } from "@/lib/planDates";
import { adaptRaceRecovery, raceRecoveryProfile, recoveryMode } from "@/lib/planGenerator/raceRecovery";
import { preparationWeeks } from "@/lib/planUtils";
import { formatReadableTime } from "@/lib/splits";
import {
  RACE_BODY_STATES,
  RACE_DISTANCE_META,
  RACE_OUTCOMES,
  type RaceBodyState,
  type RaceDebrief,
  type RaceOutcome,
  type TrainingPlan,
} from "@/types/plan";
import { usePlanFormats } from "./planFormat";

export type DebriefAnswers = Pick<RaceDebrief, "outcome" | "body" | "actualTimeSec">;

interface RaceRecoveryPanelProps {
  plan: TrainingPlan;
  today: Date;
  onSave: (answers: DebriefAnswers) => boolean;
  onPain: (gone: boolean) => void;
  onAdapt: () => void;
}

/**
 * Le bilan de la course, en haut des semaines de récupération : deux réponses
 * et un temps facultatif. Il se relit ici tant que le plan existe, et dit ce
 * qu'il change aux séances.
 */
export function RaceRecoveryPanel({ plan, today, onSave, onPain, onAdapt }: RaceRecoveryPanelProps) {
  const { t } = useTranslation("plan");
  const uid = useId();
  const [editing, setEditing] = useState(false);
  const debrief = plan.raceDebrief;
  const todayIso = isoDateOnly(today);
  const pending = useMemo(() => adaptRaceRecovery(plan, todayIso).changes.length > 0, [plan, todayIso]);

  const raceDate = plan.config.raceDate?.split("T")[0];
  const mode = recoveryMode(debrief);
  const applied = mode === (debrief?.appliedMode ?? "easy");

  let content;
  if (raceDate && todayIso < raceDate) {
    content = <p className="zn-debrief__lead">{t("raceRecovery.before")}</p>;
  } else if (!debrief || editing) {
    content = (
      <DebriefForm
        plan={plan}
        onSave={(answers) => {
          if (onSave(answers)) setEditing(false);
        }}
        onCancel={debrief ? () => setEditing(false) : undefined}
      />
    );
  } else {
    content = (
      <>
        <dl className="zn-debrief__said">
          <div>
            <dt>{t("raceRecovery.race")}</dt>
            <dd>{t(`raceRecovery.outcome.${debrief.outcome}`)}</dd>
          </div>
          <div>
            <dt>{t("raceRecovery.bodyShort")}</dt>
            <dd>{debrief.body === "pain" && debrief.painGoneAt ? t("raceRecovery.painWasThere") : t(`raceRecovery.body.${debrief.body}`)}</dd>
          </div>
          {debrief.actualTimeSec !== undefined && (
            <div>
              <dt>{t("raceRecovery.timeShort")}</dt>
              <dd>{formatReadableTime(debrief.actualTimeSec)}</dd>
            </div>
          )}
        </dl>
        {pending ? (
          <p className="zn-debrief__lead">{t("raceRecovery.pending")}</p>
        ) : (
          applied && <p className="zn-debrief__lead">{t(`raceRecovery.effect.${mode}`)}</p>
        )}
        <div className="zn-debrief__actions">
          {pending && <Button onClick={onAdapt}>{t("raceRecovery.adapt")}</Button>}
          {(debrief.body === "pain" || debrief.painGoneAt) && (
            <Button variant="outline" onClick={() => onPain(!debrief.painGoneAt)}>
              {t(debrief.painGoneAt ? "raceRecovery.painBack" : "raceRecovery.painGone")}
            </Button>
          )}
          <Button variant="ghost" onClick={() => setEditing(true)}>
            {t("raceRecovery.edit")}
          </Button>
        </div>
      </>
    );
  }

  return (
    <section className="zn-debrief" aria-labelledby={`${uid}-title`}>
      <h2 id={`${uid}-title`} className="zn-debrief__title">
        {t("raceRecovery.title")}
      </h2>
      {content}
    </section>
  );
}

function DebriefForm({
  plan,
  onSave,
  onCancel,
}: {
  plan: TrainingPlan;
  onSave: (answers: DebriefAnswers) => void;
  onCancel?: () => void;
}) {
  const { t } = useTranslation("plan");
  const uid = useId();
  const distanceKm = plan.config.raceDistance ? RACE_DISTANCE_META[plan.config.raceDistance].distanceKm : 0;
  const saved = plan.raceDebrief;
  const [outcome, setOutcome] = useState<RaceOutcome | undefined>(saved?.outcome);
  const [body, setBody] = useState<RaceBodyState | undefined>(saved?.body);
  const [digits, setDigits] = useState(saved?.actualTimeSec ? secondsToTimeDigits(saved.actualTimeSec, distanceKm) : "");
  const seconds = timeDigitsToSeconds(digits, distanceKm);

  return (
    <form
      className="zn-debrief__form"
      onSubmit={(e) => {
        e.preventDefault();
        if (outcome && body) onSave({ outcome, body, actualTimeSec: seconds || undefined });
      }}
    >
      <Choice
        legend={t("raceRecovery.outcome.label")}
        name={`${uid}-outcome`}
        options={RACE_OUTCOMES}
        value={outcome}
        labelOf={(v) => t(`raceRecovery.outcome.${v}`)}
        onChange={setOutcome}
      />
      <Choice
        legend={t("raceRecovery.body.label")}
        name={`${uid}-body`}
        options={RACE_BODY_STATES}
        value={body}
        labelOf={(v) => t(`raceRecovery.body.${v}`)}
        onChange={setBody}
      />
      <div className="zn-debrief__time">
        <label htmlFor={`${uid}-time`}>{t("raceRecovery.time")}</label>
        <ChronoInput
          id={`${uid}-time`}
          format="hms"
          distanceKm={distanceKm}
          placeholder="0:00:00"
          digits={digits}
          onDigitsChange={setDigits}
          className="zn-chrono__input"
        />
        {seconds ? <span className="zn-debrief__read">{formatReadableTime(seconds)}</span> : null}
      </div>
      <div className="zn-debrief__actions">
        <Button type="submit" disabled={!outcome || !body}>
          {t("raceRecovery.save")}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t("raceRecovery.cancel")}
          </Button>
        )}
      </div>
    </form>
  );
}

/** Des boutons radio natifs, peints en puces : ils passent à la ligne au lieu de défiler. */
function Choice<T extends string>({
  legend,
  name,
  options,
  value,
  labelOf,
  onChange,
}: {
  legend: string;
  name: string;
  options: readonly T[];
  value: T | undefined;
  labelOf: (value: T) => string;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="zn-debrief__set">
      <legend>{legend}</legend>
      <div className="zn-debrief__options">
        {options.map((option) => (
          <label key={option} className="zn-debrief__option">
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span>{labelOf(option)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Sous les jours : quoi faire jour après jour, puis, la dernière semaine, la
 * suite. Sert aussi la semaine de la course, pour les jours qui la suivent.
 */
export function RaceRecoveryAdvice({ plan, weekNumber, today }: { plan: TrainingPlan; weekNumber: number; today: Date }) {
  const { t } = useTranslation("plan");
  const pick = usePickLang();
  const f = usePlanFormats();
  const uid = useId();
  const before = preparationWeeks(plan);
  const index = weekNumber - before - 1;
  const noRun = recoveryMode(plan.raceDebrief) === "no_run";
  const sunday = isoDateOnly(getSessionCalendarDate(getPlanMonday(plan), before, 6));
  const race = plan.config.raceDate?.split("T")[0] ?? sunday;
  const gap = Math.round((Date.parse(sunday) - Date.parse(race)) / 86_400_000);
  const todayIso = isoDateOnly(today);
  const days = adviceOfWeek(plan.totalWeeks - before, index, gap);
  const distance = plan.config.raceDistance;
  // Les longues distances : la première semaine, et la fin de celle de la course.
  const urgent = noRun || (index <= 0 && !!distance && raceRecoveryProfile(distance).weeks > 1);
  const doorsOpen = todayIso >= isoDateOnly(getSessionCalendarDate(getPlanMonday(plan), weekNumber, 5));

  // Course un dimanche, distance courte : sa semaine n'a rien à ajouter.
  if (!noRun && !urgent && days.length === 0) return null;

  return (
    <section className="zn-recovery" aria-labelledby={`${uid}-advice`}>
      <h2 id={`${uid}-advice`} className="zn-planpage__h2">
        {t(noRun ? "raceRecovery.painTitle" : "raceRecovery.daysTitle")}
      </h2>
      {noRun ? (
        <>
          {painAdvice.map((a) => (
            <p key={a.id} className="zn-recovery__text">
              {pick(a, "text")}
            </p>
          ))}
          <Alert kind="warning" title={t("raceRecovery.doctorTitle")}>
            {pick(doctorAdvice, "text")}
          </Alert>
          <Alert kind="warning" title={t("raceRecovery.emergencyTitle")}>
            {pick(emergencyAdvice, "text")}
          </Alert>
        </>
      ) : (
        <>
          {days.length > 0 && (
            <dl className="zn-recovery__days">
              {days.map(({ advice, fromDay, toDay }) => {
                const [from, to] = [addDaysToDate(race, fromDay), addDaysToDate(race, toDay)];
                const now = todayIso >= from && todayIso <= to;
                const range = { from: f.dayLong(from), to: f.dayLong(to) };
                return (
                  <div key={advice.id} data-now={now || undefined} aria-current={now ? "date" : undefined}>
                    <dt>
                      {fromDay === toDay
                        ? range.from
                        : t(toDay - fromDay === 1 ? "raceRecovery.twoDays" : "raceRecovery.days", range)}
                    </dt>
                    <dd>{pick(advice, "text")}</dd>
                  </div>
                );
              })}
            </dl>
          )}
          {days.length > 0 && <p className="zn-recovery__text">{pick(stopAdvice, "text")}</p>}
          {urgent && (
            <Alert kind="warning" title={t("raceRecovery.emergencyTitle")}>
              {pick(emergencyAdvice, "text")}
            </Alert>
          )}
        </>
      )}
      {weekNumber === plan.totalWeeks && doorsOpen && !noRun && (
        <div className="zn-recovery__doors">
          {(["race", "fit"] as const).map((door) => (
            <DoorCard
              key={door}
              kicker={t(`raceRecovery.doors.${door}.kicker`)}
              title={t(`raceRecovery.doors.${door}.title`)}
              body={t(`raceRecovery.doors.${door}.body`)}
              cta={t(`raceRecovery.doors.${door}.cta`)}
              to={door === "race" ? "/plan/new" : "/weeks/new/prebuilt"}
            />
          ))}
        </div>
      )}
    </section>
  );
}
