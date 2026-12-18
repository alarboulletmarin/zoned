import type { CSSProperties } from "react";
import { useState, useEffect, useMemo, memo } from "react";
import { sessionColor } from "@/lib/sessionColors";
import { useTranslation } from "react-i18next";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { StatBlock } from "@/components/domain/StatBlock";
import { computePlanStats, computeEnhancedPlanAnalysis, computeWeekKm } from "@/lib/planStats";
import { PHASE_META } from "@/types/plan";
import type { TrainingPhase } from "@/types";
import type { TrainingPlan } from "@/types/plan";
import type { EnhancedPlanAnalysis } from "@/lib/planStats";
import { getPlanCompletionStats } from "@/lib/planGenerator/adapt";
import { ComplementarySummary } from "@/components/domain/ComplementarySummary";
import { useActivities } from "@/hooks/useActivities";
import { activitiesBetween } from "@/lib/activityStorage";
import { complementaryShare, summarizeActivities } from "@/lib/activityStats";
import { getPlanMonday, getSessionCalendarDate, isoDateOnly } from "@/lib/planDates";
import { ChevronDown, Plus } from "@/components/icons";
import { SESSION_TYPE_LABELS } from "@/lib/labels";
import { formatDecimal, usePickLang, usePickLocale } from "@/lib/i18n-utils";
import { formatDurationMinutes } from "@/components/visualization/transforms";

// ── Helpers ──────────────────────────────────────────────────────────

/** Le formateur de toute l'app, à la minute près : 37 min, 1 h 05. */
function formatMinutes(min: number): string {
  return formatDurationMinutes(Math.round(min));
}

// ── Bar chart ────────────────────────────────────────────────────────

interface ChartBar {
  key: number;
  /** 0-100, the share of the tallest bar. */
  pct: number;
  phase?: TrainingPhase;
  recovery?: boolean;
  title: string;
  /** Printed under the column. Omitted on every bar = no tick row. */
  tick?: string;
}

/**
 * One column per week: width is the week, height is the figure, ink density is
 * the phase, and the hatch is a recovery week. The current week is marked by a
 * vermillon rule under its column rather than by a floating dot.
 */
function PhaseChart({
  bars,
  currentKey,
  height,
}: {
  bars: ChartBar[];
  currentKey?: number;
  height?: "sm" | "md" | "xl";
}) {
  // In a narrow chart only one tick in `step` is printed (CSS, container
  // query), so each label gets the width of `step` columns. ponytail: the step
  // follows the bar count, not a measure of the labels; past 30 weeks of
  // four-character ticks under 320 px, labels would touch again.
  const step = bars.length > 20 ? 3 : bars.length > 10 ? 2 : 1;
  const hasTicks = bars.some((bar) => bar.tick != null);

  return (
    <div className="zn-pchart" data-h={height}>
      <div className="zn-pchart__cols">
        {bars.map((bar) => (
          <div
            key={bar.key}
            className="zn-pchart__col"
            data-current={currentKey === bar.key || undefined}
          >
            <span
              className="zn-pchart__bar"
              data-phase={bar.phase}
              data-recovery={bar.recovery || undefined}
              style={{ "--zn-bar-h": `${bar.pct}%` } as CSSProperties}
              title={bar.title}
            />
          </div>
        ))}
      </div>
      {hasTicks && (
        <div className="zn-pchart__ticks">
          {bars.map((bar, i) => (
            <span
              key={bar.key}
              className="zn-pchart__tick"
              data-thin={i % step !== 0 || undefined}
            >
              {bar.tick}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Props ────────────────────────────────────────────────────────────

interface PlanStatsSectionProps {
  plan: TrainingPlan;
  currentWeek?: number;
  /** Sous un onglet, la divulgation est déjà faite : ni bascule, ni titre. */
  collapsible?: boolean;
  /**
   * Ouvrir la saisie d'une activité complémentaire. Absent, le bloc du
   * complément reste en LECTURE seule et disparaît quand il est vide : c'est
   * le cas de l'aperçu d'un plan pré-construit, où le plan n'est pas le sien
   * et où proposer d'y noter son vélotaf n'aurait aucun sens.
   */
  onLogActivity?: () => void;
}

// ── Component ────────────────────────────────────────────────────────

export const PlanStatsSection = memo(function PlanStatsSection({ plan, currentWeek, collapsible = true, onLogActivity }: PlanStatsSectionProps) {
  const { t } = useTranslation(["plan", "activity"]);
  const pick = usePickLang();
  const pickLocale = usePickLocale();
  const stats = useMemo(() => computePlanStats(plan), [plan]);
  const [analysis, setAnalysis] = useState<EnhancedPlanAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(true);
  const [analysisFailed, setAnalysisFailed] = useState(false);
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setAnalysisLoading(true);
    setAnalysisFailed(false);
    computeEnhancedPlanAnalysis(plan)
      .then((result) => {
        if (!cancelled) {
          setAnalysis(result);
          setAnalysisLoading(false);
        }
      })
      .catch((err) => {
        console.error("[PlanStatsSection] Failed to compute enhanced analysis:", err);
        if (!cancelled) {
          setAnalysis(null);
          setAnalysisFailed(true);
          setAnalysisLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [plan]);

  const sortedTypes = useMemo(
    () =>
      Object.entries(stats.sessionsByType).sort(
        ([, a], [, b]) => b - a,
      ),
    [stats.sessionsByType],
  );

  const maxVolume = useMemo(
    () => Math.max(...stats.weeklyVolumes.map((w) => w.durationMin), 0),
    [stats.weeklyVolumes],
  );

  // ── v2 derived data ────────────────────────────────────────────

  // Weekly km data
  const weeklyKmData = useMemo(() => {
    return plan.weeks.map(w => ({
      weekNumber: w.weekNumber,
      km: computeWeekKm(w),
      phase: w.phase,
      isRecovery: w.isRecoveryWeek,
    }));
  }, [plan.weeks]);
  const maxWeeklyKm = Math.max(...weeklyKmData.map(w => w.km), 1);

  // 80/20 per week, in minutes by zone (same minutes as the zone bars above)
  const easyHardPerWeek = useMemo(
    () =>
      (analysis?.hardPercentPerWeek ?? []).map(({ weekNumber, hardPct }) => ({
        weekNumber,
        hardPct,
        easyPct: 100 - hardPct,
      })),
    [analysis],
  );

  // Weekly load scores
  const weeklyLoads = useMemo(() => {
    return plan.weeks.map(w => ({
      weekNumber: w.weekNumber,
      load: w.weeklyLoadScore ?? 0,
      phase: w.phase,
    }));
  }, [plan.weeks]);
  const maxLoad = Math.max(...weeklyLoads.map(w => w.load), 1);

  const longRunWeeks = useMemo(
    () =>
      plan.weeks
        .filter(w => w.targetLongRunKm && w.targetLongRunKm > 0)
        .map(w => ({ weekNumber: w.weekNumber, km: w.targetLongRunKm!, phase: w.phase })),
    [plan.weeks],
  );
  const maxLongRun = Math.max(...longRunWeeks.map(w => w.km), 1);

  const completion = useMemo(() => getPlanCompletionStats(plan), [plan]);

  const figures = [
    { key: "sessions", value: String(stats.totalSessions), label: t("stats.figures.sessions", { count: stats.totalSessions }) },
    { key: "total", value: formatDurationMinutes(Math.round(stats.totalDurationMin / 60) * 60), label: t("stats.figures.total") },
    { key: "km", value: `${Math.round(stats.totalEstimatedKm)} km`, label: t("stats.figures.km") },
    { key: "key", value: String(stats.keySessionCount), label: t("stats.figures.keySessions", { count: stats.keySessionCount }) },
    { key: "avg", value: formatMinutes(stats.avgDurationPerWeekMin), label: t("stats.figures.avgWeek") },
    { key: "peak", value: formatMinutes(stats.peakVolumeMin), label: t("stats.figures.peak", { n: stats.peakVolumeWeek }) },
    { key: "longest", value: formatMinutes(stats.longestSessionMin), label: t("stats.figures.longest") },
    { key: "recovery", value: String(stats.recoveryWeekCount), label: t("stats.figures.recovery", { count: stats.recoveryWeekCount }) },
  ];

  /* ── Ce qui a été fait EN PLUS de ce plan ────────────────────────────
     Les activités complémentaires ne vivent pas dans le plan (elles lui
     survivent, et elles existent sans lui, cf. `types/activity.ts`) : le plan
     les retrouve par leurs DATES, du lundi de la semaine 1 au dimanche de la
     dernière. C'est tout le couplage entre les deux, et il va dans un seul
     sens.

     Sans elles, ce panneau annonçait un volume que la personne ne vivait pas :
     quatre trajets de 25 min font 1 h 40 par semaine, soit un quart d'une
     semaine à 5 h. Le temps s'ajoute donc au total, et les kilomètres restent
     dans leur discipline, parce que 30 km de vélo et 10 de course ne font pas
     40 km. */
  const { activities } = useActivities();

  const planActivities = useMemo(() => {
    const monday = getPlanMonday(plan);
    const from = isoDateOnly(monday);
    const to = isoDateOnly(getSessionCalendarDate(monday, plan.totalWeeks, 6));
    return activitiesBetween(activities, from, to);
  }, [activities, plan]);

  const activitySummary = useMemo(
    () => summarizeActivities(planActivities),
    [planActivities],
  );

  const content = (
    <>

        {/* ── Section 1: the figures ────────────────────────────────
            A list in two columns, not a card per figure: eight cards in a
            card doubled the padding and pushed the labels out of their box on
            a phone. The value comes first, then its label in words. */}
        <dl className="zn-pfigs">
          {figures.map(({ key, value, label }) => (
            <div key={key} className="zn-pfigs__item">
              <dt className="zn-pfigs__label">{label}</dt>
              <dd className="zn-pfigs__value">{value}</dd>
            </div>
          ))}
        </dl>

        {/* ── Race time prediction ─────────────────────────────────── */}
        {/* The plan sheet already says it under its title. */}
        {plan.raceTimePrediction && collapsible && (
          <StatBlock
            tone="ink"
            value={plan.raceTimePrediction}
            label={t("stats.predictedTime")}
          />
        )}

        {/* ── Section 2: Weekly km Chart ───────────────────────────── */}
        {weeklyKmData.some(w => w.km > 0) && (
          <div className="zn-pstats__block">
            <span className="zn-pstats__title">{t("stats.weeklyKm")}</span>
            <p className="zn-pstats__note">{t("stats.weeklyKmDesc")}</p>
            <PhaseChart
              currentKey={currentWeek}
              bars={weeklyKmData.map((week) => ({
                key: week.weekNumber,
                pct: (week.km / maxWeeklyKm) * 100,
                phase: week.phase,
                recovery: week.isRecovery,
                title: `S${week.weekNumber}, ${Math.round(week.km)} km`,
                tick: week.km > 0 ? String(Math.round(week.km)) : "",
              }))}
            />
          </div>
        )}

        {/* ── Section 2b: Weekly Volume (minutes) Chart ───────────── */}
        <div className="zn-pstats__block">
          <span className="zn-pstats__title">{t("stats.weeklyVolume")}</span>
          <p className="zn-pstats__note">{t("stats.weeklyVolumeDesc")}</p>
          <PhaseChart
            height="xl"
            currentKey={currentWeek}
            bars={stats.weeklyVolumes.map((week) => ({
              key: week.weekNumber,
              pct: maxVolume > 0 ? (week.durationMin / maxVolume) * 100 : 0,
              phase: week.phase,
              recovery: week.isRecovery,
              title: `S${week.weekNumber}, ${formatMinutes(week.durationMin)}`,
              tick: String(week.weekNumber),
            }))}
          />

          {/* Phase legend */}
          <div className="zn-pstats__legend">
            {Object.entries(PHASE_META)
              .filter(([key]) => key !== "recovery")
              .map(([key, meta]) => (
                <span key={key} className="zn-pstats__legend-item">
                  <span className="zn-pswatch" data-phase={key} aria-hidden="true" />
                  {pick(meta, "label")}
                </span>
              ))}
            <span className="zn-pstats__legend-item">
              <span className="zn-pswatch" data-hatch="true" aria-hidden="true" />
              {t("stats.recoveryWeeks")}
            </span>
          </div>
        </div>

        {/* ── Section 3: Session Type Distribution ──────────────────── */}
        {sortedTypes.length > 0 && (
          <div className="zn-pstats__block">
            <span className="zn-pstats__title">{t("stats.sessionTypes")}</span>

            <div className="zn-pbars">
              {sortedTypes.map(([type, count]) => (
                <div key={type} className="zn-pbars__row">
                  <span className="zn-pbars__name zn-truncate">
                    {pickLocale(SESSION_TYPE_LABELS[type], type)}
                  </span>
                  <span className="zn-pbars__track">
                    <span
                      className="zn-pbars__fill"
                      style={{
                        "--zn-fill-w": `${(count / stats.totalSessions) * 100}%`,
                        "--zn-fill": sessionColor(type),
                      } as CSSProperties}
                    />
                  </span>
                  <span className="zn-pbars__value">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Section 4: Zone Distribution + Target System ──────────── */}
        {analysisLoading ? (
          <div className="zn-pstats__wait">
            <Spinner />
          </div>
        ) : analysisFailed ? (
          <Alert kind="error" title={t("stats.analysisFailed")}>
            {t("stats.analysisFailedBody")}
          </Alert>
        ) : (
          analysis && (
            <div className="zn-pstats__zones">
              {/* Zone distribution */}
              <div className="zn-pstats__block">
                <span className="zn-pstats__title">{t("stats.zoneDistribution")}</span>
                <div className="zn-pbars">
                  {analysis.zoneDistribution.map(({ zone, minutes, percent }) => (
                    <div key={zone} className="zn-pbars__row">
                      <span className="zn-pbars__code">{zone}</span>
                      <span className="zn-pbars__track">
                        <span
                          className="zn-pbars__fill"
                          data-zone={zone.slice(1)}
                          style={{ "--zn-fill-w": `${percent}%` } as CSSProperties}
                        />
                      </span>
                      <span className="zn-pbars__value">
                        {formatDecimal(percent)}% ({formatMinutes(minutes)})
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Target system */}
              <div className="zn-pstats__block">
                <span className="zn-pstats__title">{t("stats.targetSystems")}</span>
                <div className="zn-pbars">
                  {analysis.targetSystemBreakdown.map(({ system, count, percent }) => (
                    <div key={system} className="zn-pbars__row">
                      <span className="zn-pbars__name zn-truncate">
                        {t(`targetSystems.${system}`, { defaultValue: system })}
                      </span>
                      <span className="zn-pbars__track">
                        <span
                          className="zn-pbars__fill"
                          style={{ "--zn-fill-w": `${percent}%` } as CSSProperties}
                        />
                      </span>
                      <span className="zn-pbars__value">
                        {formatDecimal(percent)}% ({count})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        )}

        {/* ── 80/20 Intensity Distribution per week ──────────────── */}
        {easyHardPerWeek.length > 0 && (
        <div className="zn-pstats__block">
          <span className="zn-pstats__title">{t("stats.easyHardSplit")}</span>
          <div className="zn-pchart" data-h="sm">
            <div className="zn-pchart__cols">
              {easyHardPerWeek.map((week) => (
                <div
                  key={week.weekNumber}
                  className="zn-pchart__col"
                  data-current={currentWeek === week.weekNumber || undefined}
                >
                  <span
                    className="zn-psplit__col"
                    style={{ "--zn-hard-h": `${week.hardPct}%` } as CSSProperties}
                    title={`S${week.weekNumber}, ${week.easyPct}% / ${week.hardPct}%`}
                  >
                    <span className="zn-psplit__hard" />
                    <span className="zn-psplit__easy" />
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="zn-pstats__legend">
            <span className="zn-pstats__legend-item">
              <span
                className="zn-pswatch"
                aria-hidden="true"
                style={{ "--zn-swatch": "var(--zone-2)" } as CSSProperties}
              />
              {t("stats.easyZ12")}
            </span>
            <span className="zn-pstats__legend-item">
              <span
                className="zn-pswatch"
                aria-hidden="true"
                style={{ "--zn-swatch": "var(--zone-5)" } as CSSProperties}
              />
              {t("stats.hardZ3")}
            </span>
            <span className="zn-faint">{t("stats.target8020")}</span>
          </div>
        </div>
        )}

        {/* ── Training load per week ──────────────────────────────── */}
        {weeklyLoads.some(w => w.load > 0) && (
          <div className="zn-pstats__block">
            <span className="zn-pstats__title">{t("stats.trainingLoad")}</span>
            <p className="zn-pstats__note">{t("stats.trainingLoadDesc")}</p>
            <PhaseChart
              height="md"
              currentKey={currentWeek}
              bars={weeklyLoads.map((week) => ({
                key: week.weekNumber,
                pct: (week.load / maxLoad) * 100,
                phase: week.phase,
                title: `S${week.weekNumber}, ${week.load}`,
              }))}
            />
          </div>
        )}

        {/* ── Section 5: Long Run Progression (v2) ─────────────────── */}
        {longRunWeeks.length > 0 && (
          <div className="zn-pstats__block">
            <span className="zn-pstats__title">{t("stats.longRunProgression")}</span>
            <PhaseChart
              height="md"
              bars={longRunWeeks.map((week) => ({
                key: week.weekNumber,
                pct: (week.km / maxLongRun) * 100,
                phase: week.phase,
                title: `S${week.weekNumber}, ${formatDecimal(week.km)} km`,
                tick: formatDecimal(week.km),
              }))}
            />
            {plan.peakLongRunKm && (
              <p className="zn-pstats__note">
                {t("stats.peak")}: {formatDecimal(plan.peakLongRunKm)} km
              </p>
            )}
          </div>
        )}

        {/* ── Section 6: Completion stats (v2) ─────────────────────── */}
        {completion.completed + completion.skipped > 0 && (
          <div className="zn-pstats__block">
            <span className="zn-pstats__title">{t("stats.completion")}</span>
            <div className="zn-row" style={{ "--gap": "var(--sp-6)" } as CSSProperties}>
              <span className="zn-pstats__progress">
                <span
                  className="zn-pstats__progress-done"
                  style={{
                    "--zn-done-w": `${(completion.completed / completion.totalSessions) * 100}%`,
                  } as CSSProperties}
                />
                <span
                  className="zn-pstats__progress-skipped"
                  style={{
                    "--zn-skipped-w": `${(completion.skipped / completion.totalSessions) * 100}%`,
                  } as CSSProperties}
                />
              </span>
              <span className="zn-mono zn-fixed">
                {Math.round(completion.completionRate * 100)}%
              </span>
            </div>
            <div className="zn-pstats__facts">
              <span>{completion.completed} {t("stats.done")}</span>
              <span>{completion.skipped} {t("stats.skipped")}</span>
              <span>{completion.planned} {t("stats.remaining")}</span>
              {completion.avgRpe !== null && (
                <span>{t("stats.rpeAvg")} {formatDecimal(completion.avgRpe.toFixed(1))}</span>
              )}
            </div>
          </div>
        )}

        {/* ── Activités complémentaires ─────────────────────────────
            Le bloc ne disparaissait QUE parce qu'il était vide, ce qui est la
            bonne règle pour une donnée et la mauvaise pour une porte : cet
            écran est celui où l'on vient constater que son volume ne colle
            pas, et il ne disait nulle part que le vélotaf se note. Quand la
            saisie est offerte, le bloc reste donc là, et l'invitation prend
            la place que les chiffres n'occupent pas encore.

            En lecture seule, en revanche, rien ne change : une section vide
            sur l'aperçu d'un plan qui n'est pas le sien laisserait croire
            qu'il manque une donnée. */}
        {(activitySummary.count > 0 || onLogActivity) && (
          <div className="zn-pstats__block">
            {activitySummary.count > 0 ? (
              <>
                <ComplementarySummary
                  summary={activitySummary}
                  share={complementaryShare(stats.totalDurationMin, activitySummary.minutes)}
                  title={t("stats.complementary")}
                />
                <p className="zn-pstats__note">{t("stats.complementaryNote")}</p>
              </>
            ) : (
              <>
                <span className="zn-kicker zn-kicker--xs">{t("stats.complementary")}</span>
                <p className="zn-pstats__note">{t("stats.complementaryEmpty")}</p>
              </>
            )}
            {onLogActivity && (
              <Button type="button" variant="outline" size="sm" onClick={onLogActivity}>
                <Plus size={16} />
                {t("activity:page.add")}
              </Button>
            )}
          </div>
        )}

        {/* ── Section 7: Plan metadata (v2) ────────────────────────── */}
        {(plan.peakWeeklyKm || plan.version) && (
          <div className="zn-pstats__meta">
            {plan.peakWeeklyKm && (
              <span>{t("stats.peakVolume")} <b>{formatDecimal(plan.peakWeeklyKm)} km/{t("stats.wk")}</b></span>
            )}
            {plan.peakLongRunKm && (
              <span>{t("stats.peakLongRun")} <b>{formatDecimal(plan.peakLongRunKm)} km</b></span>
            )}
            {plan.version && <span>v{plan.version}</span>}
          </div>
        )}
    </>
  );

  // Sous un onglet ou dans une feuille, pas de carte : la feuille en est déjà une.
  if (!collapsible) return <div className="zn-pstats__body" data-bare="true">{content}</div>;

  return (
    <Card size="flush">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="zn-pstats__toggle"
      >
        <h2 className="zn-pstats__heading">{t("stats.title")}</h2>

        {/* Summary facts while the section is shut */}
        {!isOpen && (
          <span className="zn-pstats__summary zn-mono">
            <span>{stats.totalSessions} {t("stats.sessions").toLowerCase()}</span>
            <span>{Math.round(stats.totalDurationMin / 60)}h</span>
            <span>~{Math.round(stats.totalEstimatedKm)} km</span>
          </span>
        )}

        <ChevronDown size={18} className="zn-pstats__chev" />
      </button>

      {isOpen && (
      <CardContent className="zn-pstats__body">{content}</CardContent>
      )}
    </Card>
  );
});
