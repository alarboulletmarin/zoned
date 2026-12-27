import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { usePickLang } from "@/lib/i18n-utils";
import { normalizeVma, parseVma, vmaInput } from "@/lib/paceFields";
import { MAX_WEEKLY_KM, sessionsPerWeekOf, startsWithWalkRun, weeklyKmOf, type PlanForm } from "@/lib/planCreate";
import { weeklyFloorKm } from "@/lib/planGenerator/constants";
import { DIFFICULTY_META, type Difficulty } from "@/types";
import type { TrainingGoal } from "@/types/plan";
import { DAYS_PER_WEEK_OPTIONS } from "./constants";
import { suggestLevel } from "./helpers";
import { ScreenHead } from "./ScreenHead";
import { PaceFields, asksTargetTime } from "./PaceFields";

const LEVELS: Difficulty[] = ["beginner", "intermediate", "advanced", "elite"];
const AIMS: TrainingGoal[] = ["finish", "time", "compete"];

interface YouScreenProps {
  form: PlanForm;
  patch: (next: Partial<PlanForm>) => void;
  onContinue: () => void;
  /** La semaine 1 du plan que donnent ces réponses, en km, quand il est calculé. */
  firstWeekKm?: number;
}

/**
 * 2.4 Toi et ta semaine, sur mesure seulement. Un seul écran, déjà rempli :
 * le profil et Mes zones d'abord, des valeurs courantes sinon. Deux réponses
 * restent au coureur : son niveau, jamais coché d'office, et ce qu'il court
 * aujourd'hui, d'où le plan démarre.
 */
export function YouScreen({ form, patch, onContinue, firstWeekKm }: YouScreenProps) {
  const { t } = useTranslation("plan");
  const pick = usePickLang();
  const uid = useId();
  const isRace = form.planPurpose === "race";
  const typedVma = parseVma(form.vma);
  const suggested = typedVma ? suggestLevel(typedVma) : null;
  // Said once the field is left: the 1 of 12 is not a mistake yet.
  const [typingVma, setTypingVma] = useState(false);
  const vmaIgnored = !typingVma && form.vma.trim() !== "" && !typedVma;
  const weeklyKm = weeklyKmOf(form.currentWeeklyKm);
  const floorKm = weeklyFloorKm(form.daysPerWeek);
  const walkRun = startsWithWalkRun(form);
  const [explainVma, setExplainVma] = useState(false);
  // Une reprise et un début de course ne se font pas à sept séances, et la
  // marche-course garde un jour sans courir entre deux sorties.
  const dayOptions = DAYS_PER_WEEK_OPTIONS.filter((n) =>
    walkRun ? n === 3 : form.planPurpose === "return_from_injury" ? n <= 4 : form.planPurpose === "beginner_start" ? n <= 5 : true,
  );
  // Les séances ont une taille : un gros volume déclaré n'y tient pas toujours.
  const above =
    weeklyKm !== undefined && firstWeekKm !== undefined && firstWeekKm < weeklyKm * 0.9
      ? [
          t("parcours.you.weeklyKmAbove", { sessions: form.daysPerWeek, km: firstWeekKm }),
          form.daysPerWeek < Math.max(...dayOptions) && t("parcours.you.weeklyKmAboveMore", { km: weeklyKm }),
        ]
          .filter(Boolean)
          .join(" ")
      : null;
  const weeklyHint =
    parseInt(form.currentWeeklyKm, 10) > MAX_WEEKLY_KM
      ? t("parcours.you.weeklyKmMax", { max: MAX_WEEKLY_KM })
      : walkRun
        ? t("parcours.you.weeklyKmWalkRun")
        : weeklyKm !== undefined && weeklyKm < floorKm
          ? t("parcours.you.weeklyKmFloor", { sessions: form.daysPerWeek, km: floorKm })
          : (above ?? t("parcours.you.weeklyKmHint"));
  // A beginner's plan has no pace to prepare until they name a time: say so rather than promise more intensity
  const isFirst = isRace && form.runnerLevel === "beginner";
  const aimHint = isFirst && form.trainingGoal === "compete" ? "firstCompete"
    : isFirst && asksTargetTime(form) && !form.targetPace ? "firstTime" : form.trainingGoal;

  return (
    <>
      <ScreenHead title={t("parcours.you.title")} lede={t("parcours.you.lede")} />

      <fieldset className="zn-pc__set">
        <legend>{t("parcours.you.level")}</legend>
        <div className="zn-pc__pills zn-pc__pills--4">
          {LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              className="zn-pc__pill"
              aria-pressed={form.runnerLevel === level}
              onClick={() => patch({ runnerLevel: level })}
            >
              {pick(DIFFICULTY_META[level], "label")}
            </button>
          ))}
        </div>
        <p className="zn-pc__hint">{t(`parcours.you.levelHint.${form.runnerLevel ?? "none"}`)}</p>
        <div className="zn-pc__inline">
          <label htmlFor={`${uid}-weekly`}>{t("parcours.refine.weeklyKm")}</label>
          <span className="zn-pc__unit">
            <input
              id={`${uid}-weekly`}
              className="zn-pc__input zn-pc__input--short"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_WEEKLY_KM}
              value={form.currentWeeklyKm}
              aria-describedby={`${uid}-weekly-hint`}
              onChange={(e) => patch({ currentWeeklyKm: e.target.value })}
            />
            {t("parcours.refine.weeklyKmUnit")}
          </span>
        </div>
        <p id={`${uid}-weekly-hint`} className="zn-pc__hint" aria-live="polite">{weeklyHint}</p>
        <div className="zn-pc__inline">
          <label htmlFor={`${uid}-vma`}>{t("parcours.you.vma")}</label>
          <span className="zn-pc__unit">
            <input
              id={`${uid}-vma`}
              className="zn-pc__input zn-pc__input--short"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder={t("level.vmaPlaceholder")}
              value={form.vma}
              aria-describedby={`${uid}-vma-hint`}
              onChange={(e) => patch({ vma: vmaInput(e.target.value) })}
              onFocus={() => setTypingVma(true)}
              onBlur={() => {
                setTypingVma(false);
                if (typedVma) patch({ vma: normalizeVma(form.vma) });
              }}
            />
            km/h
          </span>
        </div>
        <p id={`${uid}-vma-hint`} className="zn-pc__hint" aria-live="polite">
          {vmaIgnored ? (
            t("level.vmaIgnored")
          ) : suggested ? (
            <>
              {t("level.vmaSuggestion", { vma: form.vma })}
              <strong>{pick(DIFFICULTY_META[suggested], "label")}</strong>
              {t("level.vmaSuggestionSuffix")}
            </>
          ) : explainVma ? (
            <>
              {t("level.vmaExplain")}{" "}
              <Link to="/calculators/vma" target="_blank">{t("level.vmaTest")}</Link>
            </>
          ) : (
            <>
              {t("level.vmaHint")}{" "}
              <button type="button" className="zn-btn" data-variant="link" onClick={() => setExplainVma(true)}>
                {t("level.vmaUnknown")}
              </button>
            </>
          )}
        </p>
      </fieldset>

      <fieldset className="zn-pc__set">
        <legend>{t("schedule.sessionsPerWeek")}</legend>
        <Segmented
          label={t("schedule.sessionsPerWeek")}
          value={String(sessionsPerWeekOf(form))}
          onChange={(v) => patch({ daysPerWeek: Number(v) })}
          options={dayOptions.map((n) => ({ value: String(n), label: String(n) }))}
        />
      </fieldset>

      <fieldset className="zn-pc__set">
        <legend>{t("schedule.longRunDay")}</legend>
        <Segmented
          label={t("schedule.longRunDay")}
          value={String(form.longRunDay)}
          onChange={(v) => patch({ longRunDay: Number(v) })}
          options={Array.from({ length: 7 }, (_, i) => ({
            value: String(i),
            label: t(`days.${i}`).charAt(0),
            title: t(`days.${i}`),
          }))}
        />
      </fieldset>

      <fieldset className="zn-pc__set">
        <legend>{isRace ? t("parcours.you.aim") : t("parcours.you.rhythm")}</legend>
        <div className="zn-pc__pills zn-pc__pills--3">
          {AIMS.map((aim) => (
            <button
              key={aim}
              type="button"
              className="zn-pc__pill"
              aria-pressed={form.trainingGoal === aim}
              onClick={() => patch({ trainingGoal: aim })}
            >
              {t(`parcours.you.aims.${aim}`)}
            </button>
          ))}
        </div>
        <p className="zn-pc__hint">{t(`parcours.you.aimHint.${aimHint}`)}</p>
        {asksTargetTime(form) && (
          <>
            <p className="zn-pc__hint">{t("parcours.you.timeOptional")}</p>
            <PaceFields form={form} patch={patch} timeFirst />
          </>
        )}
      </fieldset>

      <div className="zn-pc__actions">
        <Button
          size="lg"
          onClick={onContinue}
          disabled={!form.runnerLevel}
          aria-describedby={form.runnerLevel ? undefined : `${uid}-ready`}
        >
          {t("parcours.you.see")}
          <ArrowRight />
        </Button>
        {!form.runnerLevel && (
          <p id={`${uid}-ready`} className="zn-pc__hint">{t("parcours.you.chooseLevel")}</p>
        )}
      </div>
    </>
  );
}
