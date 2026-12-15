import * as R from "./rig.mjs";
const { GROUND, ANKLE, leg, arm, body, mapper, shadow, drop, ticks, line, shape, INK, RED, PAPER, shoe } = R;
const A = GROUND - ANKLE;
const pt = (b, x, y) => mapper(b)([x, y]);
export const poses = {};
const pose = (n, label, fn, vb) => (poses[n] = { label, svg: R.svg(fn(), vb) });

// ---- les six zones : le corps s'étire, la couleur prend du retard
pose("zone-1", "Z1", () => { const b = { cx: 180, cy: 188, w: 186, h: 122, rot: -2, lag: [0, 0] };
  return arm(pt(b, .9, .1), [296, 224], 14) + leg(pt(b, -.3, .8), [112, 258], -8, { rot: 22, down: false }) + leg(pt(b, .25, .8), [222, A], -10) + body(b, { eyes: "closed", mouth: "small" }) + arm(pt(b, -.62, .3), [84, 236], -22); });
pose("zone-2", "Z2", () => { const b = { cx: 180, cy: 172, w: 166, h: 144, rot: 3, lag: [-6, 4] };
  return arm(pt(b, .85, .2), [286, 164], 26) + leg(pt(b, -.2, .8), [112, 250], -22, { rot: 38, down: false }) + leg(pt(b, .2, .8), [214, A], -14) + body(b, { eyes: "dot", mouth: "smile" }) + arm(pt(b, -.5, .3), [88, 214], -26); });
pose("zone-3", "Z3", () => { const b = { cx: 182, cy: 162, w: 168, h: 144, rot: 8, tail: .06, lag: [-12, 5] };
  return arm(pt(b, .85, .2), [296, 138], 30) + leg(pt(b, -.25, .8), [96, 236], -26, { rot: 52, down: false }) + leg(pt(b, .2, .8), [222, A], -16) + body(b, { eyes: "dot", mouth: "flat" }) + arm(pt(b, -.5, .35), [76, 190], -32); });
pose("zone-4", "Z4", () => { const b = { cx: 188, cy: 156, w: 168, h: 142, rot: 12, tail: .16, pinch: .1, lag: [-18, 5], band: true };
  return arm(pt(b, .85, .2), [304, 132], 32) + leg(pt(b, -.25, .8), [84, 228], -30, { rot: 62, down: false }) + leg(pt(b, .2, .8), [234, A], -18) + body(b, { eyes: "focus", mouth: "flat", at: [.26, .08] }) + arm(pt(b, -.45, .4), [74, 186], -34) + drop(96, 62, .95, -60); });
pose("zone-5", "Z5", () => { const b = { cx: 200, cy: 150, w: 170, h: 136, rot: 13, tail: .34, pinch: .22, lag: [-27, 2], band: true };
  return leg(pt(b, -.4, .7), [72, 222], -32, { rot: 74, down: false }) + arm(pt(b, .85, .2), [316, 116], 34) + leg(pt(b, .2, .85), [256, A], -20) + body(b, { eyes: "focus", mouth: "grit", at: [.24, .06] }) + arm(pt(b, -.35, .45), [92, 200], -30) + drop(82, 52, .9, -65) + ticks([14, 128, 44, 131], [7, 160, 37, 160]); });
pose("zone-6", "Z6", () => { const b = { cx: 214, cy: 136, w: 172, h: 128, rot: 10, tail: .62, pinch: .38, lag: [-38, -2], band: true };
  return shadow(204, 78) + leg(pt(b, -.5, .6), [78, 214], -30, { rot: 82, down: false }) + leg(pt(b, .35, .8), [306, 226], -34, { rot: -24, down: false }) + arm(pt(b, .85, .15), [330, 92], 34) + body(b, { eyes: "squint", mouth: "open", at: [.22, -.02] }) + arm(pt(b, -.2, .5), [124, 196], -24) + ticks([8, 92, 36, 96], [6, 148, 30, 146], [16, 178, 46, 174]); });

// ---- les états
pose("sleep", "Repos", () => { const b = { cx: 196, cy: 240, w: 204, h: 104, lag: [0, 0] };
  const z = (x, y, s, r) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="${R.ZP}" fill="${INK}"/>`;
  return line("M104 246Q84 240 66 252M104 268Q84 272 66 272", 13) + shoe([54, 252], -80, false) + body(b, { eyes: "closed", mouth: "o", at: [.34, -.12], s: .95 }) + line("M150 232Q150 262 190 262", 11) + `<circle cx="192" cy="262" r="10.5" fill="${INK}"/>` + z(252, 168, .05, -8) + z(276, 132, .072, 6) + z(304, 84, .1, -6); });
pose("plank", "Gainage", () => { const b = { cx: 200, cy: 204, w: 230, h: 98, rot: -9, lag: [-2, 7] };
  return line("M112 236Q86 244 66 260", 13) + shoe([58, 264], 58, true) + line("M240 240Q232 270 238 288H286", 12) + `<circle cx="290" cy="288" r="11" fill="${INK}"/>` + body(b, { eyes: "squint", mouth: "wob", at: [.5, -.16], s: .95 }) + drop(330, 128, .95, 24) + drop(346, 164, .7, 40) + line("M116 146Q124 138 132 146T148 146", 6) + line("M170 130Q178 122 186 130T202 130", 6); });
pose("stretch", "Étirement", () => { const b = { cx: 176, cy: 176, w: 132, h: 164, lean: 74, lag: [-6, 4] };
  return arm(pt(b, -.5, -.35), [282, 62], 46) + leg(pt(b, -.4, .8), [120, A], 6, { flip: true }) + leg(pt(b, .4, .8), [222, A], -6) + body(b, { eyes: "happy", mouth: "smile", at: [.12, -.3], rot: 18 }) + arm(pt(b, .72, .25), [262, 236], -26) + ticks([66, 92, 84, 108], [100, 58, 112, 78], [50, 134, 72, 140]); });
pose("wonder", "Rien trouvé", () => { const b = { cx: 156, cy: 174, w: 160, h: 148, rot: -5, lag: [5, 5] };
  return arm(pt(b, .8, .35), [250, 226], 22) + leg(pt(b, -.25, .85), [116, A], 4) + leg(pt(b, .3, .85), [192, A], -4) + body(b, { eyes: "up", mouth: "wob", at: [.2, .06] }) + arm(pt(b, -.5, .3), [56, 218], -30)
   + line("M262 84Q262 50 294 50T326 82Q326 102 298 112V124", 15) + `<path transform="translate(298 154)" d="M0-14C11-14 16-9 16 0S11 14 0 14S-16 9-16 0S-11-14 0-14Z" fill="${RED}"/>`; });
pose("lost", "404", () => { const b = { cx: 116, cy: 176, w: 150, h: 138, rot: 2 }, c = { cx: 322, cy: 170, w: 150, h: 138, rot: 8 }, o = R.outline(b);
  return arm(pt(b, .8, .1), [222, 150], 20) + leg(pt(b, -.25, .85), [78, A], 4) + leg(pt(b, .3, .85), [146, A], -4) + `<path d="${o}" fill="${PAPER}"/>` + line(o) + R.face(b, { eyes: "big", mouth: "o", at: [.24, -.06] }).replaceAll("#171614", INK).replaceAll("#F6F5F2", PAPER) + arm(pt(b, -.55, .3), [26, 224], -28)
   + leg(pt(c, -.25, .7), [262, 250], -22, { rot: 44, down: false }) + leg(pt(c, .25, .7), [362, A], -14) + `<path d="${R.outline(c)}" fill="${RED}"/>` + ticks([226, 98, 206, 92], [238, 72, 224, 56]); }, "0 0 430 320");
pose("finish", "Arrivée", () => { const b = { cx: 180, cy: 152, w: 162, h: 148, rot: -6, lag: [-4, 13] };
  return shadow(180, 62) + arm(pt(b, -.7, -.35), [72, 52], -20) + arm(pt(b, .7, -.35), [280, 40], 20) + leg(pt(b, -.35, .8), [108, 246], 26, { rot: 30, down: false, flip: true }) + leg(pt(b, .35, .8), [252, 238], -26, { rot: -26, down: false })
   + body(b, { eyes: "happy", mouth: "open", at: [.06, -.22] }) + shape("M66 180Q122 214 180 206T306 168L312 192Q246 232 182 232T66 206Z", PAPER, 7) + line("M106 197V219M140 206V230M176 207V232M212 204V229M248 194V219M282 179V206", 7) + ticks([150, 42, 146, 20], [184, 38, 186, 14], [218, 42, 226, 22]); });
pose("hill", "Côte", () => { const b = { cx: 150, cy: 136, w: 156, h: 140, rot: 12, lag: [-10, 9], band: true };
  return shape("M16 306L344 176V306Z", INK, 10) + leg(pt(b, -.35, .75), [78, 246], 6, { rot: -21 }) + leg(pt(b, .45, .75), [236, 184], -44, { rot: -21 }) + arm(pt(b, .85, .1), [280, 104], 28) + body(b, { eyes: "worry", mouth: "o", at: [.2, .12] }) + arm(pt(b, -.5, .35), [46, 168], -28) + drop(82, 38, .9, -50); });
pose("trail", "Trail", () => { const b = { cx: 182, cy: 122, w: 160, h: 140, rot: -8, lag: [-10, 9] };
  const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-96L30-46H16L40-8H-40L-16-46H-30Z" fill="${INK}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M0-10V10" stroke="${INK}" stroke-width="12"/></g>`;
  const m = mapper(b);
  return tree(48, 290, .9) + tree(316, 290, .9) + shape("M120 298Q124 268 156 264Q180 248 206 262Q240 266 244 298Z", INK, 6) + leg(pt(b, -.4, .75), [84, 182], 22, { rot: 52, down: false }) + leg(pt(b, .4, .75), [276, 166], -20, { rot: -26, down: false }) + arm(pt(b, .82, .3), [306, 122], 20) + body(b, { eyes: "big", mouth: "open", at: [.2, .1], s: .9 }) + arm(pt(b, -.6, .2), [66, 120], -20)
   + (() => { const p = [[-.9, -.42], [-.84, -.75], [-.5, -1.04], [0, -1.12], [.5, -1.04], [.84, -.75], [.9, -.42]].map(m); const t = [m([.9, -.42]), m([1.36, -.36]), m([1.4, -.22]), m([.4, -.28]), m([-.9, -.42])]; return shape(R.smooth(p, false) + "L" + t.slice(1).map(q => q.map(n => n.toFixed(1)).join(" ")).join("L") + "Z", PAPER, 7.5); })(); });
pose("drink", "Ravito", () => { const b = { cx: 170, cy: 174, w: 162, h: 148, rot: -14, lag: [5, 6] };
  return leg(pt(b, -.15, .85), [134, A], 4) + leg(pt(b, .4, .8), [204, A], -4) + body(b, { eyes: "closed", mouth: null, at: [.18, -.2] })
   + `<g transform="translate(232 138) rotate(-128)">` + shape("M-20 16Q-20 4-11 2H11Q20 4 20 16V66Q20 76 10 76H-10Q-20 76-20 66Z", PAPER, 7.5) + shape("M-9 2V-10H9V2Z", INK, 6) + `<path d="M-16 34H16V70H-16Z" fill="${RED}"/>` + `</g>` + arm(pt(b, .35, .55), [258, 144], -40) + arm(pt(b, -.75, .2), [72, 222], -30) + drop(300, 52, .8, 10) + drop(322, 88, .65, 30); });
pose("lift", "Renforcement", () => { const b = { cx: 180, cy: 190, w: 182, h: 124, lag: [0, 11] };
  return line("M36 66Q180 42 324 66", 10) + shape("M30 36Q30 28 38 28H46Q54 28 54 36V100Q54 108 46 108H38Q30 108 30 100Z", INK, 6) + shape("M306 36Q306 28 314 28H322Q330 28 330 36V100Q330 108 322 108H314Q306 108 306 100Z", INK, 6) + shape("M62 48H74V90H62Z", RED, 7) + shape("M286 48H298V90H286Z", RED, 7)
   + arm(pt(b, -.8, -.2), [106, 58], -16) + arm(pt(b, .8, -.2), [254, 58], 16) + leg(pt(b, -.45, .75), [112, A], 16, { flip: true }) + leg(pt(b, .45, .75), [248, A], -16) + body(b, { eyes: "squint", mouth: "grit", at: [0, -.06] }) + drop(286, 140, .8, 40) + drop(76, 140, .8, -40); });
pose("point", "Annotation", () => { const b = { cx: 150, cy: 174, w: 160, h: 146, rot: 4, lag: [-5, 4] };
  return leg(pt(b, -.25, .85), [114, A], 4) + leg(pt(b, .3, .85), [184, A], -4) + body(b, { eyes: "dot", mouth: "smile", at: [.3, -.1] }) + arm(pt(b, -.72, .2), [72, 226], -34) + line("M222 180Q262 190 296 156L318 136", 12)+`<circle cx="296" cy="157" r="11" fill="${INK}"/>` + ticks([326, 96, 334, 78], [346, 122, 364, 114]); }, "0 0 380 320");

// ---- le duo : la lettre et son point
export const duo = (pose["x"], R.svg(
  leg([118, 226], [44, 238], -26, { rot: 48, down: false }) + arm([170, 150], [250, 154], 30) + leg([176, 236], [196, A], -14) + R.zed(66, 240, .33, { skew: -9 }) + arm([112, 170], [34, 168], -30)
  + (() => { const b = { cx: 384, cy: 176, w: 148, h: 130, rot: 6, lag: [-10, 4], tail: .04 }; return `<g transform="translate(0 0)">` + arm(pt(b, .85, .2), [482, 160], 26) + leg(pt(b, -.25, .8), [314, 246], -24, { rot: 46, down: false }) + leg(pt(b, .25, .8), [424, A], -14) + body(b, { eyes: "happy", mouth: "open", at: [.2, -.16], s: .9 }) + arm(pt(b, -.5, .35), [300, 206], -26) + `</g>`; })(), "0 0 510 310"));
poses.duo = { label: "Le duo", svg: duo };
