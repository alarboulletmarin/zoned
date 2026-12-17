// Cycle de course : 8 images, sol fixe, la couleur traîne derrière le trait.
import * as R from "./rig.mjs";
const A = R.GROUND - R.ANKLE, cx = 180, mix = (a, b, t) => a + (b - a) * t;
function foot(p) {
  p = ((p % 1) + 1) % 1;
  if (p < .31) return { at: [cx + mix(62, -46, p / .31), A], rot: 0, down: true, k: -14 };
  const t = (p - .31) / .69, e = t * t * (3 - 2 * t);
  return { at: [cx + mix(-46, 62, e) - 34 * Math.sin(Math.PI * t) * (1 - t), A - 50 * Math.sin(Math.PI * Math.min(1, t * 1.06)) ** .9], rot: t < .12 ? mix(20, 60, t / .12) : mix(60, -16, (t - .12) / .88), down: false, k: mix(-34, -22, t) };
}
export function frame(p) {
  const air = Math.cos(4 * Math.PI * (p - .4)), b = { cx, cy: 160 - 9 * air, w: 166 - 5 * air, h: 142 + 7 * air, rot: 7, tail: .05, lag: [-12, 6 + 6 * air] }, m = R.mapper(b), sw = Math.sin(2 * Math.PI * (p + .05));
  const f1 = foot(p), f2 = foot(p + .5), contact = f1.down || f2.down;
  return (contact ? "" : R.shadow(cx, 56)) + R.arm(m([.85, .2]), [cx + 108 - 10 * sw, b.cy - 22 + 24 * sw], 28) + R.leg(m([-.02, .85]), f2.at, f2.k, f2) + R.leg(m([.04, .85]), f1.at, f1.k, f1) + R.body(b, { eyes: "dot", mouth: "smile" }) + R.arm(m([-.4, .3]), [cx - 96 + 22 * sw, b.cy + 40 - 14 * Math.abs(sw)], -28);
}
export const N = 8, frames = [...Array(N)].map((_, i) => frame(i / N));
export const runCycle = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 40 280 270" fill="none"><style>.pr{opacity:0;animation:pr .64s steps(1,end) infinite}.pr:nth-of-type(1){opacity:1}@keyframes pr{0%{opacity:1}12.5%,100%{opacity:0}}@media(prefers-reduced-motion:reduce){.pr{animation:none}}</style>` + frames.map((f, i) => `<g class="pr" style="animation-delay:${((i - N) * .08).toFixed(2)}s">${f}</g>`).join("") + `</svg>`;
