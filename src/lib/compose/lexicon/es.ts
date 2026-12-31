import type { Lexicon } from "./types";

const UNITS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve"];
const TWENTIES = ["veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
const TENS = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const HUNDREDS = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];
function below100(n: number): string[] {
  if (n === 1) return ["uno", "un", "una"];
  if (n < 20) return [UNITS[n]];
  if (n < 30) return n === 21 ? ["veintiuno", "veintiún", "veintiuna"] : [TWENTIES[n - 20]];
  const ten = TENS[Math.floor(n / 10)];
  return n % 10 ? below100(n % 10).map((u) => `${ten} y ${u}`) : [ten];
}

const lexicon: Lexicon = {
  spell(n) {
    if (n < 100) return below100(n);
    if (n === 100) return ["cien"];
    const head = HUNDREDS[Math.floor(n / 100)];
    return n % 100 ? below100(n % 100).map((r) => `${head} ${r}`) : [head];
  },
  thousand: { word: "mil", one: ["mil"], glue: " " },
  article: ["un", "una"],
  durations: { "media hora": 1800, "un cuarto de hora": 900, "cuarto de hora": 900, "tres cuartos de hora": 2700, "medio minuto": 30 },
  half: ["y media", "y medio"],
  hour: ["hora", "horas"],
  minute: ["minuto", "minutos"],
  second: ["segundo", "segundos", "seg"],
  kilometre: ["kilómetro", "kilómetros", "kms"],
  metre: ["metro", "metros"],
  times: ["veces", "vez", "por", "series de", "repeticiones de"],
  zone: ["zona"],
  zones: {
    1: ["muy suave", "muy lento", "muy fácil"],
    2: ["suave", "fácil", "rodaje", "rodaje suave", "trote suave", "lento", "tranquilo", "cómodo", "carrera continua"],
    3: ["tempo", "medio", "ritmo medio", "moderado"],
    4: ["umbral", "al umbral"],
    5: ["rápido", "rápida", "rápidos", "fuerte", "vam", "vo2máx"],
    6: ["esprint", "esprints", "sprint", "sprints", "máximo", "a tope", "a fondo"],
  },
  warmup: ["calentamiento", "calentar"],
  cooldown: ["vuelta a la calma", "enfriamiento"],
  rec: ["recuperación", "recuperaciones", "recuperando", "recu", "rec", "descanso", "pausa", "trote"],
  lap: ["hasta el botón lap", "hasta lap", "botón lap", "libre", "lap"],
  strides: ["progresivos", "progresivo", "rectas"],
  countable: ["progresivos", "progresivo", "rectas", "esprints", "esprint", "sprints", "sprint", "cuestas", "cuesta"],
  drills: ["técnica", "técnica de carrera"],
  hill: ["en cuesta", "en cuestas", "cuesta arriba", "cuesta", "cuestas", "en subida", "subida", "subidas"],
  walk: ["caminando", "caminar", "andando", "caminata"],
  race: ["ritmo", "ritmo de", "ritmo de carrera"],
  halfMarathon: ["media maratón", "media", "medio maratón"],
  marathon: ["maratón"],
  percent: ["por ciento"],
  percentOf: ["de la", "de mi", "de"],
  vma: ["vam", "vo2máx"],
  perKm: ["por km", "por kilómetro", "el km", "el kilómetro", "al kilómetro"],
  at: ["a", "al"],
  within: ["en"],
  to: ["a", "o"],
  link: ["y", "con", "luego", "de", "un", "una", "entre"],
  then: ["luego", "y", "después", "por último", "finalmente", "seguido de", "terminar", "acabar", "fin"],
  filler: ["de", "a", "al", "en", "con", "el", "la", "los", "las", "del", "por", "para", "cada", "entre", "serie", "series", "repetición", "repeticiones", "bloque", "bloques", "ritmo", "aproximadamente", "unos", "esfuerzo", "continuo", "progresivo", "entrenamiento", "sesión", "hago", "correr", "corro", "un", "una", "muy", "bien", "zona", "km"],
};
export default lexicon;
