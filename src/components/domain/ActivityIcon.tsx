import Run from "@/assets/pictos/run.svg?react";
import Cycling from "@/assets/pictos/cycling.svg?react";
import Commute from "@/assets/pictos/commute.svg?react";
import Swimming from "@/assets/pictos/swimming.svg?react";
import CrossTraining from "@/assets/pictos/cross-training.svg?react";
import Yoga from "@/assets/pictos/yoga.svg?react";
import Rest from "@/assets/pictos/rest.svg?react";
import RunnerFullBody from "@/assets/pictos/runner-full-body.svg?react";
import type { ComponentType } from "react";
import { pictogram } from "./pictogram";
import { cn } from "@/lib/utils";
import type { IconProps } from "@/components/icons";

const RUN = pictogram(Run);
const CYCLING = pictogram(Cycling);
const SWIMMING = pictogram(Swimming);
const STRENGTH = pictogram(RunnerFullBody);
const CROSS = pictogram(CrossTraining);

/**
 * One mapping for the sport glyphs outside the catalogue categories: the
 * disciplines (running, cycling, swimming, strength), the activity kinds of
 * `lib/activitySession` (commute, yoga, rest, cross_training) and the
 * activity journal's `other`. Call sites keep a Record of keys and reuse
 * these components, so no screen keeps its own copy.
 */
export const ACTIVITY_ICONS = {
  run: RUN,
  running: RUN,
  cycling: CYCLING,
  commute: pictogram(Commute),
  swimming: SWIMMING,
  strength: STRENGTH,
  cross_training: CROSS,
  other: CROSS,
  yoga: pictogram(Yoga),
  rest: pictogram(Rest),
} satisfies Record<string, ComponentType<IconProps>>;

export type ActivityIconKey = keyof typeof ACTIVITY_ICONS;

/** Point pictograms stay legible from 20px. */
export function ActivityIcon({ name, size = 20, className }: { name: ActivityIconKey; size?: number; className?: string }) {
  const Icon = ACTIVITY_ICONS[name];
  return <Icon size={Math.max(20, size)} className={cn("zn-cat-icon", className)} />;
}
