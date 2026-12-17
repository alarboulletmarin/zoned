import { muscleSetBreakdown } from "@/lib/strengthMetrics";
/**
 * MuscleDistribution - Shows which muscles are targeted and how much
 *
 * Similar to ZoneDistribution but for strength workouts.
 * Counts sets per muscle group across all blocks.
 */

import { useMemo, useEffect, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import type { StrengthWorkoutTemplate, StrengthExercise, MuscleGroup } from "@/types/strength";
import { loadAllExercises } from "@/data/strength";

interface MuscleDistributionProps {
  workout: StrengthWorkoutTemplate;
  className?: string;
}

const MUSCLE_COLORS: Record<MuscleGroup, string> = {
  quadriceps: "var(--muscle-quadriceps)",
  hamstrings: "var(--muscle-hamstrings)",
  calves: "var(--muscle-calves)",
  glutes: "var(--muscle-glutes)",
  hip_flexors: "var(--muscle-hip_flexors)",
  adductors: "var(--muscle-adductors)",
  core_anterior: "var(--muscle-core_anterior)",
  core_lateral: "var(--muscle-core_lateral)",
  core_posterior: "var(--muscle-core_posterior)",
  upper_back: "var(--muscle-upper_back)",
  shoulders: "var(--muscle-shoulders)",
  chest: "var(--muscle-chest)",
};

export function MuscleDistribution({ workout, className }: MuscleDistributionProps) {
  const { t } = useTranslation("strength");
  const [exerciseMap, setExerciseMap] = useState<Map<string, StrengthExercise>>(new Map());

  useEffect(() => {
    loadAllExercises().then((exercises) => {
      const map = new Map<string, StrengthExercise>();
      for (const ex of exercises) map.set(ex.id, ex);
      setExerciseMap(map);
    });
  }, []);

  const breakdown = useMemo(() => {
    if (exerciseMap.size === 0) return [];

    return muscleSetBreakdown(workout, exerciseMap).map((entry) => ({
      ...entry, label: t(`muscles.${entry.muscle}`),
    }));
  }, [workout, exerciseMap, t]);

  if (breakdown.length === 0) {
    return null;
  }

  const totalSets = [...new Set(
    [...workout.warmupBlocks, ...workout.mainBlocks, ...workout.cooldownBlocks]
  )].reduce((sum, b) => sum + b.sets, 0);

  return (
    <div className={className}>
      <div className="zn-viz-bars">
        {breakdown.map((item) => (
          <div
            key={item.muscle}
            className="zn-viz-bar"
            data-involvement={item.isPrimary ? "primary" : "secondary"}
          >
            <div className="zn-viz-bar__head">
              <span className="zn-viz-bar__label">
                {item.label}
                {!item.isPrimary && (
                  <span className="zn-viz-bar__note">
                    ({t("detail.secondary")})
                  </span>
                )}
              </span>
              <span className="zn-viz-bar__value">
                {item.sets} {t("detail.sets")}
              </span>
            </div>
            <div className="zn-viz-bar__track">
              <div
                className="zn-viz-bar__fill"
                style={
                  {
                    "--pct": item.percent / 100,
                    "--fill": MUSCLE_COLORS[item.muscle],
                  } as CSSProperties
                }
              />
            </div>
          </div>
        ))}
      </div>

      {/* Total */}
      <div className="zn-viz-total">
        Total: {totalSets} {t("detail.totalSets")}
      </div>
    </div>
  );
}
