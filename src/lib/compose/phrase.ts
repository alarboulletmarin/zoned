/**
 * La phrase d'un coureur, lue et écrite. Pur : sans DOM, sans réseau.
 *
 * La grammaire est ici et vaut pour toutes les langues ; les mots viennent du
 * lexique (`lexicon/`, lecture) et de `words.ts` (écriture). Voir
 * `docs/creation-seance.md`.
 */
import { formatDecimal } from "@/lib/i18n-utils";
import type { SupportedLanguage } from "@/i18n/languages";
import type { RacePace, WorkoutPhaseKey, WorkoutRepeatUnit, WorkoutStepSegment } from "@/types";
import type { Lexicon } from "./lexicon/types";
import { WORDS } from "./words";

/** Temps en secondes, distance en mètres, ou jusqu'au bouton Lap. */
export type Quantity = ["t", number] | ["d", number] | ["l"];
/** Zone (et bas de plage), allure en s/km, % de VMA, allure de course, ou rien de dit. */
export type Target = ["z", number] | ["z", number, number] | ["p", number] | ["v", number] | ["r", RacePace] | ["n"];
export interface Step {
  k: "s"; q: Quantity; tg: Target; rec: boolean; walk: boolean; hill: boolean; note: string;
  /** Le segment d'où vient l'étape : ce qui n'a pas été modifié est repris de lui. */
  src?: WorkoutStepSegment;
  /** La phase où la séance d'origine le rangeait (premier niveau seulement). */
  ph?: WorkoutPhaseKey;
}
export interface Loop {
  k: "r"; n: number; b: Item[];
  /** Entre deux tours. */
  r: Item[] | null;
  /** `null` : la séance d'origine n'en donnait pas. */
  unit?: WorkoutRepeatUnit | null;
  ph?: WorkoutPhaseKey;
}
export type Item = Step | Loop;

/** [% de VMA, zone] de chaque allure de course. */
export const RACES: Record<RacePace, [number, number]> = { "5k": [95, 5], "10k": [90, 4], half: [85, 4], marathon: [80, 3] };
const MID: Record<number, number> = { 1: 58, 2: 68, 3: 80, 4: 89, 5: 97, 6: 110 };
const MILE = 1609;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// ── Lecture : les mots, devenus des expressions ──

const FOLD: Record<string, string> = { "’": "'", "′": "'", "ʼ": "'", "″": '"', "“": '"', "”": '"', "×": "x", "ß": "s", "ø": "o", "ł": "l", "œ": "o", "æ": "a" };
/** Une lettre pour une lettre : les positions restent celles du texte tapé. */
const norm = (text: string) => text.split("").map((c) => {
  const low = c.toLowerCase();
  if (/\p{Pd}|\u2212/u.test(c)) return "-";
  return (FOLD[low] ?? (low.normalize("NFD") || " ")).charAt(0).replace(/[^\S\n]/, " ");
}).join("");

/** L'un de ces mots, en entier. Un mot fini par une apostrophe se colle au suivant. */
const one = (words: readonly string[], extra = "") => {
  const list = [...new Set(words.map(norm))].sort((a, b) => b.length - a.length)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&").replace(/[ -]+/g, "[ -]+").replace(/'/g, "' ?") + (w.endsWith("'") ? "" : "(?![a-z])"));
  return `(?:${[...(extra ? [`(?:${extra})(?![a-z])`] : []), ...list].join("|") || "(?!)"})`;
};

type Reader = ReturnType<typeof compile>;
const readers = new WeakMap<Lexicon, Reader>();
const readerOf = (lexicon: Lexicon) => {
  let reader = readers.get(lexicon);
  if (!reader) readers.set(lexicon, (reader = compile(lexicon)));
  return reader;
};

function compile(x: Lexicon) {
  const numbers = new Map<string, number>();
  const say = (words: string, n: number) => { const key = norm(words).replace(/-/g, " "); if (!numbers.has(key)) numbers.set(key, n); };
  for (let n = 0; n < 1000; n++) for (const w of x.spell(n)) say(w, n);
  for (let k = 1; k <= 42; k++) for (let rest = 0; rest < 1000; rest += 100) {
    const heads = k === 1 ? x.thousand.one : x.spell(k).map((w) => w + x.thousand.glue + x.thousand.word);
    for (const head of heads) for (const tail of rest ? x.spell(rest) : [""]) say(tail ? head + x.thousand.glue + tail : head, k * 1000 + rest);
  }
  /** L'allemand colle le nombre et "fois" : `fünfmal`. */
  const glued = new Map<string, number>();
  if (!x.thousand.glue) for (let n = 1; n < 100; n++) for (const w of x.spell(n)) for (const t of x.times) glued.set(norm(w + t), n);
  const hour = one(x.hour, "h");
  const minute = `(?:${one(x.minute, "min|mn")}|'(?!'))`;
  const second = `(?:${one(x.second, "secs?|s")}|"|'')`;
  const km = one(x.kilometre, "kms?|k");
  const metre = one(x.metre, "m");
  const mile = one(x.mile ?? []);
  const race = one(x.race);
  const at = one(x.at);
  const five = `(?:5|${one(x.spell(5))})`;
  const ten = `(?:10|${one(x.spell(10))})`;
  const kmRace = `${km}(?! */? *h(?![a-z]))`;
  const re = (s: string) => new RegExp(s, "y");
  const { spell: _spell, thousand: _thousand, zones: byZone, durations, ...lists } = x;
  const vocabulary = [...Object.values(lists).flat(), ...Object.values(byZone).flat(), ...Object.keys(durations)].flatMap((w) => norm(w).split(" "));
  const zone = `(?:z|${x.zone.map(norm).join("|")})`;
  return {
    numbers,
    glued,
    article: new Set(x.article.map(norm)),
    durations: Object.entries(x.durations).map(([w, sec]) => [re(one([w])), sec] as const),
    half: re(` *${one(x.half)}`),
    hour: re(hour), minute: re(minute), second: re(second), km: re(km), metre: re(metre), mile: re(mile),
    unit: re(` *(?:${hour}|${minute}|${second}|${km}|${metre}|${mile})`),
    decimalUnit: `(?= *(?:${hour}|${minute}|${km}|${mile}))`,
    metreAhead: `(?= *${metre})`,
    /** Derrière `1 min 30`, ce qui dirait que 30 commence autre chose. */
    notTail: re(` *(?:x(?=[ \\d(])|\\*|${one(x.times)}|${one(x.percent)}|%|:|'|/|- *\\d|${km}|${metre}|${mile}|${hour})`),
    times: re(`[ -]*(?:x(?=[ \\d(a-z]|$)|\\*|${one(x.times)}|(?= ?${one(x.countable)}))`),
    of: re(`(?:${one(x.link.filter((w) => !x.then.includes(w)))} *)*`),
    pace: re(`@? *(\\d{1,2}) *[:'] *(\\d{2}) *"? *(?:/ *km?(?![a-z])|${one(x.perKm)})`),
    speed: /(\d+(?:[.,]\d+)?) *(?:km *\/? *h|kph)(?![a-z])/y,
    percent: re(`(\\d{2,3})(?: *(?:-|${one(x.to)}) *(\\d{2,3}))? *(?:%|${one(x.percent)}) *(?:${one(x.percentOf)})? *(?:${one(x.vma)})?`),
    zoneSpan: re(`${zone} ?([1-6]) *(?:-|/|${one(x.to)}) *(?:${zone})? ?([1-6])(?!\\d)`),
    zoneOne: re(`${zone} ?([1-6])\\+?(?!\\d)`),
    races: ([["5k", five], ["10k", ten]] as const).map(([id, n]) => ({
      id, before: re(`(?:${race}|${at}) +${n} *${kmRace}(?: *${race})?`), after: re(`${n}[ -]*${kmRace}[ -]*${race}`),
    })),
    raceHalf: re(`(?:${race} +)?${one(x.halfMarathon)}(?:[ -]*${race})?`),
    raceFull: re(`(?:${race} +)?${one(x.marathon)}(?:[ -]*${race})?`),
    atPace: re(`(?:${at}|@) *(\\d{1,2}) *[:'] *(\\d{2})"?`),
    within: re(`${one(x.within)} *(?=\\d)`),
    to: one(x.to),
    warmup: re(one(x.warmup)), cooldown: re(one(x.cooldown)),
    rec: re(`(?:${one(x.rec)} *:?|r *[=:]|r(?= *\\d))`),
    lap: re(one(x.lap)), strides: re(one(x.strides)), drills: re(one(x.drills)), hill: re(one(x.hill)), walk: re(one(x.walk)),
    link: re(`${one(x.link)} *`),
    then: re(one(x.then)),
    /** Le mot que `write` met devant une récupération qui n'est pas entre les tours. */
    next: re(one(x.then.slice(0, 1))),
    /** Un mot en cours de frappe : le début d'un mot connu. */
    begins: (typed: string) => vocabulary.some((w) => w.startsWith(typed)),
    zones: ([1, 6, 5, 4, 3, 2] as const).map((z) => [re(one(x.zones[z])), z] as const),
    filler: re(one(x.filler)),
  };
}

interface Context { rep?: boolean; rec?: boolean; slash?: boolean; solo?: boolean }
type Raw = { u: "t" | "d"; v: number } | { u: null; v: number } | { u: "skip" };
/** Une étape en cours de lecture, avec la récupération de `30/30`. */
type Draft = Step & { slash?: Step };
export interface Reading { tree: Item[]; bad: string[] }

/** L'intensité d'une étape quand la phrase n'en dit pas. */
function defaultTarget(q: Quantity, c: Context): Target {
  if (c.rec) return ["z", 1];
  if (!c.rep) return ["z", 2];
  if (q[0] === "t") return ["z", q[1] <= 15 ? 6 : q[1] <= 240 ? 5 : 4];
  if (q[0] === "d") return ["z", q[1] <= 100 ? 6 : q[1] <= 1200 ? 5 : 4];
  return ["z", 5];
}

/** Unité non dite : la lecture la plus courante. */
function settle(raw: Raw, c: Context): Quantity {
  if (raw.u === "skip") return ["t", 0];
  if (raw.u) return [raw.u, raw.v];
  const v = raw.v;
  if (v >= 100) return ["d", v];
  if (c.slash) return ["t", v >= 10 ? v : v * 60];
  if (c.rec) return ["t", v >= 15 ? v : v * 60];
  return ["t", v * 60];
}

/** Lit la phrase avec chaque lexique et garde la lecture où le moins de mots manquent ; à égalité, la première. */
export function parse(text: string, lang: SupportedLanguage, lexicons: readonly Lexicon[]): Reading {
  let best: Reading = { tree: [], bad: [] };
  let score = Infinity;
  for (const lexicon of lexicons) {
    const reading = read(text, readerOf(lexicon), lang);
    const missing = reading.bad.join("").length + (reading.tree.length || !text.trim() ? 0 : 1000);
    if (missing < score) { best = reading; score = missing; }
    if (score === 0) break;
  }
  return best;
}

function read(text: string, L: Reader, lang: SupportedLanguage): Reading {
  const N = norm(text);
  const say = WORDS[lang].phrase;
  const bad: [number, number][] = [];
  let i = 0;
  let guard = 0;
  const m = (r: RegExp) => { r.lastIndex = i; const x = r.exec(N); if (x) i = r.lastIndex; return x; };
  const look = (r: RegExp) => { r.lastIndex = i; return r.exec(N); };
  const ws = () => m(/[ \t]*/y);
  const thousands = new RegExp(`\\d{1,3}(?:[ .,]\\d{3})+${L.metreAhead}`, "y");
  const decimal = new RegExp(`\\d+[.,]\\d+${L.decimalUnit}`, "y");
  const range = new RegExp(`(\\d+) *(?:-|${L.to}) *(?=(\\d+))`, "y");

  function num(): { v: number; art?: boolean } | null {
    let x = m(thousands);
    if (x) return { v: Number(x[0].replace(/[ .,]/g, "")) };
    x = m(decimal) ?? m(/\d+(?:\.\d+)?/y);
    if (x) return { v: parseFloat(x[0].replace(",", ".")) };
    const run = look(/[a-z]+(?:[ -]+[a-z]+){0,8}/y);
    if (!run) return null;
    const words = [...run[0].matchAll(/[a-z]+/g)];
    for (let k = words.length; k > 0; k--) {
      const v = L.numbers.get(words.slice(0, k).map((w) => w[0]).join(" "));
      if (v === undefined) continue;
      i += words[k - 1].index + words[k - 1][0].length;
      const art = k === 1 && L.article.has(words[0][0]);
      if (art) m(/'(?=[a-z])/y); // "un'ora"
      return { v, art };
    }
    return null;
  }
  const peekNum = () => { const at = i; const n = num(); i = at; return n; };

  function qty(c: Context): Raw | null {
    const start = i;
    for (const [r, sec] of L.durations) if (m(r)) return { u: "t", v: sec };
    let x = m(/(\d):(\d{2}):(\d{2})/y);
    if (x) return { u: "t", v: +x[1] * 3600 + +x[2] * 60 + +x[3] };
    x = m(/(\d{1,2})[:'](\d{2})"?(?! *\/)/y);
    if (x) return { u: "t", v: +x[1] * 60 + +x[2] };
    // "8-10 min" : la borne haute. En répétition, "30-30" reste un effort et sa récupération.
    if (!c.rep || c.rec) {
      const at = i;
      const span = m(range);
      if (span && !(+span[1] < +span[2] && (() => { const p = i; m(/\d+/y); const ok = look(L.unit); i = p; return ok; })())) i = at;
    }
    const n = num();
    if (!n) return null;
    ws();
    const tail = (unit: number) => { // "1 min 30", "1 h 15"
      if (m(L.half)) return unit / 2;
      const at = i;
      ws();
      const e = num();
      if (e && !e.art && e.v < 60 && Number.isInteger(e.v) && !look(L.notTail)) {
        const p = i;
        ws();
        if (unit === 60 && look(L.minute)) { i = at; return 0; }
        if (!m(unit === 3600 ? L.minute : L.second)) i = p;
        return e.v * (unit / 60);
      }
      i = at;
      return 0;
    };
    if (m(L.hour)) return { u: "t", v: n.v * 3600 + tail(3600) };
    if (m(L.minute)) return { u: "t", v: n.v * 60 + tail(60) };
    if (m(L.second)) return { u: "t", v: n.v };
    if (m(L.mile)) return { u: "d", v: Math.round(n.v * MILE) };
    if (m(L.km)) return { u: "d", v: Math.round(n.v * 1000) };
    const metre = m(L.metre);
    if (metre) return metres(n.v, metre[0]);
    if (n.art) { i = start; m(/ *[a-z]+/y); return { u: "skip" }; }
    return { u: null, v: n.v };
  }

  /** "10 m" veut dire 10 minutes, "10 mètres" ne laisse pas de doute. */
  function metres(v: number, word: string): Raw {
    return v < 30 && word.trim() === "m" ? { u: "t", v: v * 60 } : { u: "d", v };
  }

  function isRepeat(): number | null {
    const at = i;
    const word = look(/[a-z]+/y);
    const glued = word && L.glued.get(word[0]);
    if (glued) { i += word[0].length; return glued; }
    const n = num();
    if (n && Number.isInteger(n.v) && n.v > 0 && m(L.times)) return Math.min(n.v, 99);
    i = at;
    return null;
  }

  /** La récupération qui suit une répétition : `récup 1 min`, ou `avec 1 min de récup`. */
  function tryRec(c: Context): Item[] | null {
    const at = i;
    const comma = m(/[\s,;]*/y)![0].trim() !== "";
    // "..., puis 1 min récup" : une étape à part, courue une seule fois.
    if (comma && look(L.next)) { i = at; return null; }
    // "avec une minute de récup" : l'article relie, mais c'est aussi le nombre. On essaie à chaque mot.
    for (let g = 0; ; g++) {
      const from = i;
      if (m(L.rec)) break;
      const size = qty({ rec: true });
      ws();
      m(L.of);
      if (m(L.walk)) ws();
      const named = size && size.u !== "skip" && look(L.rec);
      i = from;
      if (named) break;
      if (g === 4 || !m(L.link)) { i = at; return null; }
    }
    ws();
    if (look(/\(/y)) { i++; return items({ rep: true }, true); }
    const s = step({ rec: true, rep: c.rep });
    if (!s) { i = at; return null; }
    return (Array.isArray(s) ? s : [s]).map(({ slash: _, ...x }) => x);
  }

  const mk = (q: Quantity, tg: Target, o: Partial<Step>): Draft =>
    ({ k: "s", q, tg, rec: !!o.rec, walk: !!o.walk, hill: !!o.hill, note: o.note ?? "" });

  function step(c: Context): Draft | Draft[] | null {
    const start = i;
    const wrong = bad.length;
    let q: Quantity | true | null = null; // `true` : une quantité lue, pas encore réglée
    let raw: Raw | null = null;
    let tg: Target | null = null;
    let slash: Raw | null = null;
    let list: Quantity[] | null = null;
    let warm = 0;
    let strides = false;
    let named = false;
    let qAt = i;
    const o: Partial<Step> = { rec: c.rec };
    /** Une allure lue sans dire "au kilo" : sous 2 min/km, c'est le temps sur la distance. */
    const paced = (sec: number, total: boolean) => {
      const metres = raw && raw.u !== "skip" && settle(raw, c)[0] === "d" ? raw.v : 0;
      tg = ["p", (total || sec < 120) && metres ? Math.round(sec / (metres / 1000)) : sec];
    };

    for (;;) {
      if (++guard > 6000) return null;
      ws();
      if (q && look(/[x*] *\d/y)) break;
      if (i >= N.length || look(/[,;\n+)|]|\.(?!\d)/y)) break;
      if (look(/\(/y)) {
        if (!q) break;
        const close = N.indexOf(")", i);
        const end = close < 0 ? N.length : close;
        o.note = text.slice(i + 1, end).trim();
        i = Math.min(N.length, end + 1);
        continue;
      }
      let x: RegExpExecArray | null;
      const raced = L.races.find((e) => m(e.before) ?? (q ? m(e.after) : null));
      if (raced) { tg = ["r", raced.id]; continue; }
      const digit = !/[a-z]/.test(N[i]);
      const ahead = peekNum();
      if (digit || ahead || L.durations.some(([r]) => look(r))) {
        if ((x = m(L.pace))) { tg = ["p", +x[1] * 60 + +x[2]]; continue; }
        if ((x = m(L.speed))) { tg = ["p", Math.round(3600 / parseFloat(x[1].replace(",", ".")))]; continue; }
        if ((x = m(L.percent))) { tg = ["v", x[2] ? Math.round((+x[1] + +x[2]) / 2) : +x[1]]; continue; }
        if (q && (x = m(L.atPace))) { paced(+x[1] * 60 + +x[2], false); continue; }
        if (q) {
          if (ahead?.art) { const at = i; num(); if (!look(L.unit)) continue; i = at; }
          if (ahead && raw?.u === null && c.rep && !c.rec && !slash) { // "trente trente"
            const at = i;
            const again = isRepeat() !== null;
            i = at;
            if (!again) {
              slash = qty(c);
              ws();
              m(L.of);
              if (m(L.walk)) ws();
              if (look(L.rec)) { slash = null; i = at; break; } // "10x400 avec 1 min de récup" : `tryRec` la lira
              i = at;
              qty(c);
              continue;
            }
          }
          if (ahead || L.durations.some(([r]) => look(r))) break;
        } else {
          const at = i;
          const again = i > start && isRepeat() !== null;
          i = at;
          if (again) break;
          if ((x = m(/(\d+(?:[.,]\d+)?(?: *- *\d+(?:[.,]\d+)?){2,})/y))) { // une pyramide : "200-400-800 m"
            const values = x[1].split("-").map((v) => parseFloat(v.replace(",", ".")));
            ws();
            const unit: ((v: number) => Raw) | null = m(L.minute) ? (v) => ({ u: "t", v: v * 60 })
              : m(L.second) ? (v) => ({ u: "t", v })
              : m(L.km) ? (v) => ({ u: "d", v: v * 1000 })
              : (x = m(L.metre)) ? (v) => metres(v, x![0]) : null;
            list = values.map((v) => settle(unit ? unit(v) : { u: null, v }, {}));
            q = list[0];
            c = { ...c, rep: true };
            continue;
          }
          qAt = i;
          raw = qty(c);
          if (raw?.u === "skip") { raw = null; continue; }
          if (raw) {
            q = true;
            ws();
            if (m(/\/ */y)) slash = qty(c);
            continue;
          }
        }
        if (digit) {
          const at = i++;
          if (/[\p{L}\p{N}]/u.test(N[at])) bad.push([at, i]); // ni ponctuation ni émoji
          continue;
        }
      }
      if ((x = m(L.zoneSpan))) {
        const [lo, hi] = [Math.min(+x[1], +x[2]), Math.max(+x[1], +x[2])];
        tg = lo === hi ? ["z", hi] : ["z", hi, lo];
        continue;
      }
      if ((x = m(L.zoneOne))) { tg = ["z", +x[1]]; continue; }
      if (m(L.raceHalf)) { tg = ["r", "half"]; continue; }
      if (m(L.raceFull)) { tg = ["r", "marathon"]; continue; }
      if (q && (x = m(L.atPace))) { paced(+x[1] * 60 + +x[2], false); continue; }
      if (q && raw && settle(raw, c)[0] === "d" && look(L.within)) {
        const at = i;
        m(L.within);
        const held = qty({ rec: true });
        if (held?.u === "t") { paced(held.v, true); continue; }
        i = at;
      }
      const warmWord = look(L.warmup) ? 1 : look(L.cooldown) ? 2 : 0;
      if (warmWord) {
        const at = i;
        m(/[a-z /-]+/y);
        const sized = num();
        i = at;
        if (q && (tg || sized)) break;
        m(warmWord === 1 ? L.warmup : L.cooldown);
        warm = warmWord;
        tg ??= ["z", 1];
        continue;
      }
      if (look(L.rec)) {
        const at = i;
        m(L.rec);
        ws();
        m(L.of);
        ws();
        const sized = look(L.lap) ?? peekNum();
        if (q && (sized || (c.solo && !c.rec))) { i = at; break; }
        o.rec = true;
        tg ??= ["z", 1];
        c = { ...c, rec: true };
        continue;
      }
      if (m(L.lap)) { q ??= ["l"]; continue; }
      if (m(L.strides)) { strides = true; tg ??= ["z", 5]; o.note ||= say.strides; continue; }
      if (m(L.drills)) { if (!q) tg ??= ["z", 2]; o.note ||= say.drills; continue; }
      if (m(L.hill)) { o.hill = true; continue; }
      if (m(L.walk)) { o.walk = true; tg = ["z", 1]; continue; }
      const at = i;
      if (m(L.then)) { if (q || tg) { i = at; break; } continue; }
      const word = L.zones.find(([r]) => m(r));
      if (word) { tg = ["z", word[1]]; if (word[1] === 2) named = true; continue; }
      if (m(L.filler)) { m(/'/y); continue; }
      const w = m(/[a-z][a-z0-9]*/y);
      if (!w) { i++; continue; }
      if (m(/'/y)) continue;
      bad.push([at, i]);
    }
    // "3 pizzas" : un nombre sans unité collé à un mot inconnu n'est pas une durée. "20 fac", en cours de frappe, garde sa chance.
    const typing = i >= N.trimEnd().length && bad.length > wrong && L.begins(N.slice(bad[bad.length - 1][0]).trim());
    if (raw && raw.u === null && raw.v < 100 && !c.rep && !c.rec && !tg && bad.length > wrong && !typing) {
      bad.push([qAt, bad[wrong][0]]);
      return null;
    }
    let size: Quantity | null = raw ? settle(raw, { ...c, slash: !!slash }) : q === true ? null : q;
    if (!size && !warm && !named && !o.rec && !o.walk && !strides && !o.note && !o.hill) return null;
    size ??= ["t", o.rec ? 60 : strides ? 20 : warm === 1 ? 900 : warm === 2 ? 600 : o.hill ? 45 : 1200];
    if (size[0] !== "l" && !(size[1] > 0)) return null;
    if (list) return list.map((e) => mk(e, tg ? ([...tg] as Target) : defaultTarget(e, c), o));
    const s = mk(size, tg ?? defaultTarget(size, c), o);
    if (slash && slash.u !== "skip") s.slash = mk(settle(slash, { slash: true }), ["z", 1], { rec: true });
    return s;
  }

  const spread = (steps: Draft[]): Item[] => { // une pyramide, sa récupération entre chaque marche
    const r = tryRec({ rep: true });
    return steps.flatMap((e, j) => (r && j < steps.length - 1 ? [e, ...structuredClone(r)] : [e]));
  };

  function loop(n: number): Item[] {
    ws();
    m(L.of);
    const b = m(/\(/y) ? items({ rep: true }, true) : single({ rep: true });
    if (!b.length) return [];
    const first = b[0] as Draft;
    const slash = b.length === 1 && first.k === "s" ? first.slash : undefined;
    const r = slash ? [slash] : tryRec({ rep: true });
    b.forEach((e) => delete (e as Draft).slash);
    return [{ k: "r", n, b, r }];
  }

  /** Le corps d'une répétition sans parenthèses. */
  function single(c: Context): Item[] {
    const n = isRepeat();
    if (n !== null) return loop(n);
    const s = step({ ...c, solo: true });
    return Array.isArray(s) ? spread(s) : s ? [s] : [];
  }

  function items(c: Context, close: boolean): Item[] {
    const out: Item[] = [];
    for (;;) {
      if (++guard > 6000) break;
      const at = i;
      m(/[\s,;+|]*(?:\.(?!\d))?[\s,;+|]*/y);
      while (m(L.then)) m(/[\s,]*/y);
      if (i >= N.length) break;
      if (look(/\)/y)) { i++; if (close) return out; continue; }
      if (look(/\(/y)) { i++; out.push(...items(c, true)); continue; }
      const n = isRepeat();
      if (n !== null) out.push(...loop(n));
      else {
        const s = step(c);
        if (Array.isArray(s)) out.push(...spread(s));
        else if (s) {
          const { slash, ...only } = s;
          const x = m(/ *[x*] *(\d{1,2})(?![\d:'])/y); // "400 m x 10"
          if (x && +x[1] > 0) {
            if (same(only.tg, ["z", 2])) only.tg = defaultTarget(only.q, { rep: true });
            out.push({ k: "r", n: +x[1], b: [only], r: slash ? [slash] : tryRec({ rep: true }) });
          } else out.push(only, ...(slash ? [slash] : []));
        }
      }
      if (i === at) i++;
    }
    return out;
  }

  const tree = items({}, false);
  const spans: [number, number][] = [];
  for (const [a, b] of bad.sort((p, q) => p[0] - q[0])) {
    const last = spans[spans.length - 1];
    if (last && a - last[1] <= 1) last[1] = Math.max(last[1], b); else spans.push([a, b]);
  }
  return { tree, bad: spans.map(([a, b]) => text.slice(a, b)) };
}

// ── Écriture ──

/** `45 s`, `1 min 30`, `1 h 05` : la même écriture dans toutes les langues. */
export function fmtT(seconds: number): string {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const mn = Math.floor((s % 3600) / 60);
  const rest = s % 60;
  if (h && !rest) return `${h} h${mn ? ` ${String(mn).padStart(2, "0")}` : ""}`;
  const minutes = h * 60 + mn;
  if (!minutes) return `${rest} s`;
  return `${minutes} min${rest ? ` ${String(rest).padStart(2, "0")}` : ""}`;
}
export const fmtD = (m: number, lang: SupportedLanguage) => (m >= 1000 && m % 100 === 0 ? `${formatDecimal(m / 1000, lang)} km` : `${Math.round(m)} m`);
export const fmtP = (sec: number) => { const s = Math.round(sec); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
export const fmtQ = (q: Quantity, lang: SupportedLanguage) => (q[0] === "t" ? fmtT(q[1]) : q[0] === "d" ? fmtD(q[1], lang) : "Lap");

function writeTarget(tg: Target, rec: boolean, lang: SupportedLanguage): string {
  const say = WORDS[lang].phrase;
  switch (tg[0]) {
    case "z": return tg[2] ? `Z${tg[2]}-Z${tg[1]}` : rec ? `Z${tg[1]}` : say.zones[tg[1] as 1];
    case "p": return say.pace(fmtP(tg[1]));
    case "v": return say.vma(tg[1]);
    case "r": return say.race(WORDS[lang].races[tg[1]]);
    case "n": return "";
  }
}

function writeStep(s: Step, rep: boolean, gap: boolean, lang: SupportedLanguage): string {
  const say = WORDS[lang].phrase;
  const out = [s.q[0] === "l" ? say.lap : fmtQ(s.q, lang)];
  if (s.hill) out.push(say.hill);
  if (s.rec && !gap) out.push(say.recAfter);
  if (s.walk) out.push(say.walk);
  const usual: Target = s.walk ? ["z", 1] : defaultTarget(s.q, { rep, rec: s.rec });
  if (!same(s.tg, usual)) out.push(writeTarget(s.tg, s.rec, lang));
  else if (!rep && !s.rec && !s.walk) out.push(say.zones[2]);
  const note = s.note.replace(/[()\s]+/g, " ").trim();
  if (note) out.push(`(${note})`);
  return out.filter(Boolean).join(" ");
}

export function writeItem(x: Item, rep: boolean, lang: SupportedLanguage): string {
  if (x.k === "s") return writeStep(x, rep, false, lang);
  const only = x.b.length === 1 ? x.b[0] : null;
  const body = writeList(x.b, lang);
  const between = x.r?.length ? ` ${WORDS[lang].phrase.rec} ${x.r.length === 1 && x.r[0].k === "s" ? writeStep(x.r[0], true, true, lang) : `(${writeList(x.r, lang)})`}` : "";
  return `${x.n}x${only?.k === "s" && !only.rec ? body : `(${body})`}${between}`;
}

/** Sans "puis", une récupération se lirait entre les tours de la boucle qui la précède. */
const apart = (list: Item[], j: number, lang: SupportedLanguage) => {
  const [x, before] = [list[j], list[j - 1]];
  return x.k === "s" && x.rec && before?.k === "r" && !before.r?.length ? `${WORDS[lang].phrase.then} ` : "";
};
const writeList = (list: Item[], lang: SupportedLanguage) => list.map((e, j) => apart(list, j, lang) + writeItem(e, true, lang)).join(", ");

/** La séance, en une phrase de la langue demandée. */
export function write(tree: Item[], lang: SupportedLanguage): string {
  const say = WORDS[lang].phrase;
  return tree.map((x, j) => {
    const plain = x.k === "s" && x.q[0] === "t" && same(x.tg, ["z", 1]) && !x.rec && !x.walk && !x.hill;
    const edge = j === 0 ? say.warmup : say.cooldown;
    if (plain && tree.length > 1 && (j === 0 || j === tree.length - 1)) {
      const note = x.note.replace(/[()\s]+/g, " ").trim();
      return `${edge} ${fmtQ(x.q, lang)}${note ? ` (${note})` : ""}`;
    }
    return apart(tree, j, lang) + writeItem(x, false, lang);
  }).join(", ");
}

// ── Allure, zone, taille ──

const percentOf = (s: Step) => (s.tg[0] === "v" ? s.tg[1] : s.tg[0] === "r" ? RACES[s.tg[1]][0] : s.tg[0] === "z" ? (MID[s.tg[1]] + MID[s.tg[2] ?? s.tg[1]]) / 2 : MID[s.rec ? 1 : 2]);
/** L'allure visée, en secondes par kilomètre. */
export const pace = (s: Step, vma: number) => (s.walk ? 660 : s.tg[0] === "p" ? s.tg[1] : 360000 / (vma * percentOf(s)));
export function zone(s: Step, vma: number): number {
  if (s.walk) return 1;
  if (s.tg[0] === "z") return s.tg[1];
  if (s.tg[0] === "r") return RACES[s.tg[1]][1];
  const p = s.tg[0] === "p" ? 360000 / s.tg[1] / vma : percentOf(s);
  return p < 60 ? 1 : p < 75 ? 2 : p < 85 ? 3 : p < 92 ? 4 : p <= 101 ? 5 : 6;
}
/** Le temps et la distance d'une étape, l'un tiré de l'autre. */
export function size(s: Step, vma: number): { t: number; d: number } {
  const p = pace(s, vma);
  if (s.q[0] === "d") return { t: (s.q[1] / 1000) * p, d: s.q[1] };
  const t = s.q[0] === "t" ? s.q[1] : 60;
  return { t, d: (t / p) * 1000 };
}
