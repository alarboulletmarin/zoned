import { expect, test } from "bun:test";
import { collectionCoverage, collectionTemplate, collectionWords, interfaceWords, percent, sourceHash, translatableFields, words, missingFields, missingInterface } from "./coverage";
import { formatCoverage, languageCoverage } from "./languages";
import { createOverlayStore } from "./overlay";
import { LANGUAGES } from "./languages";

const items = [{ id: "one", name: "Nom", nameEn: "Name", steps: [{ description: "Courir", descriptionEn: "Run" }], tips: ["Un"], tipsEn: ["One"], label: { fr: "Nom", en: "Name" } }];
const collections = [{ items, key: "id" }];

test("coverage and templates count bilingual paths including object arrays and locale objects", () => {
  expect(translatableFields(items[0]).map(({ path }) => path)).toEqual(["label", "name", "steps.0.description", "tips"]);
  const template = collectionTemplate(collections);
  expect(template.one).toEqual({ $src: expect.any(String), label: "Name", name: "Name", "steps.0.description": "Run", tips: ["One"] });
  expect(sourceHash("texte")).toBe(sourceHash("texte"));
  expect(sourceHash("texte")).not.toBe(sourceHash("Texte"));
  expect(collectionCoverage(collections)).toEqual({ total: 4, translated: 0, missing: 4, stale: [], unknown: [] });
  expect(collectionCoverage(collections, { one: { $src: "old", name: "Nome", absent: "X", "steps.1.description": "X", "__proto__.polluted": "X" }, absent: { name: "X" } })).toEqual({ total: 4, translated: 1, missing: 3, stale: ["one"], unknown: ["one.absent", "one.steps.1.description", "one.__proto__.polluted", "absent"] });
});

test("a fake language applies templates without making the source stale", async () => {
  const data = structuredClone(items);
  const template = collectionTemplate([{ items: data, key: "id" }]);
  const store = createOverlayStore({ "../data/i18n/xx/demo.json": async () => ({ default: template }) }, { ...LANGUAGES, xx: { ...LANGUAGES.en, suffix: "Xx" } });
  store.registerCollection("demo", data);
  await store.loadOverlays("xx");
  expect(collectionCoverage([{ items: data, key: "id" }], template)).toEqual({ total: 4, translated: 4, missing: 0, stale: [], unknown: [] });
  expect((data[0].steps[0] as unknown as Record<string, string>).descriptionXx).toBe("Run");
  data[0].steps[0].description += "!";
  expect(collectionCoverage([{ items: data, key: "id" }], template).stale).toEqual(["one"]);
});

test("coverage counts French words, not fields, and only rounds down to 100 when complete", () => {
  expect(words("Footing  facile\nen aisance")).toBe(4);
  expect(words("<strong>{{count}}</strong> séances")).toBe(1);
  expect(words(["un deux", "trois"])).toBe(3);
  expect(words("")).toBe(0);
  expect(words(undefined)).toBe(0);

  const items = [{ id: "a", name: "Un deux trois", nameEn: "One two three", tip: "Quatre", tipEn: "Four" }];
  const collection = [{ items, key: "id" }];
  expect(collectionWords(collection)).toEqual({ total: 4, translated: 0 });
  expect(collectionWords(collection, { a: { name: "Uno due tre" } })).toEqual({ total: 4, translated: 3 });
  // A field the overlay does not carry, or carries as something other than text, is missing.
  expect(collectionWords(collection, { a: { tip: 4 } })).toEqual({ total: 4, translated: 0 });

  expect(interfaceWords({ a: "Un deux", b: { c: "Trois" } }, { a: "Uno due", b: { c: "  " } })).toEqual({ total: 3, translated: 2 });
  expect(interfaceWords({ a: "Un deux" }, undefined)).toEqual({ total: 2, translated: 0 });
  // A language with one plural form (Japanese) translates the whole family with _other alone.
  const plural = { a_one: "1 séance", a_other: "{{count}} séances" };
  expect(interfaceWords(plural, { a_other: "{{count}} セッション" })).toEqual({ total: 3, translated: 3 });
  expect(interfaceWords(plural, { a: "x", b_other: "y" })).toEqual({ total: 3, translated: 0 });

  expect(percent({ total: 0, translated: 0 })).toBe(100);
  expect(percent({ total: 3, translated: 0 })).toBe(0);
  expect(percent({ total: 3, translated: 2 })).toBe(66);
  expect(percent({ total: 1000, translated: 999 })).toBe(99);
  expect(percent({ total: 7, translated: 7 })).toBe(100);
});

test("French and English are complete, an unmeasured language has no figure, percentages follow the interface", () => {
  const plain = (text: string) => text.replace(/\s/g, " ");
  expect(languageCoverage("fr")?.overall).toBe(100);
  expect(languageCoverage("en")?.articles).toBe(100);
  expect(languageCoverage("xx")).toBeUndefined();
  expect(plain(formatCoverage(87, "fr"))).toBe("87 %");
  expect(formatCoverage(87, "en")).toBe("87%");
  expect(formatCoverage(99.9, "en")).toBe("99%");
  expect(plain(formatCoverage(0, "fr"))).toBe("0 %");
});

test("missing fields and interface keys list what a translator still has to write", () => {
  const item = { id: "a", name: "Nom", nameEn: "Name", tips: ["Un"], tipsEn: ["One"], step: { text: "Texte", textEn: "Text" } };
  expect(missingFields([{ items: [item], key: "id" }], { a: { name: "Nome" } })).toEqual({
    a: { "step.text": { fr: "Texte", en: "Text" }, tips: { fr: ["Un"], en: ["One"] } },
  });
  expect(missingFields([{ items: [item], key: "id" }], { a: { name: "Nome", tips: ["Uno"], "step.text": "Testo" } })).toEqual({});
  const fr = { title: "Titre", count_one: "{{count}} séance", count_other: "{{count}} séances", nested: { hint: "Aide" } };
  const en = { title: "Title", count_one: "{{count}} session", count_other: "{{count}} sessions", nested: { hint: "Help" } };
  expect(missingInterface(fr, en, { title: "Titolo", count_other: "{{count}} sedute" })).toEqual({ "nested.hint": { fr: "Aide", en: "Help" } });
  expect(Object.keys(missingInterface(fr, en, undefined))).toEqual(["title", "count_one", "count_other", "nested.hint"]);
});

test("intentional blanks in both source languages need no translation", () => {
  const fr = { unit: "", detail: "", label: "Séance" };
  const en = { unit: "", detail: "Details", label: "Session" };
  expect(missingInterface(fr, en, { unit: "", label: "" })).toEqual({
    detail: { fr: "", en: "Details" },
    label: { fr: "Séance", en: "Session" },
  });
  expect(missingInterface({ unit: "" }, { unit: "" }, {})).toEqual({});
});
