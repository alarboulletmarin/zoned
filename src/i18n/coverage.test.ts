import { expect, test } from "bun:test";
import { collectionCoverage, collectionTemplate, sourceHash, translatableFields } from "./coverage";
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
