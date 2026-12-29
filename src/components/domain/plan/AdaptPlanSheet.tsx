import { useEffect, useId, useRef, useState, type FunctionComponent } from "react";
import { useTranslation } from "react-i18next";
import { Activity, ArrowRight, Calendar, CalendarOff, ChevronLeft, HeartPulse, Moon, Plus, Trash2, TrendingUp, type IconProps } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/date-input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { formatChangeDate, PlanChangeList } from "./PlanChangeList";
import { formatDate, formatDateMedium } from "@/lib/i18n-utils";
import { addDaysToDate, isoDateOnly } from "@/lib/planDates";
import { getPlan, undoLastChange, withUndoSnapshot } from "@/lib/planStorage";
import {
  applyAdaptation,
  eachDay,
  HOLIDAY_MODES,
  proposeAdaptation,
  REST_KINDS,
  suggestReason,
  type AdaptProposal,
  type AdaptReason,
  type AdaptRequest,
  type HolidayMode,
  type RestKind,
} from "@/lib/planGenerator/adaptPlan";
import type { TrainingPlan, Unavailability, UnavailabilityReason } from "@/types/plan";

interface Props {
  plan: TrainingPlan;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The stored plan changed: reload it. */
  onChanged: () => void;
}

/** Adapt my plan: a reason, its details, then what would change before anything does. */
export function AdaptPlanSheet({ open, onOpenChange, ...props }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" stable className="zn-addsheet zn-adapt">
        {/* Mounted with the sheet content, so every opening starts over. */}
        <AdaptSteps {...props} close={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}

const REASONS: [AdaptReason, FunctionComponent<IconProps>][] = [
  ["holiday", Calendar],
  ["unavailable", CalendarOff],
  ["rest", Moon],
  ["too_easy", TrendingUp],
  ["too_hard", HeartPulse],
];

const LABELS: Record<AdaptReason, Record<"fr" | "en" | "it" | "de" | "es", string>> = {
  holiday: { fr: "Plan adapté : vacances", en: "Plan adapted: holidays", it: "Piano adattato: vacanze", de: "Plan angepasst: Urlaub", es: "Plan adaptado: vacaciones" },
  unavailable: { fr: "Plan adapté : indisponibilité", en: "Plan adapted: unavailability", it: "Piano adattato: indisponibilità", de: "Plan angepasst: verhindert", es: "Plan adaptado: indisponibilidad" },
  rest: { fr: "Plan adapté : repos", en: "Plan adapted: rest", it: "Piano adattato: riposo", de: "Plan angepasst: Erholung", es: "Plan adaptado: descanso" },
  too_easy: { fr: "Plan adapté : trop facile", en: "Plan adapted: too easy", it: "Piano adattato: troppo facile", de: "Plan angepasst: zu leicht", es: "Plan adaptado: demasiado fácil" },
  too_hard: { fr: "Plan adapté : trop dur", en: "Plan adapted: too hard", it: "Piano adattato: troppo duro", de: "Plan angepasst: zu hart", es: "Plan adaptado: demasiado duro" },
};

const OFF_REASONS: Record<UnavailabilityReason, string> = {
  travel: "unavailability.reasonTravel",
  injury: "unavailability.reasonInjury",
  work: "unavailability.reasonWork",
  weather: "unavailability.reasonWeather",
  other: "unavailability.reasonOther",
};

/** Consecutive days sharing a reason and a note. */
function groupDays(days: Unavailability[]) {
  const groups: (Unavailability & { to: string })[] = [];
  for (const day of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    const last = groups.at(-1);
    if (last && addDaysToDate(last.to, 1) === day.date && last.reason === day.reason && last.note === day.note) last.to = day.date;
    else groups.push({ ...day, to: day.date });
  }
  return groups;
}

interface Preview {
  request: AdaptRequest;
  today: string;
  proposal: AdaptProposal;
  stale?: boolean;
}

function AdaptSteps({ plan, onChanged, close }: Pick<Props, "plan" | "onChanged"> & { close: () => void }) {
  const { t } = useTranslation("plan");
  const [today] = useState(() => isoDateOnly(new Date()));
  const [suggestion] = useState(() => suggestReason(plan, today));

  const [step, setStep] = useState<"reason" | "details" | "preview">("reason");
  const [reason, setReason] = useState<AdaptReason | null>(null);
  const [holiday, setHoliday] = useState({ from: today, to: "", mode: "none" as HolidayMode });
  const [rest, setRest] = useState({ from: today, to: "", kind: suggestion?.kind ?? ("fatigue" as RestKind) });
  const [since, setSince] = useState<1 | 2>(1);
  const [days, setDays] = useState<Unavailability[]>(() => plan.config.unavailabilities ?? []);
  const [entry, setEntry] = useState({ from: "", to: "", reason: "" as UnavailabilityReason | "", note: "" });
  const [preview, setPreview] = useState<Preview | null>(null);

  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (step === "preview") heading.current?.focus();
  }, [step, preview]);

  /** The list with what the form holds, added or not. */
  const withEntry = (): Unavailability[] => {
    if (!entry.from) return days;
    const known = new Set(days.map((d) => d.date));
    const note = entry.note.trim();
    const added = eachDay({ from: entry.from, to: entry.to >= entry.from ? entry.to : entry.from })
      .filter((date) => !known.has(date))
      .map((date): Unavailability => ({ date, ...(entry.reason && { reason: entry.reason }), ...(note && { note }) }));
    return [...days, ...added].sort((a, b) => a.date.localeCompare(b.date));
  };

  const addEntry = () => {
    setDays(withEntry());
    setEntry({ from: "", to: "", reason: "", note: "" });
  };

  const range = reason === "holiday" ? holiday : rest;
  const ready = (reason !== "holiday" && reason !== "rest") || (range.from !== "" && range.to >= range.from);

  const propose = (request: AdaptRequest, stale?: boolean): boolean => {
    const current = getPlan(plan.id);
    if (!current) {
      toast.failure(t("errors.planSaveFailed"), "notFound");
      return false;
    }
    const now = isoDateOnly(new Date());
    setPreview({ request, today: now, proposal: proposeAdaptation(current, request, now), stale });
    return true;
  };

  const showPreview = () => {
    if (!reason || !ready) return;
    let request: AdaptRequest;
    if (reason === "holiday") request = { reason, ...holiday };
    else if (reason === "rest") request = { reason, ...rest };
    else if (reason === "unavailable") {
      request = { reason, days: withEntry() };
      addEntry();
    } else request = { reason, weeks: since };
    if (propose(request)) setStep("preview");
  };

  const apply = () => {
    if (!preview) return;
    const { request, proposal } = preview;
    const label = LABELS[request.reason];
    let stale = false;
    const ok = withUndoSnapshot(
      plan.id,
      "adaptation",
      label.fr,
      label.en,
      (mutable) => {
        stale = !applyAdaptation(mutable, request, proposal, preview.today);
        if (stale) throw new Error("stale preview");
        return proposal.changes;
      },
      { labelIt: label.it, labelDe: label.de, labelEs: label.es },
    );
    if (stale) {
      // The plan changed since, in another tab: show what holds now.
      toast.info(t("adaptPlan.stale"));
      onChanged();
      propose(request, true);
      return;
    }
    if (!ok) {
      toast.failure(t("errors.planSaveFailed"));
      return;
    }
    close();
    onChanged();
    toast.success(t("adaptation.applied"), {
      action: {
        label: t("adaptation.undo"),
        onClick: () => {
          if (undoLastChange(plan.id)) {
            onChanged();
            toast.info(t("adaptation.undone"));
          }
        },
      },
    });
  };

  const header = (
    <SheetHeader>
      <SheetTitle>{t("adaptPlan.title")}</SheetTitle>
      <SheetDescription>{t("adaptPlan.help")}</SheetDescription>
    </SheetHeader>
  );

  if (step === "reason") {
    return (
      <>
        {header}
        <ul className="zn-addsheet__list">
          {REASONS.map(([id, Icon]) => (
            <li key={id}>
              <button
                type="button"
                className="zn-addsheet__row"
                autoFocus={reason === id}
                onClick={() => {
                  setReason(id);
                  setStep("details");
                }}
              >
                <span className="zn-addsheet__icon">
                  <Icon size={20} />
                </span>
                <span className="zn-addsheet__text">
                  <span className="zn-addsheet__title">{t(`adaptPlan.reason.${id}.title`)}</span>
                  <span className="zn-addsheet__help">{t(`adaptPlan.reason.${id}.help`)}</span>
                  {suggestion?.reason === id && <span className="zn-adapt__suggested">{t("adaptPlan.suggested")}</span>}
                </span>
                <ArrowRight size={16} />
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }

  const back = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="zn-addsheet__back"
      onClick={() => setStep(step === "preview" ? "details" : "reason")}
      autoFocus
    >
      <ChevronLeft size={16} />
      {t("adaptPlan.back")}
    </Button>
  );

  if (step === "details" && reason) {
    return (
      <>
        {header}
        {back}
        <form
          className="zn-adapt__form"
          onSubmit={(e) => {
            e.preventDefault();
            showPreview();
          }}
        >
          <h3 className="zn-adapt__heading">{t(`adaptPlan.reason.${reason}.title`)}</h3>

          {reason === "holiday" && (
            <>
              <DateRangeFields value={holiday} onChange={(next) => setHoliday({ ...holiday, ...next })} />
              <Choices
                legend={t("adaptPlan.holiday.question")}
                options={HOLIDAY_MODES}
                value={holiday.mode}
                onChange={(mode) => setHoliday({ ...holiday, mode })}
                labelOf={(mode) => t(`adaptPlan.holiday.${mode}`)}
                helpOf={(mode) => t(`adaptPlan.holiday.${mode}Help`)}
              />
            </>
          )}

          {reason === "rest" && (
            <>
              <Choices
                legend={t("adaptPlan.rest.question")}
                options={REST_KINDS}
                value={rest.kind}
                onChange={(kind) => setRest({ ...rest, kind })}
                labelOf={(kind) => t(`adaptPlan.rest.${kind}`)}
                helpOf={(kind) => t(`adaptPlan.rest.${kind}Help`)}
              />
              <DateRangeFields value={rest} onChange={(next) => setRest({ ...rest, ...next })} />
              {rest.kind !== "fatigue" && <p className="zn-adapt__note">{t(rest.kind === "pain" ? "adaptPlan.rest.carePain" : "adaptPlan.rest.care")}</p>}
            </>
          )}

          {(reason === "too_easy" || reason === "too_hard") && (
            <Choices
              legend={t("adaptPlan.since.question")}
              options={[1, 2] as const}
              value={since}
              onChange={setSince}
              labelOf={(n) => t(`adaptPlan.since.${n}`)}
            />
          )}

          {reason === "unavailable" && (
            <>
              <DaysOff days={days} onRemove={(from, to) => setDays(days.filter((d) => d.date < from || d.date > to))} />
              <fieldset className="zn-adapt__set zn-adapt__add">
                <legend>{t("unavailability.addTitle")}</legend>
                <DateRangeFields
                  value={entry}
                  // The end follows the start until it is set past it.
                  onChange={(next) => setEntry({ ...entry, ...next, ...(next.from && (!entry.to || next.from > entry.to) && { to: next.from }) })}
                />
                <label className="zn-adapt__field">
                  <span className="zn-kicker zn-kicker--inline">{t("unavailability.reason")}</span>
                  <select
                    className="zn-pfield"
                    value={entry.reason}
                    onChange={(e) => setEntry({ ...entry, reason: e.target.value as UnavailabilityReason | "" })}
                  >
                    <option value="">-</option>
                    {Object.entries(OFF_REASONS).map(([id, key]) => (
                      <option key={id} value={id}>
                        {t(key)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="zn-adapt__field">
                  <span className="zn-kicker zn-kicker--inline">{t("unavailability.note")}</span>
                  <input className="zn-pfield" value={entry.note} onChange={(e) => setEntry({ ...entry, note: e.target.value })} />
                </label>
                <Button type="button" variant="outline" size="sm" disabled={!entry.from} onClick={addEntry}>
                  <Plus size={16} />
                  {t("unavailability.add")}
                </Button>
              </fieldset>
            </>
          )}

          <div className="zn-adapt__actions">
            <Button type="submit" disabled={!ready}>
              {t("adaptPlan.preview")}
            </Button>
          </div>
        </form>
      </>
    );
  }

  if (!preview) return null;
  const { proposal, request } = preview;
  const count = proposal.changes.length;
  const raceDate = plan.config.raceDate?.split("T")[0];
  const empty = proposal.daysOffChanged ? "datesOnly" : request.reason === "too_easy" ? "noneEasy" : request.reason === "too_hard" ? "noneHard" : "none";

  return (
    <>
      {header}
      {back}
      {preview.stale && <p className="zn-adapt__note">{t("adaptPlan.stale")}</p>}
      <h3 className="zn-adapt__heading" tabIndex={-1} ref={heading} aria-live="polite">
        {count > 0 ? t("adaptPlan.change.count", { count }) : t(`adaptPlan.change.${empty}`)}
      </h3>
      {count > 0 && <PlanChangeList plan={plan} changes={proposal.changes} />}
      {proposal.returns.map((r) => (
        <p key={r.from} className="zn-adapt__note">
          <Activity size={16} />
          {t("adaptPlan.change.return", { from: formatChangeDate(r.from), to: formatChangeDate(r.to) })}
        </p>
      ))}
      {count > 0 && raceDate && <p className="zn-adapt__note">{t("adaptPlan.change.race", { date: formatDateMedium(raceDate) })}</p>}
      {proposal.goalAtRisk && <p className="zn-adapt__note">{t("adaptPlan.change.goalAtRisk")}</p>}
      {proposal.raceWeekKept && <p className="zn-adapt__note">{t("adaptPlan.change.raceWeekKept")}</p>}
      {count > 0 && <p className="zn-adapt__note">{t("adaptPlan.change.undoable")}</p>}
      <div className="zn-adapt__actions">
        <Button type="button" variant="outline" onClick={close}>
          {t("adaptPlan.keep")}
        </Button>
        {(count > 0 || proposal.daysOffChanged) && (
          <Button type="button" onClick={apply}>
            {t("adaptPlan.apply")}
          </Button>
        )}
      </div>
    </>
  );
}

function DateRangeFields({
  value,
  onChange,
}: {
  value: { from: string; to: string };
  onChange: (next: { from?: string; to?: string }) => void;
}) {
  const { t } = useTranslation("plan");
  const id = useId();
  // Not wrapping labels: on a phone DateInput renders its calendar sheet beside
  // the button, and a tap in that sheet would click the button again.
  return (
    <div className="zn-adapt__pair">
      <div className="zn-adapt__field">
        <label htmlFor={`${id}from`} className="zn-kicker zn-kicker--inline">{t("unavailability.from")}</label>
        <DateInput id={`${id}from`} value={value.from} onChange={(e) => onChange({ from: e.target.value })} />
      </div>
      <div className="zn-adapt__field">
        <label htmlFor={`${id}to`} className="zn-kicker zn-kicker--inline">{t("unavailability.to")}</label>
        <DateInput id={`${id}to`} value={value.to} min={value.from || undefined} onChange={(e) => onChange({ to: e.target.value })} />
      </div>
    </div>
  );
}

function Choices<T extends string | number>({
  legend,
  options,
  value,
  onChange,
  labelOf,
  helpOf,
}: {
  legend: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labelOf: (value: T) => string;
  helpOf?: (value: T) => string;
}) {
  return (
    <fieldset className="zn-adapt__set">
      <legend>{legend}</legend>
      {options.map((option) => (
        <label key={option} className="zn-adapt__option">
          <input type="radio" name={legend} checked={value === option} onChange={() => onChange(option)} />
          <span className="zn-addsheet__text">
            <span>{labelOf(option)}</span>
            {helpOf && <span className="zn-addsheet__help">{helpOf(option)}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function DaysOff({ days, onRemove }: { days: Unavailability[]; onRemove: (from: string, to: string) => void }) {
  const { t } = useTranslation("plan");
  const thisYear = String(new Date().getFullYear());
  const short = (date: string) =>
    formatDate(date, { day: "numeric", month: "short", year: date.startsWith(thisYear) ? undefined : "numeric" });

  if (days.length === 0) return <p className="zn-adapt__note">{t("unavailability.empty")}</p>;

  return (
    <div>
      <p className="zn-kicker zn-kicker--xs">{t("adaptPlan.daysOff.list")}</p>
      <ul className="zn-addsheet__list">
        {groupDays(days).map((group) => {
          const dates = group.date === group.to ? short(group.date) : `${short(group.date)} - ${short(group.to)}`;
          return (
            <li key={group.date} className="zn-adapt__off">
              <span className="zn-addsheet__text">
                <span>{dates}</span>
                {(group.reason || group.note) && (
                  <span className="zn-addsheet__help">
                    {group.reason && <span>{t(OFF_REASONS[group.reason])}</span>}
                    {group.note && <span className="zn-adapt__offnote">{group.note}</span>}
                  </span>
                )}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => onRemove(group.date, group.to)}
                aria-label={t("adaptPlan.daysOff.remove", { dates })}
              >
                <Trash2 size={16} />
              </Button>
            </li>
          );
        })}
      </ul>
      <p className="zn-adapt__note">{t("adaptPlan.daysOff.removeNote")}</p>
    </div>
  );
}
