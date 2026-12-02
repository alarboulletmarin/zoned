import { expect, test } from "bun:test";
import { createOverlayStore } from "./overlay";
import { LANGUAGES } from "./languages";

const registry = { ...LANGUAGES, it: { ...LANGUAGES.en, suffix: "It" } };
test("overlays apply nested paths, arrays and locale objects before and after registration", async () => {
  let calls = 0;
  const store = createOverlayStore({ "../data/i18n/it/workouts.json": async () => {
    calls++;
    return { default: { one: { $src: "hash", name: "Nome", "nested.text": "Testo", tips: ["Uno"], label: "Etichetta", missing: "ignored", "absent.text": "ignored", "__proto__.polluted": "ignored" }, unknown: { name: "ignored" } } };
  } }, registry);
  const make = () => ({ id: "one", name: "Nom", nested: { text: "Texte" }, tips: ["Un"], label: { fr: "Nom", en: "Name" } });
  const first = make();
  store.registerCollection("workouts", [first]);
  await Promise.all([store.loadOverlays("it"), store.loadOverlays("it")]);
  const second = make();
  store.registerCollection("workouts", [second]);
  expect(first).toEqual({ ...make(), nameIt: "Nome", nested: { text: "Texte", textIt: "Testo" }, tipsIt: ["Uno"], label: { fr: "Nom", en: "Name", it: "Etichetta" } });
  expect(second).toEqual(first);
  await store.loadOverlays("it");
  expect(calls).toBe(1);
  expect(({} as Record<string, unknown>).polluted).toBeUndefined();
});
test("empty glob and default languages download nothing; custom item keys work", async () => {
  await createOverlayStore({}).loadOverlays("it");
  let calls = 0;
  const store = createOverlayStore({ "../data/i18n/it/items.json": async () => { calls++; return { default: { a: { text: "Ciao" } } }; } }, registry);
  const item = { slug: "a", text: "Salut" };
  store.registerCollection("items", [item], "slug");
  await store.loadOverlays("fr");
  await store.loadOverlays("en");
  expect(calls).toBe(0);
  await store.loadOverlays("it");
  expect(item).toEqual({ slug: "a", text: "Salut", textIt: "Ciao" });
});

test("two collections may share a name, and a failed load is retried without throwing", async () => {
  let calls = 0;
  const store = createOverlayStore({
    "../data/i18n/it/workouts.json": async () => {
      if (++calls === 1) throw new Error("offline");
      return { default: { a: { name: "A-it" }, b: { name: "B-it" } } };
    },
  }, { it: { suffix: "It", dateLocale: "it-IT", decimalComma: true } });
  const first: Record<string, string>[] = [{ id: "a", name: "A" }];
  const second: Record<string, string>[] = [{ id: "b", name: "B" }];
  store.registerCollection("workouts", first);
  store.registerCollection("workouts", second);
  await store.loadOverlays("it");
  expect(first[0].nameIt).toBeUndefined();
  await store.loadOverlays("it");
  expect([first[0].nameIt, second[0].nameIt]).toEqual(["A-it", "B-it"]);
});

test("one failing file does not end the wait for the others", async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const store = createOverlayStore({
    "../data/i18n/it/broken.json": async () => { throw new Error("offline"); },
    "../data/i18n/it/slow.json": async () => { await gate; return { default: { a: { name: "A-it" } } }; },
  }, { it: { suffix: "It", dateLocale: "it-IT", decimalComma: true } });
  const item: Record<string, string> = { id: "a", name: "A" };
  store.registerCollection("slow", [item]);
  let done = false;
  const load = store.loadOverlays("it").then(() => { done = true; });
  await Bun.sleep(5);
  expect(done).toBe(false);
  release();
  await load;
  expect(item.nameIt).toBe("A-it");
});
