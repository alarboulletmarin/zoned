import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChronoInput } from "@/components/ui/chrono-input";
import { usePickLang, formatDecimal } from "@/lib/i18n-utils";
import {
  formatPaceDigits,
  isPlausiblePace,
  paceDigits,
  paceDigitsToSeconds,
  secondsToPaceDigits,
  secondsToTimeDigits,
  timeDigitsToSeconds,
} from "@/lib/paceFields";
import { formatReadableTime } from "@/lib/splits";
import type { PlanForm } from "@/lib/planCreate";
import { RACE_DISTANCE_META } from "@/types/plan";
import { practiceFromRaceDistance } from "@/types/practice";

interface PaceFieldsProps {
  form: PlanForm;
  patch: (next: Partial<PlanForm>) => void;
  /** Le temps avant l'allure, quand c'est lui qu'on vient de demander. */
  timeFirst?: boolean;
}

/** Le temps visé se demande sous Un temps, pour une course sur route ; sinon il reste dans Affiner. */
export const asksTargetTime = (form: PlanForm) =>
  form.planPurpose === "race" &&
  form.trainingGoal === "time" &&
  !!form.raceDistance &&
  practiceFromRaceDistance(form.raceDistance) === "road";

/**
 * L'allure cible et le temps visé, liés : on remplit celui qu'on connaît, on
 * lit l'autre. Route seulement : en trail, l'allure ne veut pas dire grand-chose.
 */
export function PaceFields({ form, patch, timeFirst }: PaceFieldsProps) {
  const { t } = useTranslation("plan");
  const pick = usePickLang();
  const uid = useId();
  const meta = form.raceDistance ? RACE_DISTANCE_META[form.raceDistance] : null;
  const distanceKm = meta?.distanceKm ?? 0;
  const paceSeconds = paceDigitsToSeconds(paceDigits(form.targetPace));
  const finishFromPace = (seconds: number | undefined) =>
    seconds && distanceKm > 0 ? secondsToTimeDigits(Math.round(seconds * distanceKm), distanceKm) : "";
  const [finishDigits, setFinishDigits] = useState(() => finishFromPace(paceSeconds));
  const finishSeconds = timeDigitsToSeconds(finishDigits, distanceKm);
  // Rien n'est relu tant que la frappe n'est pas une allure de course.
  const readable = paceSeconds !== undefined && isPlausiblePace(paceSeconds);
  const speed = readable ? formatDecimal((3600 / paceSeconds).toFixed(1)) : null;

  const pace = (
    <>
      <div className="zn-pc__inline">
        <label htmlFor={`${uid}-pace`}>{t("pace.targetPaceLabel")}</label>
        <span className="zn-chrono">
          <ChronoInput
            id={`${uid}-pace`}
            format="ms"
            placeholder="0:00"
            digits={paceDigits(form.targetPace)}
            onDigitsChange={(digits) => {
              patch({ targetPace: formatPaceDigits(digits) });
              setFinishDigits(finishFromPace(paceDigitsToSeconds(digits)));
            }}
            className="zn-chrono__input"
          />
          <span className="zn-chrono__unit" aria-hidden="true">
            min/km
          </span>
        </span>
      </div>
      {speed && <p className="zn-pc__hint">{t("pace.speedReading", { speed })}</p>}
    </>
  );
  const time = (
    <>
      {meta && (
        <div className="zn-pc__inline">
          <label htmlFor={`${uid}-finish`}>
            {t("pace.targetFinishTimeLabel", { distance: pick(meta, "label") })}
          </label>
          <span className="zn-chrono">
            <ChronoInput
              id={`${uid}-finish`}
              format="hms"
              distanceKm={distanceKm}
              placeholder="0:00:00"
              digits={finishDigits}
              onDigitsChange={(digits) => {
                setFinishDigits(digits);
                const total = timeDigitsToSeconds(digits, distanceKm);
                patch({
                  targetPace:
                    total && distanceKm > 0 ? formatPaceDigits(secondsToPaceDigits(total / distanceKm)) : "",
                });
              }}
              className="zn-chrono__input"
            />
          </span>
        </div>
      )}
      {readable && finishSeconds ? (
        <p className="zn-pc__hint">{t("pace.timeReading", { time: formatReadableTime(finishSeconds) })}</p>
      ) : null}
    </>
  );

  return (
    <div className="zn-pc__set">
      <p className="zn-pc__hint">{t("pace.linkedHint")}</p>
      {timeFirst ? time : pace}
      {timeFirst ? pace : time}
    </div>
  );
}
