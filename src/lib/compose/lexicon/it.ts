import type { Lexicon } from "./types";

const UNITS = ["zero", "uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci", "undici", "dodici", "tredici", "quattordici", "quindici", "sedici", "diciassette", "diciotto", "diciannove"];
const TENS = ["", "", "venti", "trenta", "quaranta", "cinquanta", "sessanta", "settanta", "ottanta", "novanta"];
function below100(n: number): string {
  if (n < 20) return UNITS[n];
  const ten = TENS[Math.floor(n / 10)];
  const unit = n % 10;
  return unit === 0 ? ten : (unit === 1 || unit === 8 ? ten.slice(0, -1) : ten) + UNITS[unit];
}

const lexicon: Lexicon = {
  spell(n) {
    if (n === 1) return ["uno", "un", "una"];
    if (n < 100) return [below100(n)];
    const head = `${n < 200 ? "" : UNITS[Math.floor(n / 100)]}cento`;
    return n % 100 === 0 ? [head] : [head + below100(n % 100), `${head} ${below100(n % 100)}`];
  },
  thousand: { word: "mila", one: ["mille"], glue: "" },
  article: ["un", "una", "uno"],
  durations: { "mezz'ora": 1800, "mezza ora": 1800, "un quarto d'ora": 900, "tre quarti d'ora": 2700, "mezzo minuto": 30 },
  half: ["e mezza", "e mezzo"],
  hour: ["ora", "ore"],
  minute: ["minuto", "minuti"],
  second: ["secondo", "secondi", "sec"],
  kilometre: ["chilometro", "chilometri", "kms"],
  metre: ["metro", "metri", "mt"],
  times: ["volte", "volta", "per", "ripetute da", "ripetizioni da", "ripetute di", "ripetizioni di", "serie da", "serie di"],
  zone: ["zona"],
  zones: {
    1: ["molto facile", "molto lento", "piano", "lentissimo"],
    2: ["facile", "lento", "corsa lenta", "corsa facile", "corsa", "corsetta", "fondo lento", "tranquillo", "fondo"],
    3: ["medio", "tempo", "ritmo medio"],
    4: ["soglia", "alla soglia", "in soglia"],
    5: ["veloce", "forte", "veloci", "vam", "vo2max", "rapido"],
    6: ["sprint", "massimo", "al massimo", "a tutta"],
  },
  warmup: ["riscaldamento"],
  cooldown: ["defaticamento"],
  rec: ["recupero", "recuperi", "rec", "riposo", "pausa", "trotto"],
  lap: ["fino al tasto lap", "tasto lap", "libero", "libera", "lap"],
  strides: ["allunghi", "allungo"],
  countable: ["allunghi", "allungo", "sprint", "salite", "salita"],
  drills: ["andature"],
  hill: ["in salita", "salita", "salite", "collina"],
  walk: ["camminata", "camminando", "camminare", "cammino", "di camminata", "al passo"],
  race: ["ritmo", "passo", "ritmo gara", "andatura"],
  halfMarathon: ["mezza maratona", "mezza", "mezzamaratona"],
  marathon: ["maratona"],
  percent: ["per cento", "percento"],
  percentOf: ["della", "della mia", "di"],
  vma: ["vam", "vo2max"],
  perKm: ["al km", "al chilometro", "a km", "per km"],
  at: ["a", "al"],
  within: ["in"],
  to: ["a", "o"],
  link: ["e", "con", "poi", "di", "da", "un", "una", "tra", "fra"],
  then: ["poi", "e", "dopo", "infine", "quindi", "seguito da", "finire", "fine"],
  filler: ["di", "da", "a", "al", "alla", "in", "con", "il", "lo", "la", "le", "i", "gli", "per", "ogni", "tra", "fra", "l", "serie", "ripetuta", "ripetute", "ripetizione", "ripetizioni", "blocco", "blocchi", "ritmo", "passo", "circa", "sforzo", "progressivo", "continuo", "allenamento", "seduta", "faccio", "correre", "corro", "un", "una", "uno", "molto", "bene", "zona", "km"],
};
export default lexicon;
