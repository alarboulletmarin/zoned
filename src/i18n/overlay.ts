import { LANGUAGES, type LanguageRegistry, type SupportedLanguage } from "./languages";

export type Overlay = Record<string, Record<string, unknown>>;
type Loaders = Record<string, () => Promise<{ default: Overlay }>>;
export type Collection = { items: object[]; key: string };
/** A translatable text's address: the overlay file, the item and the field path. */
export type TextSource = { collection: string; id: string; path: string };

/** A store owns its loaded overlays; optional registries/loaders also support isolated tests. */
export function createOverlayStore(loaders: Loaders, registry: LanguageRegistry = LANGUAGES) {
  const collections = new Map<string, Collection[]>();
  const loaded = new Map<string, Map<string, Overlay>>();
  const pending = new Map<string, Promise<void>>();

  function apply(collection: Collection, overlay: Overlay, lang: string) {
    const suffix = registry[lang]?.suffix;
    if (!suffix) return;
    for (const item of collection.items) {
      const record = item as Record<string, unknown>;
      const fields = overlay[String(record[collection.key])];
      if (!fields) continue;
      for (const [path, value] of Object.entries(fields)) {
        if (path === "$src" || !(typeof value === "string" || Array.isArray(value))) continue;
        const parts = path.split(".");
        if (parts.some((part) => ["__proto__", "prototype", "constructor"].includes(part))) continue;
        let parent: Record<string, unknown> = record;
        let valid = true;
        for (const part of parts.slice(0, -1)) {
          const child = Object.hasOwn(parent, part) ? parent[part] : undefined;
          if (!child || typeof child !== "object") { valid = false; break; }
          parent = child as Record<string, unknown>;
        }
        const field = parts[parts.length - 1];
        if (!valid || !Object.hasOwn(parent, field)) continue;
        const target = parent[field];
        if (target && typeof target === "object" && Object.hasOwn(target, "fr") && Object.hasOwn(target, "en")) {
          (target as Record<string, unknown>)[lang] = value;
        } else {
          parent[`${field}${suffix}`] = value;
        }
      }
    }
  }

  function registerCollection(name: string, items: object[], key = "id") {
    const collection = { items, key };
    const existing = collections.get(name) ?? [];
    if (!existing.some((entry) => entry.items === items && entry.key === key)) {
      collections.set(name, [...existing, collection]);
    }
    for (const [lang, overlays] of loaded) {
      const overlay = overlays.get(name);
      if (overlay) apply(collection, overlay, lang);
    }
  }

  function loadOverlays(lang: string): Promise<void> {
    if (lang === "fr" || lang === "en") return Promise.resolve();
    let promise = pending.get(lang);
    if (promise) return promise;
    promise = Promise.allSettled(Object.entries(loaders).filter(([path]) => path.includes(`/${lang}/`)).map(async ([path, loader]) => {
      const name = path.slice(path.lastIndexOf("/") + 1, -5);
      const { default: overlay } = await loader();
      let overlays = loaded.get(lang);
      if (!overlays) loaded.set(lang, overlays = new Map());
      overlays.set(name, overlay);
      for (const collection of collections.get(name) ?? []) apply(collection, overlay, lang);
    })).then((results) => {
      // Missing translations fall back to English: wait for every file, block on none.
      const failed = results.filter((result) => result.status === "rejected");
      if (!failed.length) return;
      pending.delete(lang);
      console.warn("i18n: overlay load failed", lang, failed[0].reason);
    });
    pending.set(lang, promise);
    return promise;
  }

  // Where a catalogue object lives: its collection, its item id and its path in the
  // item. Built on the first question only, so French and English readers, who
  // never ask, pay nothing; collections registered later are walked on the next.
  const located = new WeakMap<object, TextSource>();
  const walked = new WeakSet<Collection>();
  function locate(node: object): TextSource | undefined {
    for (const [name, entries] of collections) {
      for (const collection of entries) {
        if (walked.has(collection)) continue;
        walked.add(collection);
        for (const item of collection.items) {
          (function walk(value: unknown, id: string, path: string) {
            if (!value || typeof value !== "object" || located.has(value)) return;
            located.set(value, { collection: name, id, path });
            for (const [key, child] of Object.entries(value)) walk(child, id, path ? `${path}.${key}` : key);
          })(item, String((item as Record<string, unknown>)[collection.key]), "");
        }
      }
    }
    return located.get(node);
  }

  return { registerCollection, loadOverlays, locate, getCollections: () => new Map(collections) };
}

// Vite accepts an empty glob; Bun unit tests use the injectable store above.
const loaders = (() => {
  try {
    return import.meta.glob<{ default: Overlay }>("../data/i18n/*/*.json");
  } catch {
    // Bun unit tests supply loaders to createOverlayStore instead.
    return {};
  }
})();
const store = createOverlayStore(loaders);
export const registerCollection = store.registerCollection;
export const getRegisteredCollections = store.getCollections;
export const locateText = store.locate;
export function loadOverlays(lang: SupportedLanguage): Promise<void> {
  return store.loadOverlays(lang);
}
