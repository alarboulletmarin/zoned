import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { LANGUAGE_CODES, type SupportedLanguage } from "@/i18n/languages";
import { isRunningWorkout, type WorkoutTemplate } from "@/types";
import { loadLexicons } from "./lexicon";
import { parse, write, type Item, type Loop, type Step, type Target } from "./phrase";
import { SENTENCES } from "./phrase.sentences";
import { fromTemplate } from "./template";

/** Le même arbre, à ce que la phrase ne dit pas près : une étape sans zone n'en annonce aucune. */
const alike = (a: Item[], b: Item[]): boolean => a.length === b.length && a.every((x, i) => {
  const y = b[i];
  if (x.k === "r") return y.k === "r" && x.n === y.n && alike(x.b, y.b) && alike(x.r ?? [], y.r ?? []);
  const said = (s: Step) => JSON.stringify([s.q, x.tg[0] === "n" ? null : s.tg, s.rec, s.walk, s.hill, s.note]);
  return y.k === "s" && said(x) === said(y);
});

const read = async (text: string, lang: SupportedLanguage) => parse(text, lang, await loadLexicons(lang));

for (const lang of LANGUAGE_CODES) {
  describe(`phrases de coureurs, ${lang}`, () => {
    for (const [said, means] of SENTENCES[lang]) test(said, async () => {
      const { tree, bad } = await read(said, lang);
      expect({ means: write(tree, lang), bad }).toEqual({ means, bad: [] });
    });
  });
}

describe("les notations communes marchent dans toutes les langues", () => {
  const COMMON: [string, unknown][] = [
    ["10x400", [{ n: 10, b: ["d", 400], tg: ["z", 5] }]],
    ["3'30 Z4", [{ q: ["t", 210], tg: ["z", 4] }]],
    ["1:30 Z4", [{ q: ["t", 90], tg: ["z", 4] }]],
    ["20 min 4:00/km", [{ q: ["t", 1200], tg: ["p", 240] }]],
    ["20 min 95%", [{ q: ["t", 1200], tg: ["v", 95] }]],
    ["1h15 Z2", [{ q: ["t", 4500], tg: ["z", 2] }]],
    ["2x(6x30/30)", [{ n: 2 }]],
    ["45 s Z6", [{ q: ["t", 45], tg: ["z", 6] }]],
    ["12,5 km Z2", [{ q: ["d", 12500], tg: ["z", 2] }]],
    ["20 min Z4-Z5", [{ q: ["t", 1200], tg: ["z", 5, 4] }]],
  ];
  for (const lang of LANGUAGE_CODES) test(lang, async () => {
    for (const [text, want] of COMMON) {
      const { tree, bad } = await read(text, lang);
      const got = tree.map((x) => (x.k === "s" ? { q: x.q, tg: x.tg } : x.b[0].k === "s" ? { n: x.n, b: x.b[0].q, tg: x.b[0].tg } : { n: x.n }));
      expect([text, got, bad]).toEqual([text, want, []]);
    }
  });
});

describe("cas qui ont déjà coûté un bug", () => {
  const fr = (text: string) => read(text, "fr");
  test("3 pizzas n'est pas trois minutes", async () => {
    for (const text of ["3 pizzas", "20 min facile, 3 pizzas", "3 pizzas, 20 min facile"]) {
      const { tree, bad } = await fr(text);
      expect(bad).toEqual(["3 pizzas"]);
      expect(tree.length).toBe(text === "3 pizzas" ? 0 : 1);
    }
  });
  test("20 fac, en cours de frappe, garde le bloc", async () => {
    for (let n = 1; n < "20 facile".length; n++) expect((await fr("20 facile".slice(0, n))).tree.length).toBe(1);
  });
  test("une récupération dans la parenthèse se court après chaque tour", async () => {
    const after = (await fr("10x(400 m, 1 min récup)")).tree[0] as Loop;
    expect([after.b.length, after.r]).toEqual([2, null]);
    const between = (await fr("10x400 récup 1 min")).tree[0] as Loop;
    expect([between.b.length, between.r?.length]).toEqual([1, 1]);
  });
  test("un mot inconnu est signalé, le reste est gardé", async () => {
    const { tree, bad } = await fr("15 min facile avec Médor, 5x1000 récup 2 min");
    expect(bad).toEqual(["Médor"]);
    expect(tree.length).toBe(2);
  });
  test("émojis, accents composés, vide et texte sans fin ne cassent rien", async () => {
    expect((await fr("")).tree).toEqual([]);
    expect((await fr("   \n ")).bad).toEqual([]);
    expect((await fr("🏃🏽‍♀️ 20 min facile".normalize("NFD"))).tree.length).toBe(1);
    expect((await fr("15 min échauffement 😀 truc")).bad).toEqual(["truc"]);
    const start = performance.now();
    await fr("10x(".repeat(400));
    await fr("a".repeat(20000));
    await fr("10x400 récup 1 min, ".repeat(60));
    expect(performance.now() - start).toBeLessThan(2000);
  });
  test("une phrase d'une autre langue se lit en anglais ou en français", async () => {
    expect((await read("10x400 récup 1 min marche", "de")).bad).toEqual([]);
    expect((await read("8 hill repeats of 45 seconds with 90 seconds rest", "es")).bad).toEqual([]);
  });
});

describe("arbre, phrase, arbre", () => {
  const dir = `${import.meta.dir}/../../data/workouts/`;
  const catalogue = readdirSync(dir).filter((f) => f.endsWith(".json"))
    .flatMap((f) => JSON.parse(readFileSync(dir + f, "utf8")).templates as WorkoutTemplate[]).filter(isRunningWorkout);

  /** Tirage à graine fixe (mulberry32). */
  let seed = 365;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)];
  const target = (): Target => pick<() => Target>([
    () => ["z", pick([1, 2, 3, 4, 5, 6])], () => ["z", pick([1, 2, 3, 4, 5, 6])],
    () => { const lo = pick([1, 2, 3, 4, 5]); return ["z", lo + 1, lo]; },
    () => ["p", 180 + Math.floor(rnd() * 240)], () => ["v", pick([60, 85, 95, 105])], () => ["r", pick(["5k", "10k", "half", "marathon"] as const)], () => ["n"],
  ])();
  const step = (rec: boolean): Step => {
    const walk = rnd() < 0.1;
    return {
      k: "s", rec, walk, hill: !rec && rnd() < 0.1, note: rnd() < 0.1 ? "relâche, souffle" : "",
      q: pick([["t", pick([15, 30, 45, 60, 90, 180, 600, 1200, 3600, 4500, 5430])], ["d", pick([60, 100, 400, 1000, 1609, 1500, 21100])], ["l"]] as const) as Step["q"],
      tg: walk ? ["z", 1] : target(),
    };
  };
  const item = (depth: number): Item => (rnd() < 0.6 || depth > 1 ? step(rnd() < 0.15) : {
    k: "r", n: pick([2, 3, 10, 99]), b: Array.from({ length: pick([1, 1, 2, 3]) }, () => item(depth + 1)),
    r: rnd() < 0.5 ? Array.from({ length: pick([1, 1, 2]) }, () => step(true)) : null,
  });

  for (const lang of LANGUAGE_CODES) test(lang, async () => {
    const lexicons = (await loadLexicons(lang)).slice(0, 1); // sa propre langue doit suffire
    const failures: string[] = [];
    const tried = (id: string, tree: Item[]) => {
      const said = write(tree, lang);
      const back = parse(said, lang, lexicons);
      if (back.bad.length || !alike(tree, back.tree)) failures.push(`${id}: ${said} => ${write(back.tree, lang)} ${back.bad}`);
    };
    for (const w of catalogue) tried(w.id, fromTemplate(w));
    for (let n = 0; n < 400; n++) tried(String(n), Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => item(0)));
    expect(failures.slice(0, 12)).toEqual([]);
  });
});
