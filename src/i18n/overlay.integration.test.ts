import { expect, test } from "bun:test";
import { createOverlayStore, getRegisteredCollections, type Collection, type Overlay } from "./overlay";
import { LANGUAGES, type LanguageRegistry } from "./languages";
import { pickField, pickLocaleValue } from "@/lib/i18n-utils";
import { convertPrebuiltToPlan } from "@/lib/prebuiltPlanConverter";
import { getPlan, savePlan } from "@/lib/planStorage";

function clearFakeFields(value: unknown) {
  if (!value || typeof value !== "object") return;
  for (const key of Object.keys(value)) {
    if (key.endsWith("Xx") || key === "xx") delete (value as Record<string, unknown>)[key];
    else clearFakeFields((value as Record<string, unknown>)[key]);
  }
}

test("real catalogues retain overlay references before/after loading; saved plan notes survive", async () => {
  const registry = LANGUAGES as unknown as Record<string, LanguageRegistry[string]>;
  registry.xx = { ...LANGUAGES.en, suffix: "Xx" };
  const translations: Record<string, Overlay> = {
    "workouts-recovery": { "REC-001": { name: "Workout XX", "mainSetTemplate.0.description": "Step XX" } },
    glossary: { vma: { term: "Term XX" } },
    "prebuilt-plans": { "5k-debutant": { name: "Plan XX", "weeks.0.sessions.0.notes": "Notes XX" } },
    "session-type-labels": { recovery: { value: "Label XX" } },
    articles: { zones: { title: "Article XX", content: "Content XX" } },
  };
  const makeStore = () => createOverlayStore(Object.fromEntries(Object.entries(translations).map(([name, overlay]) => [
    `../data/i18n/xx/${name}.json`, async () => ({ default: overlay }),
  ])), registry);
  const before = makeStore();
  await before.loadOverlays("xx");
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const storage = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  } });
  const touched: Collection[] = [];
  try {
    const { loadCategory } = await import("@/data/workouts");
    const { loadTermsByCategory } = await import("@/data/glossary");
    const { getPrebuiltBySlug } = await import("@/data/prebuilt-plans");
    const { SESSION_TYPE_LABELS } = await import("@/lib/labels");
    const { getArticleBySlug } = await import("@/data/articles");
    const workouts = await loadCategory("recovery");
    const terms = await loadTermsByCategory("metrics");
    const plan = getPrebuiltBySlug("5k-debutant")!;
    const article = (await getArticleBySlug("zones"))!;
    const collections = getRegisteredCollections();
    // Observe actual registrations: the screen-facing objects must be present by identity.
    for (const [name, object] of [
      ["workouts-recovery", workouts[0]], ["glossary", terms[0]], ["prebuilt-plans", plan],
      ["articles", article],
    ] as const) {
      expect(collections.get(name)?.some(({ items }) => items.includes(object))).toBe(true);
    }
    expect(collections.get("session-type-labels")?.some(({ items }) => items.some((item) =>
      (item as { value: object }).value === SESSION_TYPE_LABELS.recovery))).toBe(true);
    for (const name of Object.keys(translations)) {
      for (const collection of collections.get(name)!) {
        touched.push(collection);
        before.registerCollection(name, collection.items, collection.key);
      }
    }
    const check = () => {
      expect(pickField(workouts[0], "name", "xx", registry)).toBe("Workout XX");
      expect(pickField(workouts[0].mainSetTemplate[0], "description", "xx", registry)).toBe("Step XX");
      expect(pickField(workouts[0], "description", "xx", registry)).toBe(workouts[0].descriptionEn);
      expect(pickField(terms[0], "term", "xx", registry)).toBe("Term XX");
      expect(pickField(plan, "name", "xx", registry)).toBe("Plan XX");
      expect(pickLocaleValue(SESSION_TYPE_LABELS.recovery, "xx")).toBe("Label XX");
      expect(pickField(article, "title", "xx", registry)).toBe("Article XX");
      expect(pickField(article, "content", "xx", registry)).toBe("Content XX");
    };
    check();
    for (const { items } of touched) items.forEach(clearFakeFields);
    const after = makeStore();
    for (const name of Object.keys(translations)) {
      for (const collection of collections.get(name)!) after.registerCollection(name, collection.items, collection.key);
    }
    await after.loadOverlays("xx");
    check();
    const converted = convertPrebuiltToPlan(plan);
    expect(savePlan(converted).ok).toBe(true);
    expect(pickField(getPlan(converted.id)!.weeks[0].sessions.find((session) => session.dayOfWeek === plan.weeks[0].sessions[0].dayOfWeek && session.workoutId === plan.weeks[0].sessions[0].workoutId)!, "notes", "xx", registry)).toBe("Notes XX");
  } finally {
    for (const { items } of touched) items.forEach(clearFakeFields);
    delete registry.xx;
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
