// Pictogrammes 48 × 48. Une masse d'encre, et toujours le même point vermillon, à la même taille.
import { ZP } from "./rig.mjs";
const I = "currentColor", R = "var(--accent,#E8452A)";
const s = (d, w = 6) => `<path d="${d}" fill="none" stroke="${I}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const f = (d, w = 3) => `<path d="${d}" fill="${I}" stroke="${I}" stroke-width="${w}" stroke-linejoin="round"/>`;
const dot = (x, y) => `<path transform="translate(${x} ${y})" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="${R}"/>`;
const P = {
  // séances
  recovery: ["Récupération", s("M5 17C7 45 41 45 43 17") + dot(24, 21.5)],
  endurance: ["Endurance", s("M25.5 12H16A12 12 0 0 0 16 36H32A12 12 0 0 0 43.500 27") + dot(39, 14)],
  tempo: ["Tempo", s("M18 12.500H30L42.500 42.500H5.500Z", 5.5) + s("M30 14L34 5", 5) + dot(24, 30.5)],
  threshold: ["Seuil", s("M5 20H11M37 20H43") + s("M6 42C17 42 22 39 23.500 33") + dot(24, 20)],
  vma_intervals: ["VMA", f("M6 22H12V42H6ZM21 22H27V42H21ZM36 22H42V42H36Z", 4) + dot(24, 10)],
  long_run: ["Sortie longue", s("M8 42H30A8 8 0 0 0 30 26H18A8 8 0 0 1 18 10H25") + dot(38, 10)],
  hills: ["Côtes", f("M6 42L42 20V42Z", 5) + dot(18, 16.5)],
  fartlek: ["Fartlek", s("M5 40C6 22 14 22 15 40C17 8 27 8 29 40C30 30 33 27 36 27") + dot(39, 14)],
  race_pace: ["Allure course", s("M8 42V20Q8 8 20 8H28Q40 8 40 20V42", 7) + dot(24, 35)],
  mixed: ["Mixte", f("M8 8H18V18H8Z", 5) + f("M35 7L42 19H28Z", 5) + `<circle cx="13" cy="35" r="6.500" fill="none" stroke="${I}" stroke-width="6"/>` + dot(35, 35)],
  assessment: ["Test", `<circle cx="24" cy="28" r="15" fill="none" stroke="${I}" stroke-width="6"/>` + s("M19 5H29") + s("M39 10L42 13", 6) + dot(24, 28)],
  trail: ["Trail", f("M15.500 5L24.500 19H20.500L27.500 33H3.500L10.500 19H6.500Z", 4) + s("M15.500 34V43") + dot(39, 37.5)],
  // renforcement
  runner_full_body: ["Corps entier", `<path d="M15 19H33C40 24 43 31 41 38Q39 43 34 43H14Q9 43 7 38C5 31 8 24 15 19ZM12 31C12 38.92 15.84 42 24 42S36 38.92 36 31S32.16 20 24 20S12 23.08 12 31Z" fill="${I}" fill-rule="evenodd" stroke="${I}" stroke-width="3" stroke-linejoin="round"/>` + s("M15.500 18L13 10Q13 6.500 17 6.500H31Q35 6.500 35 10L32.500 18", 5.5) + dot(24, 31)],
  runner_lower: ["Jambes", s("M8 13H18", 8) + s("M31 28L28 39H40", 8) + dot(33, 14)],
  runner_core: ["Gainage", `<path d="M24 7A17 17 0 0 1 24 41M24 41A17 17 0 0 1 24 7" fill="none" stroke="${I}" stroke-width="8" stroke-dasharray="41 12.400" stroke-dashoffset="-6"/>` + dot(24, 24)],
  runner_upper: ["Haut du corps", s("M6 8H42", 7) + s("M14 10C14 17 15 20 18 23.500M34 10C34 17 33 20 30 23.500", 5.5) + dot(24, 36)],
  plyometrics: ["Pliométrie", f("M25 28H42V42H25Z", 5) + s("M7 41C7 25 11 17 19 13.500", 5.5) + dot(33.5, 13)],
  mobility: ["Mobilité", s("M7 41C7 18 18 8 34 8") + s("M7 41H41", 6) + dot(38, 22)],
  prehab: ["Prévention", `<path transform="rotate(-38 24 24)" d="M12.500 11H35.500A13 13 0 0 1 35.500 37H12.500A13 13 0 0 1 12.500 11ZM12.500 14V34H35.500V14Z" fill="${I}" fill-rule="evenodd"/>` + dot(24, 24)],
  // activités hors catalogue
  run: ["Course", s("M27 21L21 31L31 34L28 43M20 32L15 39H6M13 24L19 18L27 20L33 26H39", 5) + dot(34, 10)],
  cycling: ["Vélo", `<circle cx="10.5" cy="36" r="7" fill="none" stroke="${I}" stroke-width="5"/>` + `<circle cx="37.5" cy="36" r="7" fill="none" stroke="${I}" stroke-width="5"/>` + s("M24 36L27 28.500L18 24.500L25 16L32 23.500H37", 5) + dot(36, 8.5)],
  commute: ["Trajet boulot", s("M17 13V10Q17 6 21 6H27Q31 6 31 10V13", 5) + `<path d="M9 15H39Q43 15 43 19V38Q43 42 39 42H9Q5 42 5 38V19Q5 15 9 15ZM12 28.5C12 36.42 15.84 39.5 24 39.5S36 36.42 36 28.5S32.16 17.5 24 17.5S12 20.58 12 28.5Z" fill="${I}" fill-rule="evenodd" stroke="${I}" stroke-width="3" stroke-linejoin="round"/>` + dot(24, 28.5)],
  swimming: ["Natation", s("M4 28C9 22 13 22 18 28S28 34 33 28S39 22 44 28M4 40C9 34 13 34 18 40S28 46 33 40S39 34 44 40", 5) + dot(32, 12)],
  cross_training: ["Autre activité", s("M8.500 8.500L13.500 13.500M39.500 8.500L34.500 13.500M8.500 39.500L13.500 34.500M39.500 39.500L34.500 34.500", 8) + dot(24, 24)],
  yoga: ["Yoga", s("M8 31C13 30 14 21 19 21H29C34 21 35 30 40 31", 5) + f("M20 22H28L29 33H19Z", 4) + s("M9 41C18 41 20 37 24 37S30 41 39 41") + dot(24, 9)],
  rest: ["Repos", s("M21 7H40L22 28H41", 7) + dot(11, 37) + s("M25 41H41")],
  // navigation
  today: ["Aujourd'hui", s("M5 35H43") + s("M14 43H34", 5.5) + s("M24 4.500V8M8 12L11.500 15.500M40 12L36.500 15.500", 5) + dot(24, 22)],
  weeks: ["Semaines", `<circle cx="7" cy="17" r="4.500" fill="${I}"/>` + `<circle cx="18.3" cy="17" r="4.500" fill="${I}"/>` + `<circle cx="29.7" cy="17" r="4.500" fill="${I}"/>` + `<circle cx="41" cy="17" r="4.500" fill="${I}"/>` + `<circle cx="9" cy="33" r="4.500" fill="${I}"/>` + `<circle cx="21" cy="33" r="4.500" fill="${I}"/>` + dot(36, 33)],
  sessions: ["Séances", s("M25 11H42M7 25H42M7 39H32") + dot(11, 11)],
  plan: ["Plan", `<rect x="6" y="9" width="36" height="33" rx="7" fill="none" stroke="${I}" stroke-width="6"/>` + s("M16 4V11M32 4V11") + s("M15.500 21H16.500") + dot(28, 29)],
  calculators: ["Calculateurs", s("M6 36A18 18 0 1 1 42 36") + s("M24 33L33 21", 6) + dot(24, 35)],
  learn: ["Comprendre", f("M5 20C12 18 19 20 24 24C29 20 36 18 43 20V40C36 38 29 39 24 43C19 39 12 38 5 40Z", 4) + dot(24, 10)],
  // concepts
  finish: ["Jour de course", s("M9 6V43") + f("M13 8H40L33 17L40 26H13Z", 4) + dot(26, 38)],
  glossary: ["Glossaire", s("M5.500 41.500L15.500 7L25.500 41.500M9.500 30H21.500", 6.5) + dot(39, 38)],
  science: ["Science", s("M17 5.500H31") + `<path d="M20 8H28V14L43 36Q45 43 38 43H10Q3 43 5 36L20 14ZM12 32C12 39.92 15.84 43 24 43S36 39.92 36 32S32.16 21 24 21S12 24.08 12 32Z" fill="${I}" fill-rule="evenodd" stroke="${I}" stroke-width="3" stroke-linejoin="round"/>` + dot(24, 32)],
  mind: ["Mécanisme", `<path d="M22 5C12 5 7 12 7 20C7 27 10 30 12 33V43H29V37H33Q37 37 37 33V28L41 26L37 18C36 10 31 5 22 5ZM10 20C10 27.92 13.84 31 22 31S34 27.92 34 20S30.16 9 22 9S10 12.08 10 20Z" fill="${I}" fill-rule="evenodd" stroke="${I}" stroke-width="3" stroke-linejoin="round"/>` + dot(22, 20)],
  tip: ["Conseil", s("M16 33C8 26 9 7 24 7S40 26 32 33Z", 5) + s("M18 42H30") + dot(24, 20)],
  caffeine: ["Caféine", s("M6 11H33V27Q33 40 19.500 40Q6 40 6 27Z", 5) + s("M34 17H36Q43 17 43 23.500T36 30H33", 5) + dot(19.5, 24.5)],
  water: ["Hydratation", s("M24 5C32 15 38.500 22 38.500 29.500A14.500 14.500 0 0 1 9.500 29.500C9.500 22 16 15 24 5Z", 5) + dot(24, 29.5)],
  food: ["Alimentation", f("M6 24H42C42 35 34 42 24 42S6 35 6 24Z", 4) + dot(24, 11)],
  goal: ["Objectif", s("M24.500 11.300A15.500 15.500 0 1 0 36.700 23.500") + s("M31 17L36.500 11.500V5M36.500 11.500H43", 5) + dot(21.5, 26.5)],
  effort: ["Intensité", f("M26 4L7 27H19L16 44L36 20H24Z", 4) + dot(38, 37)],
  watch: ["Montre", `<rect x="8.500" y="11.500" width="31" height="25" rx="7" fill="none" stroke="${I}" stroke-width="5"/>` + f("M18 8L19 4H29L30 8ZM18 40L19 44H29L30 40Z") + dot(24, 24)],
  suggest: ["Suggestion", `<path d="M10 6H38Q43 6 43 11V30Q43 35 38 35H24L13 44V35H10Q5 35 5 30V11Q5 6 10 6ZM12 20.5C12 28.42 15.84 31.5 24 31.5S36 28.42 36 20.5S32.16 9.5 24 9.5S12 12.58 12 20.5Z" fill="${I}" fill-rule="evenodd" stroke="${I}" stroke-width="3" stroke-linejoin="round"/>` + dot(24, 20.5)],
};
export const pictos = Object.fromEntries(Object.entries(P).map(([k, [label, g]]) => [k, { label, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">${g}</svg>` }]));
