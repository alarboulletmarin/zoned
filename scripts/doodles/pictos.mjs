// Pictogrammes 48 × 48. Une masse d'encre, et toujours le même point vermillon, à la même taille.
import { ZP } from "./rig.mjs";
const I = "currentColor", R = "var(--accent,#E8452A)";
const s = (d, w = 6) => `<path d="${d}" fill="none" stroke="${I}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const f = (d, w = 3) => `<path d="${d}" fill="${I}" stroke="${I}" stroke-width="${w}" stroke-linejoin="round"/>`;
const dot = (x, y) => `<path transform="translate(${x} ${y})" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="${R}"/>`;
const P = {
  // séances
  recovery: ["Récupération", s("M5 17C7 45 41 45 43 17") + dot(24, 25.5)],
  endurance: ["Endurance", s("M30 12H16A12 12 0 0 0 16 36H32A12 12 0 0 0 43.500 27") + dot(39, 14)],
  tempo: ["Tempo", f("M17 8H31L41 42H7Z", 5) + `<path d="M24 34L38 9" stroke="var(--picto-paper,#F6F5F2)" stroke-width="11" stroke-linecap="round"/>` + s("M24 35L40 6", 5) + dot(33, 18)],
  threshold: ["Seuil", s("M5 20H11M37 20H43") + s("M6 42C17 42 22 39 23.500 33") + dot(24, 20)],
  vma_intervals: ["VMA", f("M6 22H12V42H6ZM21 22H27V42H21ZM36 22H42V42H36Z", 4) + dot(24, 10)],
  long_run: ["Sortie longue", s("M8 42H30A8 8 0 0 0 30 26H18A8 8 0 0 1 18 10H25") + dot(38, 10)],
  hills: ["Côtes", f("M6 42L42 20V42Z", 5) + dot(19, 18)],
  fartlek: ["Fartlek", s("M5 40C6 22 14 22 15 40C17 8 27 8 29 40C30 30 33 27 36 27") + dot(39, 14)],
  race_pace: ["Allure course", s("M8 42V20Q8 8 20 8H28Q40 8 40 20V42", 7) + dot(24, 35)],
  mixed: ["Mixte", f("M8 8H18V18H8Z", 5) + f("M35 7L42 19H28Z", 5) + `<circle cx="13" cy="35" r="6.500" fill="none" stroke="${I}" stroke-width="6"/>` + dot(35, 35)],
  assessment: ["Test", `<circle cx="24" cy="28" r="15" fill="none" stroke="${I}" stroke-width="6"/>` + s("M19 5H29") + s("M39 10L42 13", 6) + dot(24, 28)],
  trail: ["Trail", f("M18 5L28 19H23L32 33H4L13 19H8Z", 4) + s("M18 34V43", 6) + dot(38, 37)],
  // renforcement
  runner_full_body: ["Corps entier", f("M15 20H33C39 25 42 31 40 37Q38 42 33 42H15Q10 42 8 37C6 31 9 25 15 20Z", 4) + s("M16 21L13 11Q13 7 18 7H30Q35 7 35 11L32 21", 6) + dot(24, 31)],
  runner_lower: ["Jambes", s("M7 13H22", 8) + s("M31 25L27 39H40", 8) + dot(33, 14)],
  runner_core: ["Gainage", `<path d="M24 7A17 17 0 0 1 24 41M24 41A17 17 0 0 1 24 7" fill="none" stroke="${I}" stroke-width="8" stroke-dasharray="41 12.400" stroke-dashoffset="-6"/>` + dot(24, 24)],
  runner_upper: ["Haut du corps", s("M6 8H42", 7) + s("M14 10C14 22 16 25 20 28M34 10C34 22 32 25 28 28", 5.5) + dot(24, 33)],
  plyometrics: ["Pliométrie", f("M25 28H42V42H25Z", 5) + s("M7 41C7 22 14 14 24 12", 5.5) + dot(33.5, 13)],
  mobility: ["Mobilité", s("M7 41C7 18 18 8 34 8") + s("M7 41H41", 6) + dot(38, 22)],
  prehab: ["Prévention", `<g transform="rotate(-38 24 24)"><rect x="1" y="13" width="46" height="22" rx="11" fill="${I}"/><rect x="14.500" y="13" width="19" height="22" fill="var(--picto-paper,#F6F5F2)"/><path d="M14.500 13V35M33.500 13V35" stroke="${I}" stroke-width="2"/><path d="M14 15H34M14 33H34" stroke="${I}" stroke-width="4"/></g>` + dot(24, 24)],
  // activités hors catalogue
  run: ["Course", f("M5 38V12H15L19 22C24 27 31 27 37 30Q43 32 43 38Z", 4) + dot(14, 29)],
  cycling: ["Vélo", `<circle cx="11" cy="33" r="8" fill="none" stroke="${I}" stroke-width="5"/><circle cx="37" cy="33" r="8" fill="none" stroke="${I}" stroke-width="5"/>` + s("M11 33L22 19H30L37 33", 5) + dot(24, 8)],
  commute: ["Vélotaf", `<circle cx="11" cy="35" r="8" fill="none" stroke="${I}" stroke-width="5"/><circle cx="37" cy="35" r="8" fill="none" stroke="${I}" stroke-width="5"/>` + s("M11 35L21 22H31L37 35", 5) + f("M9 6H25V20H9Z", 4) + dot(37, 11)],
  swimming: ["Natation", s("M4 28C9 22 13 22 18 28S28 34 33 28S39 22 44 28M4 40C9 34 13 34 18 40S28 46 33 40S39 34 44 40", 5) + dot(32, 12)],
  cross_training: ["Entraînement croisé", s("M24 24C18 12 5 12 5 24S18 36 24 24S42 36 43 24S30 12 24 24Z", 6) + dot(24, 24)],
  yoga: ["Yoga", f("M24 17C31 25 31 35 24 43C17 35 17 25 24 17Z", 3) + s("M6 24C16 25 21 33 22 41M42 24C32 25 27 33 26 41", 5) + dot(24, 8)],
  rest: ["Repos", s("M8 12H29L8 38H30", 6) + dot(38, 12)],
  // navigation
  today: ["Aujourd'hui", s("M5 35H43") + s("M14 43H34", 5.5) + s("M24 5V10M8 12L11.500 15.500M40 12L36.500 15.500", 5) + dot(24, 24)],
  weeks: ["Semaines", s([34, 26, 30, 22, 32, 38, 28].map((y, i) => `M${6 + 6 * i} 42V${y}`).join(""), 4) + dot(24, 8)],
  sessions: ["Séances", s("M22 11H42M7 25H42M7 39H32") + dot(11, 11)],
  plan: ["Plan", `<rect x="6" y="9" width="36" height="33" rx="7" fill="none" stroke="${I}" stroke-width="6"/>` + s("M16 4V11M32 4V11") + s("M15 22H17", 6) + dot(31, 30)],
  calculators: ["Calculateurs", s("M6 36A18 18 0 1 1 42 36") + s("M24 33L33 21", 6) + dot(24, 35)],
  learn: ["Comprendre", f("M5 20C12 18 19 20 24 24C29 20 36 18 43 20V40C36 38 29 39 24 43C19 39 12 38 5 40Z", 4) + dot(24, 10)],
};
export const pictos = Object.fromEntries(Object.entries(P).map(([k, [label, g]]) => [k, { label, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">${g}</svg>` }]));
