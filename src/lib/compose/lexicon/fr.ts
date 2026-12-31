import type { Lexicon } from "./types";

const UNITS = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix sept", "dix huit", "dix neuf"];
const TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante", "quatre vingt", "quatre vingt"];

function below100(n: number): string[] {
  if (n === 1) return ["un", "une"];
  if (n < 20) return [UNITS[n]];
  const ten = Math.floor(n / 10);
  const rest = ten === 7 || ten === 9 ? n - (ten - 1) * 10 : n % 10;
  if (rest === 0) return ten === 8 ? ["quatre vingt", "quatre vingts"] : [TENS[ten]];
  const regional = ten === 7 ? [`septante${n % 10 ? ` ${UNITS[n % 10]}` : ""}`] : ten === 9 ? [`nonante${n % 10 ? ` ${UNITS[n % 10]}` : ""}`] : [];
  if (rest === 1) return [`${TENS[ten]} et un`, `${TENS[ten]} et une`, `${TENS[ten]} un`, `${TENS[ten]} une`];
  if (rest === 11) return [`${TENS[ten]} et onze`, `${TENS[ten]} onze`, ...regional];
  return [`${TENS[ten]} ${UNITS[rest]}`, ...regional];
}

const lexicon: Lexicon = {
  spell(n) {
    if (n < 100) return below100(n);
    const hundreds = Math.floor(n / 100);
    const head = hundreds === 1 ? ["cent"] : [`${UNITS[hundreds]} cent`, `${UNITS[hundreds]} cents`];
    return n % 100 === 0 ? head : head.flatMap((h) => below100(n % 100).map((r) => `${h} ${r}`));
  },
  thousand: { word: "mille", one: ["mille"], glue: " " },
  article: ["un", "une"],
  durations: { "demi heure": 1800, "quart d'heure": 900, "trois quarts d'heure": 2700, "demi minute": 30 },
  half: ["et demie", "et demi"],
  hour: ["heure", "heures"],
  minute: ["minute", "minutes", "mins"],
  second: ["seconde", "secondes", "secs"],
  kilometre: ["kilomètre", "kilomètres", "kms", "kilo", "kilos", "bornes"],
  metre: ["mètre", "mètres"],
  times: ["fois", "séries de", "séries d'", "répétitions de", "reps de"],
  zone: ["zone"],
  zones: {
    1: ["calme", "lent", "lente", "doucement", "très facile", "très lent"],
    2: ["facile", "footing", "endurance", "endurance fondamentale", "ef", "tranquille", "cool", "souple"],
    3: ["tempo", "soutenu", "soutenue", "actif", "active"],
    4: ["seuil", "au seuil"],
    5: ["vite", "vma", "rapide", "vo2max", "dur", "fort"],
    6: ["sprint", "sprints", "max", "à fond", "fond"],
  },
  warmup: ["échauffement", "échauf", "mise en route"],
  cooldown: ["retour au calme", "retour calme", "rac"],
  rec: ["récupération", "récup", "récupe", "récups", "repos", "trot", "recovery"],
  lap: ["jusqu'au bouton lap", "jusqu'au lap", "jusqu'à lap", "bouton lap", "libre", "lap", "ouvert", "ouverte"],
  strides: ["lignes droites", "ligne droite", "accélérations", "accélération"],
  countable: ["lignes droites", "ligne droite", "accélérations", "accélération", "sprints", "sprint", "côtes", "côte", "bosses"],
  drills: ["gammes", "éducatifs"],
  hill: ["en côte", "en côtes", "en montée", "en montées", "côte", "côtes", "montée", "montées", "bosse", "bosses"],
  walk: ["en marchant", "en marche", "marche", "marchant", "marché", "marchée", "marcher"],
  race: ["allure", "rythme", "allure du", "rythme du"],
  halfMarathon: ["semi marathon", "semi", "as21"],
  marathon: ["marathon", "am", "as42"],
  percent: ["pour cent", "pourcent"],
  percentOf: ["de la", "de ma", "de"],
  vma: ["vma"],
  perKm: ["au kilo", "au kilomètre", "au km", "par km", "le km"],
  at: ["à"],
  within: ["en"],
  to: ["à", "ou"],
  link: ["et", "avec", "puis", "de", "d'", "un", "une", "entre les", "entre chaque", "entre"],
  then: ["puis", "ensuite", "et", "après", "enfin", "finir", "termine", "terminer", "fin"],
  filler: ["de", "des", "du", "d", "en", "a", "au", "aux", "avec", "le", "la", "les", "l", "entre", "chaque", "série", "séries", "bloc", "blocs", "rep", "reps", "répétition", "répétitions", "je", "fais", "courir", "course", "cours", "on", "allure", "rythme", "sur", "par", "pour", "km", "environ", "intervalle", "intervalles", "fractionné", "fractionnés", "effort", "efforts", "continu", "progressif", "voilà", "euh", "kilo", "dont", "séance", "entraînement", "descente", "descendant", "grosse", "petit", "petite", "bien", "bon", "très", "plus", "faire", "une", "un", "zone"],
};
export default lexicon;
