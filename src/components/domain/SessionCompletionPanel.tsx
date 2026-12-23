import type { CSSProperties } from "react";
import { useEffect, useId, useMemo, useState } from "react";
import { rpeColor } from "@/lib/sessionColors";
import { useTranslation } from "react-i18next";
import {
  Sheet,
  SheetContent,
} from "@/components/ui/sheet";
import { useHeld } from "@/components/ui/native-dialog";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { ChronoInput } from "@/components/ui/chrono-input";
import { durationToMinutes, minutesToDurationDigits } from "@/lib/durationFields";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { SKIP_REASONS, type PlanSession, type SkipReason } from "@/types/plan";
import type { SessionCompletionData } from "@/lib/planStorage";

interface SessionCompletionPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: PlanSession | null;
  weekNumber: number;
  sessionName: string;
  onSave: (data: SessionCompletionData) => void;
  anchorElement?: HTMLElement | null;
}

type Choice = "completed" | "modified" | "skipped";

function getDefaultRpe(sessionType: PlanSession["sessionType"] | undefined): number {
  switch (sessionType) {
    case "recovery":
      return 2;
    case "endurance":
    case "long_run":
      return 4;
    case "tempo":
    case "fartlek":
    case "hills":
    case "race_specific":
      return 6;
    case "threshold":
      return 7;
    case "vo2max":
    case "speed":
      return 9;
    default:
      return 5;
  }
}

// ── Shared form body ────────────────────────────────────────────────

interface CompletionFormProps {
  choice: Choice;
  setChoice: (c: Choice) => void;
  /** Digits at the h:mm mask, see `lib/durationFields.ts`. */
  durationMin: string;
  setDurationMin: (v: string) => void;
  distanceKm: string;
  setDistanceKm: (v: string) => void;
  /** The plan's own figures, shown read-only for As planned. */
  plannedDuration: string;
  plannedDistance: string;
  rpe: number;
  setRpe: (v: number) => void;
  skipReason: SkipReason | undefined;
  setSkipReason: (v: SkipReason | undefined) => void;
  note: string;
  setNote: (v: string) => void;
  weekNumber: number;
  sessionName: string;
  onCancel: () => void;
  onSubmit: () => void;
  compact?: boolean;
}

export function CompletionForm({
  choice,
  setChoice,
  durationMin,
  setDurationMin,
  distanceKm,
  setDistanceKm,
  plannedDuration,
  plannedDistance,
  rpe,
  setRpe,
  skipReason,
  setSkipReason,
  note,
  setNote,
  weekNumber,
  sessionName,
  onCancel,
  onSubmit,
  compact,
}: CompletionFormProps) {
  const { t } = useTranslation("plan");
  const whyId = useId();
  const planned = choice === "completed";
  const skipped = choice === "skipped";

  return (
    <div className="zn-pcomplete" data-compact={compact || undefined}>
      {/* Title + description */}
      <div className="zn-pcomplete__head" data-sheet-handle>
        <p className="zn-pcomplete__title">
          {t("sessionCompletion.sheetTitle")}
        </p>
        <p className="zn-pcomplete__sub">
          {t("calendar.weekPrefix")}{weekNumber}, {sessionName}
        </p>
      </div>

      <div className="zn-pcomplete__body">
        <Segmented<Choice>
          value={choice}
          onChange={setChoice}
          label={t("sessionCompletion.sheetTitle")}
          options={[
            { value: "completed", label: t("sessionCompletion.asPlanned") },
            { value: "modified", label: t("sessionCompletion.modified") },
            { value: "skipped", label: t("sessionCompletion.skipped") },
          ]}
        />

        {/* Both bodies are always laid out in the same grid cell, the one not
            in use hidden and inert: the box is as tall as the taller of the
            two whatever the status, so nothing under it moves (#296). */}
        <div className="zn-pcomplete__stack">
          <div className="zn-pcomplete__done" data-off={skipped || undefined} inert={skipped}>
            <div className="zn-pcomplete__actual" data-readonly={planned || undefined}>
              <label>
                <span className="zn-kicker zn-kicker--inline zn-plabel">
                  {t("sessionCompletion.actualDuration")}
                </span>
                <ChronoInput
                  format="hm"
                  digits={planned ? plannedDuration : durationMin}
                  onDigitsChange={setDurationMin}
                  readOnly={planned}
                  placeholder="h:mm"
                  className="zn-pfield"
                />
              </label>
              <label>
                <span className="zn-kicker zn-kicker--inline zn-plabel">
                  {t("sessionCompletion.actualDistance")}
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={0.1}
                  value={planned ? plannedDistance : distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                  readOnly={planned}
                  className="zn-pfield"
                />
              </label>
              <p className="zn-pcomplete__hint zn-pcomplete__stack">
                <span data-off={!planned || undefined}>{t("sessionCompletion.plannedValues")}</span>
                <span data-off={planned || undefined}>{t("sessionCompletion.actualValues")}</span>
              </p>
            </div>

            <div className="zn-prpe">
              <div className="zn-prpe__head">
                <span className="zn-kicker zn-kicker--inline">
                  {t("sessionCompletion.rpeLabel")}
                </span>
                <span className="zn-prpe__value">{rpe}/10</span>
              </div>
              <p className="zn-pcomplete__hint">{t("sessionCompletion.rpeHint")}</p>
              <div
                className="zn-prpe__scale"
                role="slider"
                aria-valuemin={1}
                aria-valuemax={10}
                aria-valuenow={rpe}
                aria-label="RPE"
              >
                {Array.from({ length: 10 }, (_, i) => {
                  const value = i + 1;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRpe(value)}
                      className="zn-prpe__step"
                      data-selected={rpe === value}
                    >
                      <span className="zn-prpe__track">
                        <span
                          className="zn-prpe__fill"
                          style={{
                            "--zn-rpe-h": `${value * 10}%`,
                            "--zn-rpe-fill": rpeColor(value),
                          } as CSSProperties}
                        />
                      </span>
                      <span className="zn-prpe__num">{value}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="zn-pcomplete__why" data-off={!skipped || undefined} inert={!skipped}>
            <span className="zn-kicker zn-kicker--inline" id={whyId}>
              {t("sessionCompletion.why")}
            </span>
            <div role="radiogroup" aria-labelledby={whyId} className="zn-pcomplete__reasons">
              {SKIP_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  role="radio"
                  aria-checked={skipReason === reason}
                  // A second tap takes the reason back: it stays optional.
                  onClick={() => setSkipReason(skipReason === reason ? undefined : reason)}
                  className="zn-chip"
                >
                  {t(`sessionCompletion.reasons.${reason}`)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Note */}
        <label className="zn-stack" style={{ "--gap": "var(--sp-3)" } as CSSProperties}>
          <span className="zn-kicker zn-kicker--inline">
            {t("sessionCompletion.noteLabel")}
          </span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 280))}
            rows={compact ? 1 : 2}
            placeholder={t("sessionCompletion.notePlaceholder")}
            className="zn-pfield"
          />
        </label>
      </div>

      <div className="zn-pcomplete__foot">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
        >
          {t("view.cancel")}
        </Button>
        <Button
          type="button"
          onClick={onSubmit}
        >
          {t("sessionCompletion.save")}
        </Button>
      </div>
    </div>
  );
}

// ── Main component ──────────────────────────────────────────────────

export function SessionCompletionPanel({
  open,
  onOpenChange,
  session: sessionProp,
  weekNumber: weekProp,
  sessionName: nameProp,
  onSave,
  anchorElement: anchorProp,
}: SessionCompletionPanelProps) {
  // Origine : le panneau repart avec son titre et son ancre d'ouverture.
  const panel = useHeld(open && sessionProp
    ? { session: sessionProp, weekNumber: weekProp, sessionName: nameProp, anchorElement: anchorProp }
    : null);
  const session = panel?.session;
  const anchorElement = panel?.anchorElement;
  const isMobile = useMediaQuery("(max-width: 767px)");

  const initialChoice: Choice = useMemo(() => {
    if (!session) return "completed";
    if (session.status === "modified") return "modified";
    if (session.status === "skipped") return "skipped";
    return "completed";
  }, [session]);

  const [choice, setChoice] = useState<Choice>(initialChoice);
  const [durationMin, setDurationMin] = useState<string>("");
  const [distanceKm, setDistanceKm] = useState<string>("");
  const [rpe, setRpe] = useState<number>(5);
  const [note, setNote] = useState<string>("");
  const [skipReason, setSkipReason] = useState<SkipReason | undefined>(undefined);

  // Reset state every time the panel is opened for a (potentially different) session
  useEffect(() => {
    if (!open || !session) return;
    setChoice(initialChoice);
    setDurationMin(
      minutesToDurationDigits(session.actualDurationMin ?? session.estimatedDurationMin ?? 0),
    );
    setDistanceKm(
      session.actualDistanceKm != null
        ? String(session.actualDistanceKm)
        : session.targetDistanceKm != null
          ? String(session.targetDistanceKm)
          : "",
    );
    setRpe(session.rpe ?? getDefaultRpe(session.sessionType));
    setNote(session.userNote ?? "");
    setSkipReason(session.skipReason);
  }, [open, session, initialChoice]);

  const anchorRef = useMemo(() => {
    if (!anchorElement) return undefined;
    return { current: anchorElement };
  }, [anchorElement]);

  if (!session || !panel) return null;

  const handleSubmit = () => {
    const nowIso = new Date().toISOString();

    if (choice === "skipped") {
      onSave({
        status: "skipped",
        completedAt: undefined,
        actualDurationMin: undefined,
        actualDistanceKm: undefined,
        rpe: undefined,
        userNote: note,
        skipReason,
      });
      return;
    }

    if (choice === "completed") {
      onSave({
        status: "completed",
        completedAt: nowIso,
        actualDurationMin: undefined,
        actualDistanceKm: undefined,
        rpe,
        userNote: note,
      });
      return;
    }

    // choice === "modified"
    const parsedDuration = durationToMinutes(durationMin) ?? Number.NaN;
    const parsedDistance = Number.parseFloat(distanceKm.replace(",", "."));
    onSave({
      status: "modified",
      completedAt: nowIso,
      actualDurationMin: Number.isFinite(parsedDuration) && parsedDuration >= 0 ? parsedDuration : undefined,
      actualDistanceKm: Number.isFinite(parsedDistance) && parsedDistance >= 0 ? parsedDistance : undefined,
      rpe,
      userNote: note,
    });
  };

  const formProps = {
    choice,
    setChoice,
    durationMin,
    setDurationMin,
    distanceKm,
    setDistanceKm,
    rpe,
    plannedDuration: minutesToDurationDigits(session.estimatedDurationMin ?? 0),
    plannedDistance: session.targetDistanceKm != null ? String(session.targetDistanceKm) : "",
    setRpe,
    skipReason,
    setSkipReason,
    note,
    setNote,
    weekNumber: panel.weekNumber,
    sessionName: panel.sessionName,
    onCancel: () => onOpenChange(false),
    onSubmit: handleSubmit,
  };

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" stable>
          <CompletionForm {...formProps} />
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop/tablet: Popover anchored to the checkbox
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor virtualRef={anchorRef} />
      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        className="zn-pcomplete-pop"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <CompletionForm {...formProps} compact />
      </PopoverContent>
    </Popover>
  );
}
