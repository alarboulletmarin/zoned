import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Flag } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ChronoInput } from "@/components/ui/chrono-input";
import { Segmented } from "@/components/ui/segmented";
import { useSettings } from "@/hooks/useSettings";
import { usePickLang } from "@/lib/i18n-utils";
import { timeDigitsToSeconds } from "@/lib/paceFields";
import { formatPaceDisplay, type SplitStrategy } from "@/lib/splits";
import { convertPace, getPaceUnit } from "@/lib/units";
import { cn } from "@/lib/utils";
import { durationToMinutes } from "@/lib/durationFields";
import { formatReadableTime, minutesToTime } from "./utils";
import { FieldLabel } from "./RaceSimSection";

export interface RaceSimSettings {
  /** A RACE_OPTIONS value, or "custom". */
  distance: string;
  customDistance: string;
  /**
   * The finish time as typed DIGITS, mask removed: "4500" reads 45:00,
   * "33000" reads 3:30:00. See `ChronoInput` and `lib/paceFields.ts`.
   */
  targetTime: string;
  /**
   * The start as typed DIGITS at the h:mm mask, "830" reads 8:30. A native
   * time input was the one field sized by the browser rather than by the
   * form: iOS Safari gives it an intrinsic width that ignores the frame.
   */
  startTime: string;
  strategy: SplitStrategy;
  /** Empty means "not provided": the plan falls back to 70 kg internally.
   *  Decimal comma on screen, like `customDistance`. */
  weight: string;
}

export interface RaceOption {
  label: string;
  labelEn: string;
  labelIt?: string;
  labelEs?: string;
  value: string;
  distanceKm: number;
}

export const RACE_OPTIONS: RaceOption[] = [
  { label: "5K", labelEn: "5K", value: "5", distanceKm: 5 },
  { label: "10K", labelEn: "10K", value: "10", distanceKm: 10 },
  { label: "Semi", labelEn: "Half", labelIt: "Mezza", labelEs: "Media", value: "21.1", distanceKm: 21.1 },
  { label: "Marathon", labelEn: "Marathon", labelIt: "Maratona", labelEs: "Maratón", value: "42.195", distanceKm: 42.195 },
];

export const DEFAULT_SETTINGS: RaceSimSettings = {
  distance: "10",
  customDistance: "",
  targetTime: "",
  startTime: "",
  strategy: "even",
  weight: "",
};

export interface ResolvedSettings {
  distanceKm: number;
  targetSeconds: number | null;
  /** True when the time field holds something that is not a time (0:00). */
  timeError: boolean;
  /** The start as "HH:mm", or null when the field holds no time of day. */
  startTime: string | null;
  startError: boolean;
  valid: boolean;
}

export function resolveSettings(s: RaceSimSettings): ResolvedSettings {
  const distanceKm =
    s.distance === "custom"
      ? parseFloat(s.customDistance.replace(",", ".")) || 0
      : parseFloat(s.distance);
  const targetSeconds = timeDigitsToSeconds(s.targetTime, distanceKm) ?? null;
  const startMinutes = durationToMinutes(s.startTime);
  const startTime =
    startMinutes !== undefined && startMinutes < 24 * 60 ? minutesToTime(startMinutes) : null;
  return {
    distanceKm,
    targetSeconds,
    timeError: s.targetTime !== "" && !(targetSeconds !== null && targetSeconds > 0),
    startTime,
    startError: s.startTime !== "" && startTime === null,
    valid: distanceKm > 0 && targetSeconds !== null && targetSeconds > 0 && startTime !== null,
  };
}

/**
 * A decimal field, typed on the decimal pad: digits and ONE separator, comma
 * or point, whatever the keyboard offers, written as a comma on screen
 * (same rule as the VMA field, `vmaInput`). A native number field rejects the
 * French comma on iOS and turns under a scrolling mouse wheel.
 */
function decimalInput(raw: string): string {
  const unified = raw.replace(/\./g, ",").replace(/[^\d,]/g, "");
  const sep = unified.indexOf(",");
  if (sep === -1) return unified.slice(0, 3);
  return `${unified.slice(0, sep).slice(0, 3)},${unified.slice(sep + 1).replace(/,/g, "").slice(0, 2)}`;
}

/** Every field group is a small stack: label, control, hint. */
const GROUP = { "--gap": "var(--sp-4)" } as React.CSSProperties;

/**
 * Race parameters. Lives in the sticky left column on desktop and inside a
 * sheet on mobile, so the CTA sits at the foot of the panel, same pattern as
 * the "Ma semaine" generator rather than a button buried in a settings card.
 */
export function RaceSimForm({
  settings,
  onChange,
  onGenerate,
  submitLabel,
  className,
}: {
  settings: RaceSimSettings;
  onChange: (next: RaceSimSettings) => void;
  onGenerate: () => void;
  submitLabel: string;
  className?: string;
}) {
  const { t } = useTranslation("simulator");
  const pick = usePickLang();
  const uid = useId();
  const resolved = resolveSettings(settings);
  const { settings: userSettings } = useSettings();
  const unit = userSettings.unitSystem;

  // What the digits were read as, in words, with the pace it asks for. The
  // mask alone cannot say whether 3:30 is three hours or three minutes; this
  // line does, before the plan is generated from the wrong one.
  const reading =
    resolved.valid && resolved.targetSeconds !== null
      ? t("inputs.timeReading", {
          time: formatReadableTime(resolved.targetSeconds),
          pace: `${formatPaceDisplay(convertPace(resolved.targetSeconds / 60 / resolved.distanceKm, unit))}${getPaceUnit(unit)}`,
        })
      : null;

  const set = <K extends keyof RaceSimSettings>(
    key: K,
    value: RaceSimSettings[K],
  ) => onChange({ ...settings, [key]: value });

  const strategyOptions = (
    ["even", "negative", "positive"] as const
  ).map((value) => ({ value, label: t(`inputs.${value}`) }));

  return (
    <form
      className={cn("zn-stack", className)}
      style={{ "--gap": "var(--sp-10)" } as React.CSSProperties}
      onSubmit={(e) => {
        e.preventDefault();
        if (resolved.valid) onGenerate();
      }}
    >
      {/* Distance */}
      <div className="zn-stack" style={GROUP}>
        <FieldLabel>{t("inputs.distance")}</FieldLabel>
        <div className="zn-rs-form__choices">
          {RACE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => set("distance", opt.value)}
              aria-pressed={settings.distance === opt.value}
              className="zn-rs-choice"
            >
              {pick(opt, "label")}
            </button>
          ))}
          <button
            type="button"
            onClick={() => set("distance", "custom")}
            aria-pressed={settings.distance === "custom"}
            className="zn-rs-choice zn-rs-choice--wide"
          >
            {t("inputs.custom")}
          </button>
        </div>
        {settings.distance === "custom" && (
          <div className="zn-row" style={{ "--gap": "var(--sp-4)" } as React.CSSProperties}>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              autoFocus
              placeholder={t("inputs.unset")}
              aria-label={t("inputs.custom")}
              value={settings.customDistance}
              onChange={(e) => set("customDistance", decimalInput(e.target.value))}
              className="zn-rs-field zn-rs-field--mono zn-rs-field--short"
            />
            <span className="zn-rs-form__suffix">km</span>
          </div>
        )}
      </div>

      {/* Target time */}
      <div className="zn-stack" style={GROUP}>
        <label htmlFor={`${uid}-time`}>
          <FieldLabel>{t("inputs.targetTime")}</FieldLabel>
        </label>
        <ChronoInput
          id={`${uid}-time`}
          format="hms"
          placeholder={t("inputs.unset")}
          distanceKm={resolved.distanceKm}
          aria-invalid={resolved.timeError || undefined}
          aria-describedby={`${uid}-time-hint`}
          digits={settings.targetTime}
          onDigitsChange={(digits) => set("targetTime", digits)}
          className="zn-rs-field zn-rs-field--time"
        />
        <p
          id={`${uid}-time-hint`}
          className="zn-rs-form__hint"
          data-error={resolved.timeError || undefined}
        >
          {resolved.timeError
            ? t("inputs.timeInvalid")
            : (reading ?? t("inputs.timeHint"))}
        </p>
      </div>

      {/* Start time */}
      <div className="zn-stack" style={GROUP}>
        <label htmlFor={`${uid}-start`}>
          <FieldLabel>{t("inputs.startTime")}</FieldLabel>
        </label>
        <ChronoInput
          id={`${uid}-start`}
          format="hm"
          placeholder={t("inputs.unset")}
          aria-invalid={resolved.startError || undefined}
          aria-describedby={resolved.startError ? `${uid}-start-hint` : undefined}
          digits={settings.startTime}
          onDigitsChange={(digits) => set("startTime", digits)}
          className="zn-rs-field zn-rs-field--mono"
        />
        {resolved.startError && (
          <p id={`${uid}-start-hint`} className="zn-rs-form__hint" data-error>
            {t("inputs.startInvalid")}
          </p>
        )}
      </div>

      {/* Strategy */}
      <div className="zn-stack" style={GROUP}>
        <FieldLabel>{t("inputs.strategy")}</FieldLabel>
        <Segmented
          label={t("inputs.strategy")}
          value={settings.strategy}
          onChange={(value) => set("strategy", value)}
          options={strategyOptions}
        />
        <p className="zn-rs-form__hint">{t(`inputs.${settings.strategy}Desc`)}</p>
      </div>

      {/* Weight */}
      <div className="zn-stack" style={GROUP}>
        <label htmlFor={`${uid}-weight`}>
          <FieldLabel>{t("inputs.weight")}</FieldLabel>
        </label>
        <div className="zn-row" style={{ "--gap": "var(--sp-4)" } as React.CSSProperties}>
          <input
            id={`${uid}-weight`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder={t("inputs.unset")}
            value={settings.weight}
            onChange={(e) => set("weight", decimalInput(e.target.value))}
            className="zn-rs-field zn-rs-field--mono zn-rs-field--short"
          />
          <span className="zn-rs-form__suffix">{t("inputs.weightUnit")}</span>
        </div>
        <p className="zn-rs-form__hint">{t("inputs.weightHint")}</p>
      </div>

      <Button type="submit" disabled={!resolved.valid} className="zn-rs-form__submit">
        <Flag />
        {submitLabel}
      </Button>
    </form>
  );
}
