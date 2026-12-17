// Gréement du Point : le point final de "zoned.", avec des jambes.
// Repère y vers le bas, sol à y = GROUND, le personnage regarde à droite.
export const GROUND = 300, OUT = 8;
export const INK = "currentColor", RED = "var(--accent,#E8452A)", PAPER = "var(--doodle-paper,#F6F5F2)", FACE = "#171614";
const r = (n) => +n.toFixed(1), P = (p) => `${r(p[0])} ${r(p[1])}`, N = 2.55;
const se = (t) => { const c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** (2 / N), Math.sign(s) * Math.abs(s) ** (2 / N)]; };

// Déformation du point : taille, traînée arrière, inclinaison, rotation, courbure.
export function mapper(b) {
  const { cx, cy, w = 164, h = 144, rot = 0, tail = 0, pinch = 0, skew = 0, bend = 0 } = b;
  const a = rot * Math.PI / 180, C = Math.cos(a), S = Math.sin(a);
  return ([x, y]) => {
    if (x < 0) { const k = -x; y *= 1 - pinch * k * k; x *= 1 + tail; }
    let X = x * w / 2, Y = y * h / 2;
    X -= skew * Y; Y += bend * (X / (w / 2)) ** 2 * 20; X += (b.lean || 0) * ((1 - y) / 2) ** 2;
    return [cx + X * C - Y * S, cy + X * S + Y * C];
  };
}
export function smooth(pts, closed = true) {
  const n = pts.length, g = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = "M" + P(pts[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    d += `C${P([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${P([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${P(c)}`;
  }
  return d + (closed ? "Z" : "");
}
export const line = (d, w = OUT, c = INK, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
export const shape = (d, f, w = OUT, c = INK, x = "") => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${x}/>`;
const fill = (d, f) => `<path d="${d}" fill="${f}"/>`;

const hose = (a, b, k) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return `M${P(a)}Q${P([m[0] + dy / l * k, m[1] - dx / l * k])} ${P(b)}`; };

// Chaussure : semelle vermillon quand elle touche le sol, papier quand elle vole.
export function shoe([x, y], rot = 0, down = true, flip = false) {
  return `<g transform="translate(${r(x)} ${r(y)})${rot ? ` rotate(${r(rot)})` : ""}${flip ? " scale(-1 1)" : ""}">` +
    shape("M-14-9C-19 0-20 8-18 15H39C40 6 33 2 24 0C16-2 12-5 10-10Z", PAPER, 6.5) +
    shape("M-19 14H38Q43 14 43 19.5T37 25H-16Q-22 25-22 19.5T-19 14Z", down ? RED : PAPER, 6.5) +
    line("M15-1L10 5M23 1L18 7", 4.5) + `</g>`;
}
export const ANKLE = 28.2; // cheville au-dessus du sol, trait compris
export const leg = (hip, foot, k = 18, o = {}) => line(hose(hip, foot, k), 13) + shoe(foot, o.rot, o.down ?? true, o.flip);
export const arm = (a, b, k = 14) => line(hose(a, b, k), 11) + `<circle cx="${r(b[0])}" cy="${r(b[1])}" r="10.5" fill="${INK}"/>`;

const EYES = {
  peek: () => line("M-27-3Q-17 8-8-3", 7, FACE) + `<ellipse cx="17" cy="-1" rx="7" ry="9"/>`,
  wink: () => `<ellipse cx="-17" cy="0" rx="7" ry="11"/>` + line("M8 4Q17-9 27 4", 7, FACE),
  dot: () => `<ellipse cx="-17" cy="0" rx="7" ry="11"/><ellipse cx="17" cy="0" rx="7" ry="11"/>`,
  big: () => `<ellipse cx="-19" cy="-2" rx="10" ry="14"/><ellipse cx="19" cy="-2" rx="10" ry="14"/><circle cx="-15.500" cy="-7" r="3.600" fill="#F6F5F2"/><circle cx="22.500" cy="-7" r="3.600" fill="#F6F5F2"/>`,
  up: () => `<ellipse cx="-15" cy="-8" rx="7" ry="10"/><ellipse cx="18" cy="-8" rx="7" ry="10"/>`,
  happy: () => line("M-27 4Q-17-12-8 4M8 4Q17-12 27 4", 7, FACE),
  closed: () => line("M-27-3Q-17 8-8-3M8-3Q17 8 27-3", 7, FACE),
  focus: () => `<ellipse cx="-16" cy="2" rx="7" ry="9"/><ellipse cx="18" cy="2" rx="7" ry="9"/>` + line("M-29-15L-9-9M11-9L31-15", 7, FACE),
  squint: () => line("M-27-9L-11 0L-27 9M29-9L13 0L29 9", 7, FACE),
  worry: () => `<ellipse cx="-16" cy="2" rx="6.500" ry="9"/><ellipse cx="18" cy="2" rx="6.500" ry="9"/>` + line("M-28-12L-12-18M14-18L30-12", 6.5, FACE),
};
const MOUTH = {
  smile: () => line("M-11 21Q1 33 13 21", 7, FACE),
  small: () => line("M-5 23Q1 28 7 23", 7, FACE),
  flat: () => line("M-8 25H10", 7, FACE),
  o: () => `<ellipse cx="2" cy="26" rx="6.500" ry="7.500"/>`,
  wob: () => line("M-14 26Q-8 19-2 26T10 26T20 24", 6.5, FACE),
  open: () => `<path d="M-16 18H20Q20 42 2 42T-16 18Z"/><path d="M-8 37Q2 28 12 37Q8 42 2 42T-8 37Z" fill="#F6F5F2"/>`,
  grit: () => `<rect x="-17" y="17" width="38" height="18" rx="8"/><path d="M-11 22H15V30H-11Z" fill="#F6F5F2"/>` + line("M-2 21V31M7 21V31", 3, FACE),
};
export function face(b, f) {
  const m = mapper(b), at = m(f.at || [0.22, -0.08]);
  return `<g fill="${FACE}" transform="translate(${P(at)}) rotate(${r((b.rot || 0) + (f.rot || 0))}) scale(${f.s || 1})">${EYES[f.eyes || "dot"]()}${f.mouth === null ? "" : MOUTH[f.mouth || "smile"]()}</g>`;
}
export const outline = (b) => { const m = mapper(b), p = []; for (let i = 0; i < 20; i++) p.push(m(se(i / 20 * 2 * Math.PI))); return smooth(p); };

// Le bandeau épouse le corps, quelles que soient ses déformations.
export function band(b, y0 = -0.66, y1 = -0.36) {
  const m = mapper(b), ex = (y) => (1 - Math.abs(y) ** N) ** (1 / N), top = [], bot = [];
  for (let i = -4; i <= 4; i++) { const u = i / 4, s = 0.09 * (1 - u * u); top.push(m([u * ex(y0), y0 + s])); bot.unshift(m([u * ex(y1), y1 + s])); }
  const k = m([-ex(-0.5), -0.5]);
  return shape(`M${P(k)}q-22-16-40-5q12 4 17 13q-16 1-22 13q22 6 43-10Z`, PAPER, 6.5) + shape(smooth(top, false) + "L" + smooth(bot, false).slice(1) + "Z", PAPER, 6.5);
}
// Le corps : l'encre d'abord, la couleur en retard de `lag`.
export function body(b, f, extra = "") {
  const d = outline(b), [lx, ly] = b.lag || [-7, 5];
  return fill(d, PAPER) + `<path d="${d}" fill="${RED}" transform="translate(${lx} ${ly})"/>` + line(d) + (b.band ? band(b) : "") + (f ? face(b, f) : "") + extra;
}
export const shadow = (cx, rx = 60) => `<ellipse cx="${r(cx)}" cy="${GROUND - 5}" rx="${r(rx)}" ry="6" fill="${INK}"/>`;
export const drop = (x, y, s = 1, rot = 0) => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0-13C7-4 9 1 9 5A9 9 0 0 1-9 5C-9 1-7-4 0-13Z" fill="${INK}"/>`;
export const ticks = (...l) => line(l.map(([a, b, c, d]) => `M${a} ${b}L${c} ${d}`).join(""), 7);

// La lettre Z du logo, deuxième personnage.
export const ZP = "M20 0L20-136L271-392L271-398L25-398L25-528L460-528L460-391L209-134L209-130L463-130L463 0Z";
export function zed(x, y, s, { skew = 0, eyes = "dot", rot = 0 } = {}) {
  const e = { dot: `<ellipse cx="300" cy="-463" rx="21" ry="33"/><ellipse cx="392" cy="-463" rx="21" ry="33"/>`, closed: `<path d="M268-470Q300-434 330-470M362-470Q394-434 424-470" fill="none" stroke="${PAPER}" stroke-width="22" stroke-linecap="round"/>`, happy: `<path d="M268-448Q300-496 330-448M362-448Q394-496 424-448" fill="none" stroke="${PAPER}" stroke-width="22" stroke-linecap="round"/>` }[eyes];
  return `<g transform="translate(${x} ${y}) rotate(${rot}) skewX(${skew}) scale(${s})"><path d="${ZP}" fill="${INK}" stroke="${INK}" stroke-width="26" stroke-linejoin="round"/><g fill="${PAPER}">${e}</g></g>`;
}
export const svg = (inner, vb = "0 0 360 320") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="none">${inner}</svg>`;
