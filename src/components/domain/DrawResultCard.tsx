import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ACTIVITY_ICONS } from "@/components/domain/ActivityIcon";
import { CategoryIcon } from "@/components/domain/CategoryIcon";
import { FavoriteButton } from "@/components/domain/FavoriteButton";
import { StatBlock } from "@/components/domain/StatBlock";
import { WorkoutCardChrome } from "@/components/domain/WorkoutCard";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import { useLanguage, usePickLang } from "@/lib/i18n-utils";
import { localeTo } from "@/lib/seo/locale-to";
import {
  getAnyWorkoutDuration,
  getAnyWorkoutTss,
  getAnyWorkoutZones,
  getDrawDiscipline,
} from "@/lib/workoutFilters";
import { getPeakZone, isRunningWorkout, isStrengthWorkout, type AnyWorkoutTemplate } from "@/types";

/** "VMA-001" → "001", "LR-014" → "014". */
function getWorkoutNumber(id: string): string {
  const parts = id.split("-");
  return parts[parts.length - 1] || id;
}

/**
 * The drawn session: full card with profile, zones and metrics.
 *
 * Like a library card, the whole card is a link to the workout detail and
 * carries a favourite toggle, plus an explicit "view detail" button below.
 * Running-family workouts reuse the shared {@link WorkoutCardChrome};
 * strength sessions (no aerobic zones / intensity profile, different template
 * type) fall back to a lightweight layout, mirroring how the rest of the app
 * branches on `isStrengthWorkout`.
 */
export function DrawResultCard({ workout }: { workout: AnyWorkoutTemplate }) {
  const { t } = useTranslation("library");
  const { t: tStrength } = useTranslation("strength");
  const pick = usePickLang();
  const to = localeTo(`/workout/${workout.id}`, useLanguage());
  const isStrength = isStrengthWorkout(workout);
  const discipline = getDrawDiscipline(workout);
  const DisciplineIcon = ACTIVITY_ICONS[discipline];
  const dominantZone = isRunningWorkout(workout) ? getPeakZone(workout) : 2;
  const zones = getAnyWorkoutZones(workout);
  const duration = getAnyWorkoutDuration(workout);
  const tss = getAnyWorkoutTss(workout);

  const methodLabel = isStrength
    ? tStrength(`categories.${workout.category}`)
    : t(`categories.${workout.category}`);

  // Eyebrow: discipline, method, n°
  const eyebrow = (
    <div
      className="zn-row zn-kicker zn-kicker--inline"
      style={{ "--gap": "var(--sp-4)" } as CSSProperties}
    >
      <DisciplineIcon size={20} />
      <span>{t(`activityToggle.${discipline}`)}</span>
      <span className="zn-category-label">{isStrengthWorkout(workout) && <CategoryIcon category={workout.category} size="sm" />}{methodLabel}</span>
      <span className="zn-mono">n°{getWorkoutNumber(workout.id)}</span>
    </div>
  );

  const metrics = (
    <div className="zn-draw__metrics">
      <StatBlock
        size="sm"
        className="zn-draw__metric"
        label={t("draw.metrics.duration")}
        value={formatDurationMinutes(duration)}
      />
      <StatBlock
        size="sm"
        className="zn-draw__metric"
        label={t("draw.metrics.tss")}
        value={tss != null ? String(tss) : "-"}
      />
      <StatBlock
        size="sm"
        className="zn-draw__metric"
        label={t("draw.metrics.zone")}
        value={zones.length > 0 ? `Z${dominantZone}` : "-"}
      />
      <StatBlock
        size="sm"
        className="zn-draw__metric"
        label={t("draw.metrics.level")}
        value={t(`difficulty.${workout.difficulty}`)}
      />
    </div>
  );

  // Explicit "view detail" CTA. Kept outside the card link below to avoid an
  // anchor nested inside an anchor (the whole card is already a link).
  const detailAction = (
    <Button asChild variant="outline">
      <Link to={to}>{t("draw.viewDetail")}</Link>
    </Button>
  );

  // Running / cycling / swimming → reuse the shared library card chrome.
  if (isRunningWorkout(workout)) {
    return (
      <div className="zn-draw__result">
        <Link to={to}>
          <WorkoutCardChrome
            workout={workout}
            eyebrow={eyebrow}
            metrics={metrics}
            showZoneBadges
            showPeek={false}
            showBadges={false}
          />
        </Link>
        <div>{detailAction}</div>
      </div>
    );
  }

  // Strength fallback (no zones / intensity profile).
  return (
    <div className="zn-draw__result">
      <Link to={to} className="zn-draw__plaincard">
        <div className="zn-row zn-row--start zn-row--split">
          {eyebrow}
          <FavoriteButton workoutId={workout.id} size="sm" />
        </div>
        <h3 className="zn-title" data-level="4">
          {pick(workout, "name")}
        </h3>
        <p className="zn-body zn-body--sm zn-muted zn-clamp">
          {pick(workout, "description")}
        </p>
        {metrics}
      </Link>
      <div>{detailAction}</div>
    </div>
  );
}
