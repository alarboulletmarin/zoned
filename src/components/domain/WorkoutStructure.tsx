import type { SupportedLanguage } from "@/i18n/languages";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";
import { Download, Loader2 } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { exportToPNG } from "@/lib/export/png";
import type { ShareMethod } from "@/lib/export/share";
import { ZoneBadge } from "./ZoneBadge";
import { PhaseCard } from "./PhaseCard";
import { cn } from "@/lib/utils";
import type { WorkoutTemplate, WorkoutStep, WorkoutStepRepeat, WorkoutStepSegment, ZoneRange, ZoneSpan } from "@/types";
import { getWorkoutDiscipline, parseZoneSpan } from "@/types";
import { formatPace } from "@/lib/zones";
import { GlossaryLinkedText } from "@/components/domain/GlossaryLinkedText";
import { useLanguage, getLanguage } from "@/lib/i18n-utils";
import { useLocalize, FallbackRow } from "@/components/domain/translate";
import { getWorkoutPhaseSteps, summarizeWorkoutSteps } from "@/lib/workoutStructure";
import { formatDurationMinutes, transformSessionBlocks } from "@/components/visualization/transforms";
import { ZoneBar, type ZoneBarBlock } from "@/components/visualization/ZoneBar";
import { ZoneScale } from "@/components/visualization/ZoneScale";
import type { BlockType, ZoneNumber } from "@/components/visualization/types";
import type { Translate } from "@/i18n/types";

interface WorkoutStructureProps {
  workout: WorkoutTemplate;
  userZones?: ZoneRange[];
  className?: string;
  /**
   * Affiche l'action qui enregistre les cartes de phases en image.
   *
   * C'est le bloc que les gens photographient a l'ecran pour l'emporter a
   * l'entrainement ou l'envoyer a quelqu'un : le PNG de seance existant rend
   * la carte entiere, titre, frise et repartition comprises, et non ce
   * decoupage pas a pas. La capture prend le bloc VIVANT, celui qui est sous
   * les yeux, donc l'image montre exactement ce que la page montre, allures
   * personnalisees comprises.
   */
  exportable?: boolean;
}

/** Les trois phases d'une seance, dans l'ordre ou elles se courent. */
type PhaseKey = "warmup" | "main" | "cooldown";

interface StepItemProps {
  step: WorkoutStep;
  depth: number;
  userZones?: ZoneRange[];
  t: Translate;
  lang: SupportedLanguage;
}

export function WorkoutStructure({ workout, userZones, className, exportable }: WorkoutStructureProps) {
  const { t } = useTranslation("session");
  const { t: tCommon } = useTranslation("common");
  const lang = useLanguage();
  const sheetRef = useRef<HTMLDivElement>(null);
  const phaseCardRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [phaseToExport, setPhaseToExport] = useState<PhaseKey | null>(null);

  // Personalized paces (min/km) only make sense for running. Strip them for
  // cycling and swimming so the personalised footer falls back to HR alone
  // until discipline-specific zone systems (FTP, CSS) are wired in.
  const discipline = getWorkoutDiscipline(workout);
  const effectiveUserZones =
    discipline === "running"
      ? userZones
      : userZones?.map(({ paceMinPerKm: _paceMin, paceMaxPerKm: _paceMax, ...rest }) => rest);

  // The segments the timeline already computes, reused to draw each phase its
  // own profile. No new flattening logic: this is the same call `ZoneBar`'s
  // own `toZoneBarBlocks` makes, only kept split by phase.
  const { segments } = transformSessionBlocks(workout);

  // The zones this session actually paints, warm-up and cool-down included.
  // Read off the segments rather than lib/landing-stats' getWorkoutZones,
  // which only walks the main set: a tempo session would then have named Z3
  // under a chart that also draws its Z1 warm-up.
  const paintedZones = [
    ...new Set(
      segments
        .map((segment) => segment.zoneNumber)
        .filter((zone): zone is ZoneNumber => zone != null),
    ),
  ].sort((a, b) => a - b);

  const phases = [
    {
      key: "warmup" as const,
      label: t("structure.warmup"),
      steps: getWorkoutPhaseSteps(workout, "warmup"),
      summary: summarizeWorkoutSteps(getWorkoutPhaseSteps(workout, "warmup"), getLanguage()),
    },
    {
      key: "main" as const,
      label: t("structure.main"),
      steps: getWorkoutPhaseSteps(workout, "main"),
      summary: summarizeWorkoutSteps(getWorkoutPhaseSteps(workout, "main"), getLanguage()),
    },
    {
      key: "cooldown" as const,
      label: t("structure.cooldown"),
      steps: getWorkoutPhaseSteps(workout, "cooldown"),
      summary: summarizeWorkoutSteps(getWorkoutPhaseSteps(workout, "cooldown"), getLanguage()),
    },
  ].filter((phase) => phase.steps.length > 0);

  /**
   * Ce que l'image est devenue. Sur un telephone elle part dans la feuille de
   * partage, d'ou l'utilisateur l'enregistre ou l'envoie ; le mot du succes
   * n'est donc pas le meme que pour un fichier pose dans un dossier.
   */
  const reportExport = (method: ShareMethod, toastId: string | number) => {
    toast.success(
      tCommon(method === "native" ? "export.success.imageShared" : "export.success.image"),
      { id: toastId },
    );
  };

  /** Une feuille de partage refermee sans rien choisir n'est pas un echec :
      `toast.failure` le sait, et dit la cause pour tout le reste. */
  const reportExportFailure = (error: unknown, toastId: string | number) => {
    toast.failure(tCommon("export.error.image"), error, { id: toastId });
  };

  /** Le bloc entier, tel qu'il est a l'ecran, ses trois cartes cote a cote. */
  const handleExportAll = async () => {
    setIsExporting(true);
    const toastId = toast.loading(tCommon("export.loading.image", tCommon("export.title")));
    try {
      const { method } = await exportToPNG(sheetRef, `${workout.id}-structure`, { padding: 24 });
      reportExport(method, toastId);
    } catch (error) {
      reportExportFailure(error, toastId);
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * Une phase seule, en portrait.
   *
   * Celle-la ne peut pas photographier la page : a l'ecran large une carte de
   * phase est une colonne d'un tiers, et la meme carte prise depuis un
   * telephone serait une autre image. Elle rend donc une COPIE hors ecran a
   * largeur fixe, avec la presentation etroite (pastilles sans libelle, pas de
   * frise de 96px), pour que l'image soit la meme quel que soit l'ecran d'ou
   * on la demande. C'est le geste que `ExportMenu` fait deja pour la carte de
   * seance, a ceci pres qu'ici la copie est le composant de la page lui-meme.
   */
  const handleExportPhase = async (key: PhaseKey) => {
    setIsExporting(true);
    setPhaseToExport(key);
    const toastId = toast.loading(tCommon("export.loading.image", tCommon("export.title")));

    // Un cadre pour que React pose la copie, puis de quoi laisser les polices
    // et les SVG se peindre dedans.
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => setTimeout(resolve, 100));

    try {
      if (!phaseCardRef.current) throw new Error("Phase card not rendered");
      const { method } = await exportToPNG(phaseCardRef.current, `${workout.id}-structure-${key}`, {
        padding: 24,
      });
      reportExport(method, toastId);
    } catch (error) {
      reportExportFailure(error, toastId);
    } finally {
      setPhaseToExport(null);
      setIsExporting(false);
    }
  };

  /** Une carte de phase. Rendue dans la grille de la page, et dans la copie. */
  const renderPhaseCard = (phase: (typeof phases)[number]) => {
    const profile = phaseProfile(segments, phase.key);
    const minutes = segments
      .filter((segment) => segment.type === phase.key)
      .reduce((sum, segment) => sum + segment.durationMin, 0);

    return (
      <PhaseCard
        key={phase.key}
        className="zn-phase"
        label={phase.label}
        summary={shouldShowPhaseSummary(phase.steps) ? phase.summary : null}
        meta={
          profile.length > 0 ? (
            <span className="zn-phase__profile">
              <ZoneBar blocks={profile} condense height={18} className="zn-phase__bar" />
              {formatDurationMinutes(minutes)}
            </span>
          ) : null
        }
      >
        {phase.steps.map((step, index) => (
          <StepItem key={`${phase.key}-${index}`} step={step} depth={0} userZones={effectiveUserZones} t={t} lang={lang} />
        ))}
      </PhaseCard>
    );
  };

  const exportedPhase = phases.find((phase) => phase.key === phaseToExport);

  return (
    <>
      <div ref={sheetRef} className={cn("zn-structure", className)}>
        {/* The ramp orders the zones but does not name them, so the surface that
            paints them shows the legend once, above the phases, and only for the
            zones this session actually touches. */}
        <ZoneScale className="zn-structure__legend" zones={paintedZones} />

        {phases.map(renderPhaseCard)}
      </div>

      {/* Sous le bloc, comme le tableau de splits pose la sienne sous la
          table : l'action suit ce qu'elle enregistre. Elle ouvre un menu
          parce qu'il y a deux images a vouloir, le bloc entier pour garder la
          seance, et une phase seule, en portrait, pour l'envoyer. */}
      {exportable && (
        <div className="zn-structure__actions">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" disabled={isExporting}>
                {isExporting ? <Loader2 className="zn-spin" /> : <Download />}
                {t("screen.structureDownload")}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={handleExportAll}>
                {t("screen.structureDownloadAll")}
              </DropdownMenuItem>
              {phases.map((phase) => (
                <DropdownMenuItem key={phase.key} onClick={() => handleExportPhase(phase.key)}>
                  {phase.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      {/* La copie hors ecran d'une phase seule. Largeur fixe et presentation
          etroite : l'image ne depend pas de l'ecran d'ou on la demande. */}
      {exportedPhase && (
        <div className="zn-structure__offscreen" aria-hidden>
          <div ref={phaseCardRef} className="zn-structure zn-structure--narrow zn-structure--sheet">
            {renderPhaseCard(exportedPhase)}
          </div>
        </div>
      )}
    </>
  );
}

/** One phase's blocks for the ZoneBar. `zone: 0` is recovery, not a zone. */
function phaseProfile(
  segments: ReturnType<typeof transformSessionBlocks>["segments"],
  phase: BlockType,
): ZoneBarBlock[] {
  return segments
    .filter((segment) => segment.type === phase)
    .map((segment) => ({
      seconds: Math.round(segment.durationMin * 60),
      zone: segment.isRecovery || segment.zoneNumber == null ? 0 : segment.zoneNumber,
    }));
}

/**
 * Heart-rate and pace targets for a zone spec.
 *
 * A range spec spans its whole width: `Z1-Z2` must read from the bottom of Z1
 * to the top of Z2, not just Z2's numbers under a badge that says Z1-Z2.
 */
function formatPersonalizedZone(span: ZoneSpan, userZones: ZoneRange[]): string | null {
  const low = userZones.find((zone) => zone.zone === span.min);
  const high = userZones.find((zone) => zone.zone === span.max);
  if (!low || !high) return null;

  const parts: string[] = [];
  if (low.hrMin && high.hrMax) {
    parts.push(`${low.hrMin}-${high.hrMax} bpm`);
  }
  // Pace runs the other way: the slowest pace belongs to the easiest zone.
  if (high.paceMinPerKm && low.paceMaxPerKm) {
    parts.push(`${formatPace(high.paceMinPerKm)}-${formatPace(low.paceMaxPerKm)}/km`);
  }

  return parts.length > 0 ? parts.join(", ") : null;
}

function hasNestedRepeat(steps: WorkoutStep[]): boolean {
  return steps.some((step) => step.kind === "repeat");
}

function shouldShowPhaseSummary(steps: WorkoutStep[]): boolean {
  return hasNestedRepeat(steps);
}

function getRecoveryChipLabel(
  step: WorkoutStepRepeat,
  _lang: SupportedLanguage,
  t: StepItemProps["t"],
): string | null {
  if (!step.between || step.between.length === 0) return null;

  const value = summarizeWorkoutSteps(step.between, getLanguage());
  if (step.unit === "sets") return t("structure.chips.seriesRecovery", { value });
  if (step.unit === "blocks") return t("structure.chips.blocksRecovery", { value });
  return null;
}

function areAllSegments(steps: WorkoutStep[]): steps is WorkoutStepSegment[] {
  return steps.every((step) => step.kind === "segment");
}

function isCompactRepeat(step: WorkoutStepRepeat): boolean {
  return areAllSegments(step.steps) && areAllSegments(step.between ?? []);
}

function isCompactNestedRepeat(step: WorkoutStepRepeat): step is WorkoutStepRepeat & { steps: [WorkoutStepRepeat] } {
  return step.steps.length === 1
    && step.steps[0]?.kind === "repeat"
    && isCompactRepeat(step.steps[0])
    && areAllSegments(step.between ?? []);
}

function StepItem({ step, depth, userZones, t, lang }: StepItemProps) {
  if (step.kind === "segment") {
    return <StepRow step={step} depth={depth} userZones={userZones} t={t} />;
  }

  if (isCompactNestedRepeat(step)) {
    return <CompactNestedRepeatItem step={step} depth={depth} userZones={userZones} t={t} />;
  }

  if (isCompactRepeat(step)) {
    return <CompactRepeatItem step={step} depth={depth} userZones={userZones} t={t} lang={lang} />;
  }

  const repeatLabel = t(`structure.repeatUnits.${step.unit ?? "blocks"}`, { count: step.count });
  const betweenLabel = t(`structure.between.${step.unit ?? "blocks"}`);
  const showBetweenPlaceholder = (step.unit === "sets" || step.unit === "blocks") && (!step.between || step.between.length === 0);

  return (
    <div className="zn-repeat" data-depth={depth > 0 ? "nested" : undefined}>
      <p className="zn-repeat__count">{repeatLabel}</p>

      <div className="zn-repeat__group">
        {step.steps.map((child, index) => (
          <StepItem key={`step-${depth}-${index}`} step={child} depth={depth + 1} userZones={userZones} t={t} lang={lang} />
        ))}
      </div>

      {(step.between && step.between.length > 0) || showBetweenPlaceholder ? (
        <div className="zn-repeat__between">
          <p className="zn-kicker zn-kicker--xs">{betweenLabel}</p>
          {step.between && step.between.length > 0 ? (
            <div>
              {step.between.map((child, index) => (
                <StepItem key={`between-${depth}-${index}`} step={child} depth={depth + 1} userZones={userZones} t={t} lang={lang} />
              ))}
            </div>
          ) : (
            <p className="zn-repeat__note">{t("structure.notSpecified")}</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

function CompactNestedRepeatItem({
  step,
  depth,
  userZones,
  t,
}: Omit<StepItemProps, "lang"> & { step: WorkoutStepRepeat & { steps: [WorkoutStepRepeat] } }) {
  const inner = step.steps[0];
  const innerSegments = inner.steps as WorkoutStepSegment[];
  const innerBetween = (inner.between ?? []) as WorkoutStepSegment[];
  const setBetween = (step.between ?? []) as WorkoutStepSegment[];

  const betweenSetsLabel = t(`structure.between.${step.unit ?? "blocks"}`);

  return (
    <div className="zn-repeat" data-depth={depth > 0 ? "nested" : undefined}>
      {/* "2 séries · 12 répétitions" used to be printed here. The phase already
          carries its summary, "2 × (12 × 30\"/30\") + 3' récup", whenever a
          nested repeat exists, which is exactly when this component renders,
          and the group below is led by its own "12 ×". Three spellings of one
          structure, stacked. The summary is the one that survives: it is the
          shortest and the only one that names the recovery. */}
      <RepeatGroup count={inner.count}>
        {innerSegments.map((segment, index) => (
          <StepRow key={`compact-inner-step-${index}`} step={segment} userZones={userZones} t={t} />
        ))}
        {innerBetween.map((segment, index) => (
          <StepRow key={`compact-inner-between-${index}`} step={segment} userZones={userZones} t={t} dashed />
        ))}
      </RepeatGroup>

      {setBetween.length > 0 && (
        <div className="zn-repeat__between">
          <p className="zn-kicker zn-kicker--xs">{betweenSetsLabel}</p>
          {setBetween.map((segment, index) => (
            <StepRow key={`compact-between-${index}`} step={segment} userZones={userZones} t={t} muted />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Wraps the steps a repeat applies to, with the multiplier leading the group
 * and a rule running down its full height. A bare "x 12" floating under the
 * last row gave no clue whether it covered one step or the pair.
 */
function RepeatGroup({ count, children }: { count: number; children: React.ReactNode }) {
  return (
    <div className="zn-repeat__group">
      <div className="zn-repeat__lead">
        <span className="zn-repeat__count">{count} ×</span>
        <span className="zn-repeat__rule" />
      </div>
      <div>{children}</div>
    </div>
  );
}

function CompactRepeatItem({
  step,
  depth,
  userZones,
  t,
  lang,
}: StepItemProps & { step: WorkoutStepRepeat }) {
  const stepSegments = step.steps as WorkoutStepSegment[];
  const betweenSegments = (step.between ?? []) as WorkoutStepSegment[];
  const seriesRecovery = getRecoveryChipLabel(step, lang, t);
  const betweenLabel = t(`structure.between.${step.unit ?? "blocks"}`);
  const showBetweenPlaceholder = (step.unit === "sets" || step.unit === "blocks") && betweenSegments.length === 0;

  return (
    <div className="zn-repeat" data-depth={depth > 0 ? "nested" : undefined}>
      <RepeatGroup count={step.count}>
        {stepSegments.map((segment, index) => (
          <StepRow key={`compact-step-${index}`} step={segment} userZones={userZones} t={t} />
        ))}
        {betweenSegments.map((segment, index) => (
          <StepRow key={`compact-between-${index}`} step={segment} userZones={userZones} t={t} dashed />
        ))}
      </RepeatGroup>

      {seriesRecovery && <p className="zn-repeat__note">{seriesRecovery}</p>}

      {showBetweenPlaceholder && (
        <div className="zn-repeat__between">
          <p className="zn-kicker zn-kicker--xs">{betweenLabel}</p>
          <p className="zn-repeat__note">{t("structure.notSpecified")}</p>
        </div>
      )}
    </div>
  );
}

function buildMetaParts(step: WorkoutStepSegment): string[] {
  const parts: string[] = [];
  if (step.durationSec != null) parts.push(formatDurationMinutes(step.durationSec / 60));
  if (step.distanceKm != null) parts.push(`${step.distanceKm} km`);
  if (step.distanceM != null) parts.push(`${step.distanceM} m`);
  if (step.elevationGainM != null && step.elevationGainM > 0) {
    parts.push(`+${step.elevationGainM} m D+`);
  }
  if (step.gradientPercent != null && step.gradientPercent !== 0) {
    parts.push(`${step.gradientPercent > 0 ? "+" : ""}${step.gradientPercent}%`);
  }
  return parts;
}

/**
 * One step of a phase.
 *
 * Priority is deliberately inverted compared to the previous layout: the
 * numbers you read mid-session, heart rate and pace, are the dominant
 * line, and the exercise name drops to a caption underneath. When the runner
 * has not set their zones there is nothing to promote, so the name keeps the
 * lead line instead of leaving it empty.
 */
function StepRow({
  step,
  userZones,
  t,
  depth = 0,
  muted = false,
  dashed = false,
}: {
  step: WorkoutStepSegment;
  userZones?: ZoneRange[];
  t: StepItemProps["t"];
  depth?: number;
  muted?: boolean;
  dashed?: boolean;
}) {
  const localize = useLocalize();
  const { value: description, lang, mark } = localize.text(step, "description", { kind: "step" });
  const span = parseZoneSpan(step.zone);
  const targets = span && userZones && userZones.length > 0
    ? formatPersonalizedZone(span, userZones)
    : null;

  const metaParts = buildMetaParts(step);
  const isRecovery = dashed || step.role === "recovery";

  return (
    // A ruled row, the shape the kit's session screen states: zone mark,
    // label, mono meta. Recovery is not a zone, its rule is the 45 degree
    // hatch the profile gives an unmeasured block.
    <div
      className="zn-step"
      data-recovery={isRecovery ? "true" : undefined}
      data-muted={muted ? "true" : undefined}
      data-depth={depth > 0 ? "nested" : undefined}
    >
      <div className="zn-step__body">
        <div className="zn-step__head">
          {step.zone ? (
            <ZoneBadge zone={step.zone} size="sm" showLabel={!targets} />
          ) : (
            <span className="zn-step__nozone">{t("structure.noZone")}</span>
          )}
          {targets ? (
            <span className="zn-step__targets">{targets}</span>
          ) : (
            <GlossaryLinkedText text={description} className="zn-step__label" as="span" lang={lang} after={mark} />
          )}
        </div>
        {targets && (
          <GlossaryLinkedText text={description} className="zn-step__desc" as="span" lang={lang} after={mark} />
        )}
      </div>
      {metaParts.length > 0 && (
        <span className="zn-step__meta zn-facts">{metaParts.map((part) => <span key={part}>{part}</span>)}</span>
      )}
    </div>
  );
}

interface CoachingTipsProps {
  workout: WorkoutTemplate;
  className?: string;
}

export function CoachingTips({ workout, className }: CoachingTipsProps) {
  const { t } = useTranslation("session");
  const localize = useLocalize();
  const { value: tips, lang: tipsLang, mark: tipsMark } = localize.list(workout, "coachingTips");
  const { value: mistakes, lang: mistakesLang, mark: mistakesMark } = localize.list(workout, "commonMistakes");

  return (
    // Deux listes, et deux marques en ENCRE : un petit carré pour un conseil,
    // une croix pour une erreur. Elles étaient en vermillon, l'accent qui doit
    // rester celui de l'action principale de l'écran.
    <div className={cn("zn-coaching", className)}>
      {tips.length > 0 && (
        <div className="zn-coaching__group">
          <FallbackRow mark={tipsMark}><h3 className="zn-coaching__title">{t("coaching.tips")}</h3></FallbackRow>
          <ul className="zn-coaching__list" lang={tipsLang}>
            {tips.map((tip, index) => (
              <li key={index} className="zn-coaching__item">
                <CoachingMark kind="tip" />
                <GlossaryLinkedText text={tip} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {mistakes.length > 0 && (
        <div className="zn-coaching__group">
          <FallbackRow mark={mistakesMark}><h3 className="zn-coaching__title">{t("coaching.mistakes")}</h3></FallbackRow>
          <ul className="zn-coaching__list" lang={mistakesLang}>
            {mistakes.map((mistake, index) => (
              <li key={index} className="zn-coaching__item">
                <CoachingMark kind="mistake" />
                <GlossaryLinkedText text={mistake} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Le carré d'un conseil, la croix d'une erreur. Décoratifs : le titre dit déjà lequel. */
export function CoachingMark({ kind }: { kind: "tip" | "mistake" }) {
  if (kind === "tip") return <span className="zn-coaching__mark" data-kind="tip" aria-hidden="true" />;
  return (
    <svg className="zn-coaching__mark" data-kind="mistake" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M1.5 1.5 L8.5 8.5 M8.5 1.5 L1.5 8.5" />
    </svg>
  );
}
