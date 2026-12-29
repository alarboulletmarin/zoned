import { useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import { StatBlock } from "@/components/domain/StatBlock";
import { calculateFueling } from "@/data/guides/nutrition/calculator";
import { useLanguage, usePickLang } from "@/lib/i18n-utils";
import { LocalText } from "@/components/domain/translate";
import { StepChrono, StepField } from "@/components/calc";
import { useMyNumbers } from "@/hooks/useMyNumbers";
import { useSettings } from "@/hooks/useSettings";
import { raceLabel } from "@/lib/myNumbers";
import { convertDistance } from "@/lib/units";

// ---------------------------------------------------------------------------
// The four usual distances, for a race that is not in a plan
// ---------------------------------------------------------------------------
const PRESETS = [
  { label: "5K", km: 5 },
  { label: "10K", km: 10 },
  { label: "Semi", labelEs: "Media", km: 21.1 },
  { label: "Marathon", labelEs: "Maratón", km: 42.195 },
] as const;

const MI_PER_KM = convertDistance(1, "imperial");
const LB_PER_KG = 2.20462;
const ML_PER_FL_OZ = 29.5735;

/** The plan for one race: carbs, gels, water and salt per hour, then minute by minute. */
export function FuelingCalculator() {
  const { t } = useTranslation(["guides", "simulator"]);
  const lang = useLanguage();
  const pickLang = usePickLang();
  const imperial = useSettings().settings.unitSystem === "imperial";
  const { numbers, ready } = useMyNumbers();
  const [params] = useSearchParams();

  /* La course : celle du lien (?race=), sinon la prochaine du plan, sinon
     Autre. Changer de course repart de ce que le plan en sait. */
  const [choice, setChoice] = useState<string | null>(() => params.get("race"));
  // A key that is no longer in the plan (a past race, an old link) follows the plan.
  const known = choice === "other" || numbers.races.some((r) => r.key === choice);
  const effective = known ? choice! : ready ? (numbers.races[0]?.key ?? "other") : "other";
  const race = numbers.races.find((r) => r.key === effective);
  // null: not touched, the field follows the race.
  const [kmEdit, setKmEdit] = useState<number | undefined | null>(null);
  const [secondsEdit, setSecondsEdit] = useState<number | undefined | null>(null);
  const [weightKg, setWeightKg] = useState<number | undefined>();
  const pick = (key: string) => {
    setChoice(key);
    setKmEdit(null);
    setSecondsEdit(null);
  };

  const km = kmEdit !== null ? kmEdit : race?.distanceKm;
  const seconds = secondsEdit !== null ? secondsEdit : race?.targetSeconds;
  const result =
    km && seconds
      ? calculateFueling({ distanceKm: km, durationMin: Math.round(seconds / 60), bodyWeightKg: weightKg })
      : null;
  const presetOptions: SegmentedOption<string>[] = PRESETS.map((p) => ({
    value: p.label,
    label: pickLang(p, "label"),
  }));
  const preset = PRESETS.find((p) => p.km === km)?.label ?? "";
  const fluid = (ml: number) =>
    imperial ? `${Math.round(ml / ML_PER_FL_OZ)} fl oz` : `${ml} ml`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("nutrition.calculatorTitle")}</CardTitle>
        <CardDescription>
          {t("nutrition.calculatorDescription")}
        </CardDescription>
      </CardHeader>

      <CardContent
        className="zn-stack"
        style={{ "--gap": "var(--sp-13)" } as CSSProperties}
      >
        {/* Les courses du plan, puis Autre, comme dans le simulateur. */}
        {numbers.races.length > 0 && (
          <div className="zn-cluster" role="radiogroup" aria-label={t("simulator:pick.label")}>
            {[...numbers.races.map((r) => ({
              key: r.key,
              label: `${raceLabel(r, lang)}, ${t("simulator:pick.daysLeft", { count: r.daysLeft })}`,
            })), { key: "other", label: t("simulator:pick.other") }].map((c) => (
              <button
                key={c.key}
                type="button"
                role="radio"
                aria-checked={effective === c.key}
                className="zn-chip"
                onClick={() => pick(c.key)}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        {/* The four usual distances, when the race is not one of the plan. */}
        {!race && (
          <Segmented
            className="zn-guide__presets"
            label={t("nutrition.presetsLabel")}
            value={preset}
            onChange={(label) => setKmEdit(PRESETS.find((p) => p.label === label)?.km)}
            options={presetOptions}
          />
        )}

        <div className="zn-calc-fields">
          <StepField
            label={t("nutrition.distanceLabel")}
            unit={imperial ? "mi" : "km"}
            value={km === undefined ? undefined : imperial ? km * MI_PER_KM : km}
            onChange={(v) => setKmEdit(v === undefined ? undefined : imperial ? v / MI_PER_KM : v)}
            step={0.5}
            min={0.1}
            max={500}
            decimals={1}
            fallback={10}
          />
          <StepChrono
            label={t("nutrition.durationLabel")}
            format="hms"
            value={seconds}
            onChange={setSecondsEdit}
            step={60}
            min={60}
            distanceKm={km}
            fallback={3600}
          />
          <StepField
            label={t("nutrition.weightLabel")}
            unit={imperial ? "lb" : "kg"}
            value={weightKg === undefined ? undefined : Math.round(imperial ? weightKg * LB_PER_KG : weightKg)}
            onChange={(v) => setWeightKg(v === undefined ? undefined : imperial ? v / LB_PER_KG : v)}
            step={1}
            min={imperial ? 66 : 30}
            max={imperial ? 330 : 150}
            fallback={imperial ? 154 : 70}
          />
        </div>
        {race && kmEdit === null && secondsEdit === null && (
          <p className="zn-calc-hint">
            {t(race.targetSeconds ? "nutrition.fromPlan" : "nutrition.fromPlanNoTarget")}
          </p>
        )}

        {result && (
          <div
            className="zn-stack"
            style={{ "--gap": "var(--sp-14)" } as CSSProperties}
          >
            <div
              className="zn-grid"
              style={{ "--cols": 4, "--cols-md": 2 } as CSSProperties}
            >
              <StatBlock
                tone="card"
                value={`${result.carbsPerHourG} g`}
                label={t("nutrition.carbsPerHour")}
                footnote={t("nutrition.totalLabel", { value: result.totalCarbsG, drink: result.carbsFromDrinkG })}
              />
              <StatBlock
                tone="card"
                value={String(result.gelCount)}
                label={t("nutrition.gelsNeeded")}
                footnote={
                  result.gelFrequencyMin > 0
                    ? t("nutrition.gelFrequency", { min: result.gelFrequencyMin })
                    : t("nutrition.gelNotNeeded")
                }
              />
              <StatBlock
                tone="card"
                value={fluid(result.fluidMlPerHour)}
                label={t("nutrition.fluidPerHour")}
                footnote={t("nutrition.totalFluid", { value: fluid(result.totalFluidMl) })}
              />
              <StatBlock
                tone="card"
                value={`${result.sodiumMgPerHour} mg`}
                label={t("nutrition.sodiumPerHour")}
                footnote={
                  result.electrolyteDrink
                    ? t("nutrition.electrolyteDrinkRecommended")
                    : t("nutrition.waterSufficient")
                }
              />
            </div>

            {/* The plan on a clock: the rule is the race, the mono badge is
                the moment, the sentence is the instruction. */}
            <div
              className="zn-stack"
              style={{ "--gap": "var(--sp-9)" } as CSSProperties}
            >
              <h3 className="zn-title" data-level="4">
                {t("nutrition.fuelingTimeline")}
              </h3>
              <ol className="zn-guide__timeline">
                {result.timeline.map((cp, i) => {
                  const isPreRace = cp.timeMin < 0;
                  const isPostRace = cp.timeMin >= Math.round(seconds! / 60);
                  const phase = isPreRace
                    ? "pre"
                    : isPostRace
                      ? "post"
                      : "during";

                  return (
                    <li key={i} className="zn-guide__tick">
                      <span
                        className="zn-guide__dot"
                        data-phase={phase}
                        aria-hidden="true"
                      />
                      <div
                        className="zn-stack zn-fill"
                        style={{ "--gap": "var(--sp-3)" } as CSSProperties}
                      >
                        <span className="zn-mono zn-faint">
                          {cp.timeMin === 0 ? t("nutrition.timeStart") : t(cp.timeMin < 0 ? "nutrition.timeBefore" : "nutrition.timeAfter", { time: formatTimeMin(cp.timeMin) })}
                        </span>
                        <span className="zn-body zn-body--sm zn-muted">
                          <LocalText of={cp} field="action" />
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {result.tips.length > 0 && (
              <div
                className="zn-stack"
                style={{ "--gap": "var(--sp-9)" } as CSSProperties}
              >
                <h3 className="zn-title" data-level="4">
                  {t("nutrition.tips")}
                </h3>
                <ul className="zn-prose__list zn-measure">
                  {result.tips.map((tip, i) => (
                    <li key={i} className="zn-body zn-body--sm zn-muted">
                      <LocalText of={tip} field="text" />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Format a duration relative to the start, whose position is translated by the caller.
// ---------------------------------------------------------------------------
function formatTimeMin(min: number): string {
  const abs = Math.abs(min);
  if (abs >= 60 && abs % 60 === 0) return `${abs / 60} h`;
  if (abs >= 60) return `${Math.floor(abs / 60)} h ${abs % 60} min`;
  return `${abs} min`;
}
