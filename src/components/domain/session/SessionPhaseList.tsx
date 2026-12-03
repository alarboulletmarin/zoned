import { useTranslation } from "react-i18next";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import { useLocalize, FallbackRow } from "@/components/domain/translate";
import { stepTarget } from "@/lib/sessionFacts";
import { PHASES, stepSize } from "@/lib/sessionSteps";
import { stripLeadingDuration } from "@/lib/stepLabel";
import { flattenWorkoutSegments, getWorkoutPhaseSteps } from "@/lib/workoutStructure";
import type { WorkoutStep, WorkoutStepSegment, WorkoutTemplate, ZoneRange } from "@/types";
import { ZoneChip } from "./ZoneChip";

interface StepContext {
  userZones?: ZoneRange[];
  /** Les zones portent des allures, et la séance se court : on les écrit. */
  paces: boolean;
  /** Une séance de course sans zones enregistrées : on dit ce qu'il manque. */
  hint: boolean;
  /** Le chemin de l'étape ou du compteur choisi. */
  selected: string | null;
  isLit: (path: string) => boolean;
  onPick: (path: string) => void;
}

/**
 * La vue Visuel : les phases de la séance en UNE liste, dans un seul cadre,
 * à toutes les largeurs, les répétitions imbriquées sous leur crochet et
 * jamais dépliées.
 *
 * Chaque étape et chaque compteur est un bouton qui éclaire ses blocs dans le
 * profil (chemins de `lib/sessionSteps.ts`). Une étape est une ligne de trois
 * colonnes : la puce de zone, le libellé avec sa cible dessous, la durée. Le
 * libellé perd la durée qu'il répète (`stripLeadingDuration`). Sans zones, la
 * ligne de cible dit Allure · VMA requise.
 */
export function SessionPhaseList({
  workout,
  userZones,
  selected,
  isLit,
  onPick,
}: { workout: WorkoutTemplate } & Pick<StepContext, "userZones" | "selected" | "isLit" | "onPick">) {
  const { t } = useTranslation("session");
  const running = (workout.discipline ?? "running") === "running";
  const hasZones = (userZones?.length ?? 0) > 0;
  const ctx: StepContext = {
    userZones,
    paces: running,
    hint: running && !hasZones,
    selected,
    isLit,
    onPick,
  };

  const segments = flattenWorkoutSegments(workout);
  const phases = PHASES.map((key) => ({
    key,
    steps: getWorkoutPhaseSteps(workout, key),
    seconds: segments.filter((s) => s.phase === key).reduce((sum, s) => sum + s.durationSec, 0),
  })).filter((phase) => phase.steps.length > 0);

  return (
    <ol className="zn-plist">
      {phases.map((phase) => (
        <li key={phase.key} className="zn-plist__phase">
          <div className="zn-plist__head">
            <h3 className="zn-plist__title">{t(`structure.${phase.key}`)}</h3>
            {/* A phase of one block would say its duration twice, on its
                title and on its only step: the step keeps it. */}
            {phase.seconds > 0 && !(phase.steps.length === 1 && phase.steps[0].kind === "segment") && (
              <span className="zn-plist__dur">{formatDurationMinutes(phase.seconds / 60)}</span>
            )}
          </div>
          <Steps steps={phase.steps} path={phase.key} ctx={ctx} />
        </li>
      ))}
    </ol>
  );
}

function Steps({
  steps,
  path,
  ctx,
  inSets = false,
}: {
  steps: WorkoutStep[];
  path: string;
  ctx: StepContext;
  inSets?: boolean;
}) {
  const { t } = useTranslation("session");
  return (
    <>
      {steps.map((step, index) => {
        const own = `${path}.${index}`;
        if (step.kind === "segment") return <StepRow key={own} step={step} path={own} ctx={ctx} />;
        const unit = step.unit ?? "reps";
        const perSet = unit === "reps" && inSets;
        const name = t(`page.repeatName.${unit}`, { count: step.count });
        return (
          <div key={own} className="zn-plist__repeat">
            <button
              type="button"
              className="zn-plist__counter"
              aria-pressed={ctx.selected === own}
              aria-label={perSet ? `${name} ${t("page.counterLabel.perSet")}` : name}
              onClick={() => ctx.onPick(own)}
            >
              <span className="zn-plist__count">{t("page.repeat", { count: step.count })}</span>
              <span className="zn-plist__unit">
                {t(`page.counterLabel.${perSet ? "perSet" : unit}`, { count: step.count })}
              </span>
            </button>
            <Steps steps={step.steps} path={`${own}.s`} ctx={ctx} inSets={inSets || unit === "sets"} />
            {/* Un seul tour n'a pas d'entre-deux. */}
            {step.count > 1 && step.between && step.between.length > 0 && (
              <>
                {unit !== "reps" && <span className="zn-plist__between">{t(`structure.between.${unit}`)}</span>}
                <Steps steps={step.between} path={`${own}.b`} ctx={ctx} inSets={inSets || unit === "sets"} />
              </>
            )}
          </div>
        );
      })}
    </>
  );
}

function StepRow({ step, path, ctx }: { step: WorkoutStepSegment; path: string; ctx: StepContext }) {
  const { t } = useTranslation("session");
  const localize = useLocalize();
  const description = localize.text(step, "description", { kind: "step" });
  const label = stripLeadingDuration(description.value, step.durationSec);
  const target = stepTarget(step.zone, ctx.userZones, { paces: ctx.paces });
  const extra =
    step.elevationGainM != null && step.elevationGainM > 0 ? `+${step.elevationGainM} m D+` : null;
  const sub = [target ?? (ctx.hint && step.zone ? t("page.paceNeeded") : null), extra]
    .filter(Boolean)
    .join(" · ");
  const size = stepSize(step);

  return (
    <FallbackRow mark={description.mark} fill>
    <button
      type="button"
      className="zn-plist__step"
      data-recovery={step.role === "recovery" || undefined}
      data-lit={ctx.isLit(path) || undefined}
      aria-pressed={ctx.selected === path}
      onClick={() => ctx.onPick(path)}
    >
      <ZoneChip zone={step.zone} />
      <span className="zn-plist__label">
        <span className="zn-plist__name" lang={description.lang}>{label}</span>
        {sub && (
          <span className="zn-plist__target" data-missing={!target || undefined}>
            {sub}
          </span>
        )}
      </span>
      {size && <span className="zn-plist__size">{size}</span>}
    </button>
    </FallbackRow>
  );
}
