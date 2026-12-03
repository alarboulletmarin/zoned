/* zones.mjs, les six figures de la planche des zones.
 *
 * Le même corps, à partir de l'allure du duo (Z2 est le duo, à un degré près).
 * De Z3 à Z6 la foulée s'allonge, le genou avant monte, les bras se plient et
 * travaillent, le buste s'incline à peine. La jambe arrière pousse : elle reste
 * presque tendue, jamais repliée à 90 degrés.
 *
 * Les six sortent dans UN cadre commun : même échelle par construction, et la
 * page n'a aucune largeur à recopier.
 *
 *   bun scripts/doodles/zones.mjs
 */
import { writeFileSync } from "node:fs";
import { Figure, strokeBottom, svg } from "./rig.mjs";
import { levelStand, plantForward } from "./pose-tools.mjs";

const OUT = new URL("../../src/assets/doodles/", import.meta.url).pathname;

/* Degrés, horaire positif. Une hanche positive recule le pied. */
export const ZONES = [
  // Z1 marche : deux appuis, petit pas, bras bas.
  { walk: -50, pose: { head: 1, torso: 1, standHip: 16, backArm: -22, backElbow: -30, frontArm: -4, frontElbow: 148 } },
  // Z2 l'allure du duo.
  { pose: { torso: 1 } },
  { pose: { head: -2, torso: 4, standHip: 9, standKnee: 3, leadHip: -6, leadKnee: 1, backArm: 5, backElbow: 5, frontArm: -7, frontElbow: -3 } },
  { pose: { head: -3, torso: 7, standHip: 16, standKnee: 6, leadHip: -11, leadKnee: 2, backArm: 10, backElbow: 11, frontArm: -14, frontElbow: -5 } },
  { pose: { head: -4, torso: 9, standHip: 22, standKnee: 9, leadHip: -16, leadKnee: 5, backArm: 15, backElbow: 17, frontArm: -21, frontElbow: -6 } },
  { pose: { head: -5, torso: 11, standHip: 28, standKnee: 12, leadHip: -20, leadKnee: 9, backArm: 20, backElbow: 23, frontArm: -28, frontElbow: -7 } },
];

const figures = ZONES.map(({ walk, pose }) => {
  const f = new Figure().pose(pose);
  levelStand(f);
  if (walk !== undefined) plantForward(f, { knee: walk });
  const accents = walk === undefined ? [] : [Figure.LEAD_SOLE];
  return { f, accents };
});

/* Le cadre commun : chaque figure centrée sur son trait, toutes les semelles
   d'appui sur la même ordonnée. */
const nums = (paths) => paths.flatMap((p) => p.d.match(/-?\d+(?:\.\d+)?/g).map(Number));
const extent = (paths, axis) => {
  const v = nums(paths).filter((_, i) => i % 2 === axis);
  return [Math.min(...v), Math.max(...v)];
};
const accentY = (paths) => strokeBottom(paths.filter((p) => p.accent).map((p) => p.d));

for (const fig of figures) {
  const p = fig.f.paths(fig.accents);
  const [x0, x1] = extent(p, 0);
  fig.f.translate(-(x0 + x1) / 2, -accentY(p));
  fig.paths = fig.f.paths(fig.accents);
}

const PAD = 6;
const half = Math.max(...figures.map((g) => Math.max(...extent(g.paths, 0).map(Math.abs)))) + PAD;
const top = Math.min(...figures.map((g) => extent(g.paths, 1)[0])) - PAD;
const bottom = Math.max(...figures.map((g) => strokeBottom(g.paths.map((p) => p.d)))) + 1.2;
const viewBox = [-half, top, 2 * half, bottom - top].map((v) => v.toFixed(1)).join(" ");

figures.forEach((g, i) => {
  const under = strokeBottom(g.paths.map((p) => p.d)) - accentY(g.paths);
  if (under > 0.5) throw new Error(`Z${i + 1} : ${under.toFixed(1)} unités de trait sous l'appui`);
  const [P, flex] = [g.f.P, (a, b, c) => {
    const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
    return 180 - Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * 180 / Math.PI);
  }];
  const knees = [flex(P[53], P[54], P[55]), flex(P[2], P[1], P[0])];
  // le genou arrière pointe vers l'avant : à droite de la droite hanche-cheville.
  const [h, k, a] = [P[2], P[1], P[0]];
  if (k[0] < h[0] + ((a[0] - h[0]) * (k[1] - h[1])) / (a[1] - h[1])) throw new Error(`Z${i + 1} : genou arrière à l'envers`);
  if (knees[0] > 85 || knees[1] > 45) throw new Error(`Z${i + 1} : genoux à ${knees.map((k) => k.toFixed(0))}`);
  writeFileSync(`${OUT}zone-${i + 1}.svg`, svg(g.paths).replace(/viewBox="[^"]+"/, `viewBox="${viewBox}"`));
  console.log(`→ zone-${i + 1}.svg  largeur ${(extent(g.paths, 0)[1] - extent(g.paths, 0)[0]).toFixed(0)}  genoux ${knees.map((k) => k.toFixed(0)).join(" / ")}`);
});
console.log("cadre commun", viewBox);
