import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { LANGUAGE_CODES } from "@/i18n/languages";
import { pickField } from "@/lib/i18n-utils";
import { getWorkoutPhaseSteps } from "@/lib/workoutStructure";
import { isRunningWorkout, type WorkoutStepSegment, type WorkoutTemplate } from "@/types";
import { loadLexicons } from "./lexicon";
import { parse, write, type Item, type Loop, type Step } from "./phrase";
import { editorDetails, fromTemplate, readableBlocks, received, toTemplate } from "./template";
import { closingRest, copy, leaves, merge, paceToVma, toggleClosingRest } from "./tree";

const VMA = 15;
const PHASES = ["warmup", "main", "cooldown"] as const;
const dir = `${import.meta.dir}/../../data/workouts/`;
const catalogue = readdirSync(dir).filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(dir + f, "utf8")).templates as WorkoutTemplate[])
  .filter(isRunningWorkout);
const steps = (w: WorkoutTemplate) => PHASES.map((p) => getWorkoutPhaseSteps(w, p));
const first = (w: WorkoutTemplate) => getWorkoutPhaseSteps(w, "main")[0];
const only = (tree: Item[], edit: (s: Step) => void) => { const t = copy(tree); edit(leaves(t)[0]); return t; };
const author: WorkoutStepSegment = {
  kind: "segment", description: "20 min au train", descriptionEn: "20 min steady", durationSec: 1200, distanceKm: 4,
  zone: "Z2-Z3", elevationGainM: 120, terrainType: "trail_runnable", intensityType: "M", role: "effort",
};
const base = (...main: WorkoutTemplate["mainSetStructure"] & object): WorkoutTemplate =>
  ({ ...catalogue[0], id: "CUSTOM-a", warmupStructure: [], warmupTemplate: [], cooldownStructure: [], cooldownTemplate: [], mainSetStructure: main });

describe("ouvrir puis enregistrer sans rien changer", () => {
  test("tout le catalogue ressort identique", () => {
    expect(catalogue.length).toBeGreaterThan(250);
    for (const w of catalogue) {
      expect(steps(toTemplate(fromTemplate(w), { base: w, vma: VMA }))).toEqual(steps(w));
      expect(toTemplate(copy(fromTemplate(w)), { base: w, vma: VMA })).toEqual(w);
    }
  });

  test("retaper la phrase sans la changer ne touche à rien, dans chaque langue", async () => {
    for (const lang of LANGUAGE_CODES) {
      const lexicons = await loadLexicons(lang);
      for (const w of catalogue) {
        const tree = fromTemplate(w);
        const said = write(tree, lang);
        const read = parse(said, lang, lexicons);
        expect([w.id, said, read.bad]).toEqual([w.id, said, []]);
        expect([w.id, said, read.tree.length]).toEqual([w.id, said, tree.length]);
        expect(steps(toTemplate(merge(tree, read.tree, copy(read.tree)), { base: w, vma: VMA }))).toEqual(steps(w));
      }
    }
  });
});

describe("une modification ne touche que ce qu'elle concerne", () => {
  test("la durée laisse le texte, la zone et le dénivelé", () => {
    const w = base(author);
    const out = first(toTemplate(only(fromTemplate(w), (s) => { s.q = ["t", 900]; }), { base: w, vma: VMA }));
    const { distanceKm: _, ...rest } = author;
    expect(out).toEqual({ ...rest, durationSec: 900 });
  });

  test("la zone réécrit le texte devenu faux, dans toutes les langues, et garde le reste", () => {
    const w = base(author);
    const out = first(toTemplate(only(fromTemplate(w), (s) => { s.tg = ["z", 4]; }), { base: w, vma: VMA })) as WorkoutStepSegment & Record<string, unknown>;
    expect(out).toMatchObject({ durationSec: 1200, distanceKm: 4, zone: "Z4", elevationGainM: 120, terrainType: "trail_runnable", description: "Seuil", descriptionEn: "Threshold", descriptionDe: "Schwelle" });
    expect(out.intensityType).toBeUndefined();
  });

  test("la consigne s'ajoute au texte d'auteur, puis se retire sans laisser de trace", () => {
    const w = base(author);
    const cued = toTemplate(only(fromTemplate(w), (s) => { s.note = "souple"; }), { base: w, vma: VMA });
    expect(first(cued)).toEqual({ ...author, cue: "souple", description: "20 min au train, souple", descriptionEn: "20 min steady, souple" });
    expect(first(toTemplate(only(fromTemplate(cued), (s) => { s.note = ""; }), { base: cued, vma: VMA }))).toEqual(author);
  });

  test("les voisines, la répétition et ses récupérations restent intactes", () => {
    const rest = { ...author, description: "trot", role: "recovery" as const };
    const w = base({ kind: "repeat", count: 5, unit: "blocks", steps: [author, { ...author, description: "b" }], between: [rest, { kind: "repeat", count: 2, steps: [rest] }] }, author);
    const tree = fromTemplate(w);
    (tree[0] as Loop).n = 6;
    const out = getWorkoutPhaseSteps(toTemplate(tree, { base: w, vma: VMA }), "main");
    expect(out).toEqual([{ ...(w.mainSetStructure![0] as object), count: 6 }, author] as typeof out);
  });

  test("dans la phrase aussi : changer un mot garde les autres étapes", async () => {
    const lexicons = await loadLexicons("fr");
    const w = base(author, { ...author, description: "libre à toi", zone: undefined }, author);
    const tree = fromTemplate(w);
    const said = write(tree, "fr");
    const now = parse(said.replace("20 min", "25 min"), "fr", lexicons).tree;
    const out = steps(toTemplate(merge(tree, parse(said, "fr", lexicons).tree, now), { base: w, vma: VMA }))[1];
    expect(out[0]).toMatchObject({ description: "20 min au train", durationSec: 1500, zone: "Z2-Z3", elevationGainM: 120 });
    expect(out.slice(1)).toEqual(w.mainSetStructure!.slice(1));
  });

  test("ajouter une étape dans la phrase ne décale pas les textes", async () => {
    const lexicons = await loadLexicons("fr");
    const w = base(author, { ...author, description: "la deuxième", durationSec: 600 });
    const tree = fromTemplate(w);
    const said = write(tree, "fr");
    const out = merge(tree, parse(said, "fr", lexicons).tree, parse(`5 min marche, ${said}`, "fr", lexicons).tree);
    expect(out.map((x) => (x as Step).src?.description)).toEqual([undefined, "20 min au train", "la deuxième"]);
  });
});

describe("une séance neuve", () => {
  const make = async (text: string) => toTemplate(parse(text, "fr", await loadLexicons("fr")).tree, { vma: VMA });

  test("range les phases, nomme et classe", async () => {
    const w = await make("15 min facile, 10x400 récup 1 min, 10 min calme");
    expect(PHASES.map((p) => getWorkoutPhaseSteps(w, p).length)).toEqual([1, 1, 1]);
    expect(w).toMatchObject({ name: "10 × 400 m", category: "vma_intervals" });
    expect(editorDetails(w, VMA).name).toEqual({});
    expect(readableBlocks(w).mainSetTemplate[0]).toMatchObject({ description: "10x400 m récup 1 min", descriptionDe: "10x400 m Pause 1 min", distanceM: 400 });
  });

  test("un texte d'auteur n'est pas réécrit à l'export", () => {
    for (const w of catalogue.filter((x) => x.mainSetTemplate.every((b) => b.description))) expect(readableBlocks(w).mainSetTemplate[0].description).toBe(w.mainSetTemplate[0].description);
  });

  test("le corps n'est jamais vide", async () => {
    for (const text of ["20 min facile", "20 min facile, 10 min facile"]) expect(getWorkoutPhaseSteps(await make(text), "main").length).toBe(1);
  });

  test("le nom et la description restent indépendants pour chaque langue", async () => {
    const tree = fromTemplate(await make("45 min facile"));
    const details = {
      name: { fr: "  Ma sortie ", en: "My run", de: "Mein Lauf" },
      description: { fr: "Au lac", en: "By the lake" },
    };
    const w = toTemplate(tree, { vma: VMA, details });
    expect(w).toMatchObject({ name: "Ma sortie", nameEn: "My run", nameDe: "Mein Lauf", description: "Au lac", descriptionEn: "By the lake" });
    expect(pickField(w, "description", "de")).toBe("By the lake");
    const reopened = editorDetails(w, VMA);
    expect(reopened.description.de).toBeUndefined();
    reopened.name.fr = "En forêt";
    reopened.description.en = "";
    const edited = toTemplate(tree, { base: w, vma: VMA, details: reopened });
    expect(edited).toMatchObject({ name: "En forêt", nameEn: "My run", nameDe: "Mein Lauf", description: "Au lac", descriptionEn: "" });
    expect(pickField(edited, "description", "en")).toBe("Au lac");
    expect(w.name).toBe("Ma sortie");
  });

  test("une seule langue suffit, sans remplir les autres champs à la réouverture", async () => {
    const tree = fromTemplate(await make("30 min facile"));
    for (const lang of LANGUAGE_CODES) {
      const details = { name: { [lang]: "Parc" }, description: { [lang]: "Deux tours" } };
      const w = toTemplate(tree, { vma: VMA, details });
      for (const other of LANGUAGE_CODES) {
        expect(pickField(w, "name", other)).toBe("Parc");
        expect(pickField(w, "description", other)).toBe("Deux tours");
      }
      expect(editorDetails(w, VMA)).toEqual(details);
      expect(toTemplate(fromTemplate(w), { base: w, vma: VMA })).toEqual(w);
    }
  });

  test("effacer le dernier nom rétablit les noms automatiques sans perdre la description", async () => {
    const original = await make("45 min facile");
    const tree = fromTemplate(original);
    const named = toTemplate(tree, { vma: VMA, details: { name: { en: "Park run" }, description: {} } });
    const next = toTemplate(tree, { base: named, vma: VMA, details: { name: { en: " " }, description: { en: "Two laps" } } });
    expect(next).toMatchObject({ name: original.name, nameEn: original.nameEn, descriptionEn: "Two laps" });
    expect(editorDetails(next, VMA).name).toEqual({});
  });

  test("allure imposée, course, côte, marche, Lap et consigne reviennent telles quelles", async () => {
    const tree = parse("5x1000 à 4:00 récup 2 min marche, 20 min allure semi, 8x45 s en côte (grands pas), libre facile", "fr", await loadLexicons("fr")).tree;
    const w = toTemplate(tree, { vma: VMA });
    const view = (list: Item[]) => leaves(list).map(({ src: _s, ph: _p, ...x }) => x);
    expect(view(fromTemplate(w))).toEqual(view(tree));
    expect(toTemplate(fromTemplate(w), { base: w, vma: VMA })).toEqual(w);
  });

  test("adapter à chacun remplace l'allure par sa part de VMA", async () => {
    const tree = parse("5x1000 à 4:00", "fr", await loadLexicons("fr")).tree;
    expect(leaves(paceToVma(tree, VMA))[0].tg).toEqual(["v", 100]);
    expect(leaves(tree)[0].tg).toEqual(["p", 240]);
  });

  test("un lien qui ne porte que le français retrouve les libellés de chaque langue", async () => {
    const w = await make("10x400 récup 1 min");
    const strip = (x: unknown): unknown => JSON.parse(JSON.stringify(x, (k, v) => (/^description(En|It|De|Es)$/.test(k) ? undefined : v)));
    const bare = strip(w) as WorkoutTemplate;
    expect(received(bare).mainSetStructure).toEqual(w.mainSetStructure);
    expect(received({ ...bare, category: "endurance" }).category).toBe("vma_intervals");
  });

  test("une boucle d'un seul tour garde ce que sa phrase ne dit pas", async () => {
    const lexicons = await loadLexicons("fr");
    const w = base({ kind: "repeat", count: 1, steps: [{ ...author, durationSec: 600, distanceKm: undefined, zone: "Z4" }] });
    const old = fromTemplate(w);
    const text = write(old, "fr");
    const next = merge(old, parse(text, "fr", lexicons).tree, parse(text.replace("10", "11"), "fr", lexicons).tree);
    expect(first(toTemplate(next, { base: w, vma: VMA }))).toMatchObject({ count: 1, steps: [{ durationSec: 660, elevationGainM: 120, terrainType: "trail_runnable" }] });
  });

  test("dix mètres écrits en toutes lettres sont des mètres, 10 m reste 10 minutes", async () => {
    const read = async (text: string) => leaves(parse(text, "fr", await loadLexicons("fr")).tree).map((s) => s.q);
    expect(await read("10 mètres sprint")).toEqual([["d", 10]]);
    expect(await read("10 x 100 mètres récup 20 mètres")).toEqual([["d", 100], ["d", 20]]);
    expect(await read("10-20-10 mètres")).toEqual([["d", 10], ["d", 20], ["d", 10]]);
    expect(await read("10 m facile")).toEqual([["t", 600]]);
  });

  test("récupérer après la dernière, puis non, rend la même séance", async () => {
    const [loop] = parse("10x400 récup (1 min récup, 30 s marche)", "fr", await loadLexicons("fr")).tree as Loop[];
    const recovery = loop.r!.length;
    toggleClosingRest(loop);
    expect([loop.b.length, loop.r, closingRest(loop).length]).toEqual([1 + recovery, null, recovery]);
    toggleClosingRest(loop);
    expect([loop.b.length, loop.r!.length]).toEqual([1, recovery]);
  });
});
