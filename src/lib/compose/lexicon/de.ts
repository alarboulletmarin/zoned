import type { Lexicon } from "./types";

const UNITS = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn"];
const TENS = ["", "", "zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"];
function below100(n: number): string {
  if (n < 20) return UNITS[n];
  const unit = n % 10;
  return (unit ? `${unit === 1 ? "ein" : UNITS[unit]}und` : "") + TENS[Math.floor(n / 10)];
}

const lexicon: Lexicon = {
  spell(n) {
    if (n === 1) return ["eins", "ein", "eine", "einen", "einem", "einer", "eines"];
    if (n === 2) return ["zwei", "zwo"];
    if (n < 100) return [below100(n)];
    const heads = n < 200 ? ["hundert", "einhundert"] : [`${UNITS[Math.floor(n / 100)]}hundert`];
    return n % 100 === 0 ? heads : heads.map((h) => h + below100(n % 100));
  },
  thousand: { word: "tausend", one: ["tausend", "eintausend"], glue: "" },
  article: ["ein", "eine", "einen", "einem", "einer", "eines"],
  durations: { "halbe stunde": 1800, "eine halbe stunde": 1800, "viertelstunde": 900, "eine viertelstunde": 900, "dreiviertelstunde": 2700, "eine dreiviertelstunde": 2700, "anderthalb stunden": 5400, "eineinhalb stunden": 5400, "halbe minute": 30 },
  half: ["einhalb"],
  hour: ["stunde", "stunden", "std"],
  minute: ["minute", "minuten"],
  second: ["sekunde", "sekunden", "sek"],
  kilometre: ["kilometer", "kilometern"],
  metre: ["meter", "metern"],
  times: ["mal", "wiederholungen", "wiederholungen à", "serien"],
  zone: ["zone"],
  zones: {
    1: ["sehr locker", "ganz locker", "sehr langsam", "ganz langsam"],
    2: ["locker", "lockerer", "lockeres", "lockeren", "langsam", "dauerlauf", "lockerer dauerlauf", "grundlage", "ruhig", "gemütlich", "easy", "joggen", "traben"],
    3: ["zügig", "tempo", "zügiger", "tempolauf", "mittel"],
    4: ["schwelle", "an der schwelle", "schwellentempo"],
    5: ["schnell", "schnelle", "hart", "vo2max", "vvo2max", "flott"],
    6: ["sprint", "sprints", "maximal", "all out", "voll"],
  },
  warmup: ["einlaufen", "aufwärmen", "warmlaufen"],
  cooldown: ["auslaufen", "cool down", "cooldown"],
  rec: ["pause", "pausen", "erholung", "trabpause", "gehpause", "serienpause", "trab", "ruhe"],
  lap: ["bis zur lap taste", "bis lap", "lap taste", "lap", "offen", "frei"],
  strides: ["steigerungen", "steigerung", "steigerungsläufe"],
  countable: ["steigerungen", "steigerung", "steigerungsläufe", "sprints", "sprint", "bergsprints", "hügel", "bergläufe"],
  drills: ["lauf abc", "laufabc", "koordination"],
  hill: ["bergauf", "am berg", "berg", "hügel", "bergsprints", "bergläufe", "berge"],
  walk: ["gehen", "gehend"],
  race: ["renntempo", "tempo", "wettkampftempo", "pace"],
  halfMarathon: ["halbmarathon", "hm", "halbmarathontempo"],
  marathon: ["marathon", "marathontempo"],
  percent: ["prozent"],
  percentOf: ["der", "von", "meiner"],
  vma: ["vvo2max", "vo2max"],
  perKm: ["pro km", "pro kilometer", "je km", "min km", "auf den kilometer"],
  at: ["bei", "mit", "im", "@"],
  within: ["in"],
  to: ["bis", "oder"],
  link: ["und", "mit", "dann", "von", "à", "a", "ein", "eine", "einer", "dazwischen", "je", "jeweils"],
  then: ["dann", "und", "danach", "anschließend", "zum schluss", "abschließend", "gefolgt von", "zuletzt"],
  filler: ["der", "die", "das", "den", "dem", "von", "mit", "im", "in", "bei", "zum", "zur", "am", "an", "auf", "für", "zu", "à", "a", "je", "jede", "jeder", "zwischen", "dazwischen", "serie", "serien", "wiederholung", "wiederholungen", "block", "blöcke", "tempo", "pace", "lauf", "laufen", "laufe", "ich", "ca", "etwa", "belastung", "intervall", "intervalle", "training", "einheit", "sehr", "gut", "dauer", "zone", "km", "ein", "eine", "einen", "einem", "einer"],
};
export default lexicon;
