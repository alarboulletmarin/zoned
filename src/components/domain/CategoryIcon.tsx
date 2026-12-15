import Recovery from "@/assets/pictos/recovery.svg?react";
import Endurance from "@/assets/pictos/endurance.svg?react";
import Tempo from "@/assets/pictos/tempo.svg?react";
import Threshold from "@/assets/pictos/threshold.svg?react";
import VmaIntervals from "@/assets/pictos/vma-intervals.svg?react";
import LongRun from "@/assets/pictos/long-run.svg?react";
import Hills from "@/assets/pictos/hills.svg?react";
import Fartlek from "@/assets/pictos/fartlek.svg?react";
import RacePace from "@/assets/pictos/race-pace.svg?react";
import Mixed from "@/assets/pictos/mixed.svg?react";
import Assessment from "@/assets/pictos/assessment.svg?react";
import Trail from "@/assets/pictos/trail.svg?react";
import RunnerFullBody from "@/assets/pictos/runner-full-body.svg?react";
import RunnerLower from "@/assets/pictos/runner-lower.svg?react";
import RunnerCore from "@/assets/pictos/runner-core.svg?react";
import RunnerUpper from "@/assets/pictos/runner-upper.svg?react";
import Plyometrics from "@/assets/pictos/plyometrics.svg?react";
import Mobility from "@/assets/pictos/mobility.svg?react";
import Prehab from "@/assets/pictos/prehab.svg?react";
import type { WorkoutCategory } from "@/types";
import type { StrengthCategory } from "@/types/strength";
import { cn } from "@/lib/utils";
import type { ComponentType, SVGProps } from "react";
import type { IconProps } from "@/components/icons";

/** Adapt the Point SVGs to the shared icon contract; filled has no variant. */
function pictogram(Art: ComponentType<SVGProps<SVGSVGElement>>): ComponentType<IconProps> {
  return function PointIcon({ size = 24, className }: IconProps) {
    return (
      <Art width={size} height={size} className={className} aria-hidden="true" focusable="false" />
    );
  };
}

/**
 * Single source of truth for category glyphs. Exported so that call sites
 * needing the raw component (a different size, another wrapper) reuse the same
 * mapping instead of keeping a divergent copy.
 */
export const CATEGORY_ICONS: Record<WorkoutCategory, ComponentType<IconProps>> = {
  recovery: pictogram(Recovery),
  endurance: pictogram(Endurance),
  tempo: pictogram(Tempo),
  threshold: pictogram(Threshold),
  vma_intervals: pictogram(VmaIntervals),
  long_run: pictogram(LongRun),
  hills: pictogram(Hills),
  fartlek: pictogram(Fartlek),
  race_pace: pictogram(RacePace),
  mixed: pictogram(Mixed),
  assessment: pictogram(Assessment),
  trail: pictogram(Trail),
};

export const STRENGTH_CATEGORY_ICONS: Record<StrengthCategory, ComponentType<IconProps>> = {
  runner_full_body: pictogram(RunnerFullBody),
  runner_lower: pictogram(RunnerLower),
  runner_core: pictogram(RunnerCore),
  runner_upper: pictogram(RunnerUpper),
  plyometrics: pictogram(Plyometrics),
  mobility: pictogram(Mobility),
  prehab: pictogram(Prehab),
};

interface CategoryIconProps {
  category: WorkoutCategory | StrengthCategory;
  className?: string;
  size?: "sm" | "md" | "lg";
}

/** Point pictograms stay legible from 20px. */
const ICON_SIZES: Record<NonNullable<CategoryIconProps["size"]>, number> = {
  sm: 20,
  md: 20,
  lg: 24,
};

export function CategoryIcon({ category, className, size = "md" }: CategoryIconProps) {
  const Icon =
    CATEGORY_ICONS[category as WorkoutCategory] ??
    STRENGTH_CATEGORY_ICONS[category as StrengthCategory];

  if (!Icon) return null;

  // The size rides the icon's own prop, which writes width/height attributes:
  // a class handed in by a call site still overrides them, exactly as it
  // overrode the utility class before.
  return <Icon size={ICON_SIZES[size]} className={cn("zn-cat-icon", className)} />;
}
