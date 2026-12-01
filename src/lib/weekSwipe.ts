/**
 * Le glissé d'une semaine à l'autre, en chiffres : l'axe, ce que le contenu
 * suit, et ce que le relâcher décide. Le geste lui-même est `useWeekPager`.
 */

/** Sous cette distance, le doigt n'a pas encore choisi : un tap reste un tap. */
const LOCK = 10;
/** À cette distance, le relâcher change de semaine. */
const COMMIT = 60;
/** Un coup sec change de semaine avant la distance, en px par ms. */
const FLICK = 0.4;
const FLICK_MIN = 24;
/** Aux bornes, le contenu résiste. */
const RESISTANCE = 0.25;

/** L'axe du geste, une fois pour toutes ; `null` tant qu'il n'est pas décidé. */
export function swipeAxis(dx: number, dy: number): "x" | "y" | null {
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  if (Math.max(x, y) < LOCK) return null;
  return x > y ? "x" : "y";
}

/** Vers la gauche, la semaine suivante : la semaine visée, sans borne. */
const toward = (dx: number, week: number) => (dx < 0 ? week + 1 : week - 1);
const inPlan = (week: number, total: number) => week >= 1 && week <= total;

/** De combien le contenu se décale sous le doigt. */
export function swipeOffset(dx: number, week: number, total: number): number {
  return inPlan(toward(dx, week), total) ? dx : dx * RESISTANCE;
}

/** La semaine qui se découvre sous le doigt : après à gauche, avant à droite ; `null` aux bornes et au repos. */
export function neighbourWeek(x: number, week: number, total: number): number | null {
  const next = toward(x, week);
  return x !== 0 && inPlan(next, total) ? next : null;
}

/**
 * Au changement de semaine, le contenu de `to` prend la place de celui de
 * `from` : où poser la piste pour que rien ne bouge à l'écran. `span` sépare
 * deux semaines.
 */
export function landingOffset(x: number, from: number, to: number, span: number): number {
  return x + (to > from ? span : -span);
}

/**
 * La semaine où l'on est au relâcher : une de plus, une de moins, ou la même
 * (trop court, borne, ou doigt reparti en arrière). `velocity` en px par ms.
 */
export function swipeTarget(dx: number, velocity: number, week: number, total: number): number {
  const speed = velocity * Math.sign(dx);
  const commits = speed > -FLICK && (Math.abs(dx) >= COMMIT || (Math.abs(dx) >= FLICK_MIN && speed >= FLICK));
  const target = toward(dx, week);
  return commits && inPlan(target, total) ? target : week;
}
