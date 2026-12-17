import Today from "@/assets/pictos/today.svg?react";
import Plan from "@/assets/pictos/plan.svg?react";
import Weeks from "@/assets/pictos/weeks.svg?react";
import Sessions from "@/assets/pictos/sessions.svg?react";
import Calculators from "@/assets/pictos/calculators.svg?react";
import Learn from "@/assets/pictos/learn.svg?react";
import RacePace from "@/assets/pictos/race-pace.svg?react";
import type { ComponentType } from "react";
import type { IconProps } from "@/components/icons";
import { pictogram } from "@/components/domain/pictogram";

/** Section id (navigation.ts) to its Point pictogram. A section without one gets an empty box. */
const NAV_PICTOS: Record<string, ComponentType<IconProps>> = {
  today: pictogram(Today),
  plan: pictogram(Plan),
  weeks: pictogram(Weeks),
  sessions: pictogram(Sessions),
  numbers: pictogram(Calculators),
  raceSim: pictogram(RacePace),
  understand: pictogram(Learn),
};

/**
 * A fixed box, so the icon never shifts the layout (CLS), and so a row
 * without a pictogram still lines up with the others. Decorative: the label
 * is always visible beside it.
 */
export function NavIcon({ id, size }: { id: string; size: number }) {
  const Icon = NAV_PICTOS[id];
  return (
    <span className="zn-navicon" style={{ inlineSize: size, blockSize: size }}>
      {Icon && <Icon size={size} />}
    </span>
  );
}
