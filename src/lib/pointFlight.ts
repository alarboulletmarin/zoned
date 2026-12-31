/**
 * Le vol du Point quand on le lâche au-dessus du plan de l'accueil : il garde
 * l'élan de la main, retombe, et la première barre qu'il touche est la semaine
 * choisie. Unités : px et secondes, `y` vers le haut depuis le pied des barres.
 */

export interface Spot {
  x: number;
  y: number;
}

/** Une image du vol, en secondes. */
export const FLIGHT_STEP = 1 / 60;
const GRAVITY = 2600;
/* Un lancer de toute sa force monte d'un peu plus que le graphique, pas de tout l'écran. */
const MAX_ACROSS = 1800;
const MAX_UP = 1100;
/** Ce qui reste de l'élan après un bord du graphique. */
const BOUNCE = -0.35;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** La semaine au-dessus de laquelle on est. */
export function weekAt(x: number, width: number, total: number): number {
  return clamp(Math.floor((x / width) * total), 0, total - 1);
}

/**
 * Le vol, image par image, et la semaine où il finit. La dernière image est le
 * milieu de la barre : l'écart est réparti sur tout le vol, sans à-coup à la fin.
 */
export function flightOf(from: Spot, push: Spot, width: number, tops: number[]): { path: Spot[]; week: number } {
  let { x, y } = from;
  let across = clamp(push.x, -MAX_ACROSS, MAX_ACROSS);
  let up = clamp(push.y, -MAX_UP, MAX_UP);
  const path: Spot[] = [from];
  do {
    x += across * FLIGHT_STEP;
    up -= GRAVITY * FLIGHT_STEP;
    y += up * FLIGHT_STEP;
    if (x < 0 || x > width) {
      x = clamp(x, 0, width);
      across *= BOUNCE;
    }
    path.push({ x, y });
  } while (y > tops[weekAt(x, width, tops.length)]);

  const week = weekAt(x, width, tops.length);
  const off = { x: ((week + 0.5) / tops.length) * width - x, y: tops[week] - y };
  const last = path.length - 1;
  return {
    week,
    path: path.map((p, i) => ({ x: clamp(p.x + (off.x * i) / last, 0, width), y: p.y + (off.y * i) / last })),
  };
}
