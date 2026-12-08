import type { Collection, Overlay } from "./overlay";

type Text = string | string[];
type Field = { path: string; fr: Text; en: Text };
const isText = (value: unknown): value is Text => typeof value === "string" ||
  (Array.isArray(value) && value.every((item) => typeof item === "string"));

/** FNV-1a over JSON's UTF-16 code units, returned as eight lowercase hex digits. */
export function sourceHash(source: unknown): string {
  let hash = 0x811c9dc5;
  for (const char of JSON.stringify(source).split("")) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/** Arrays of objects keep numeric paths; bilingual string arrays count as one field. */
export function translatableFields(item: object): Field[] {
  const fields: Field[] = [];
  function visit(value: unknown, prefix: string) {
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    for (const [key, child] of Object.entries(record)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (isText(child) && isText(record[`${key}En`])) {
        fields.push({ path, fr: child, en: record[`${key}En`] as Text });
      } else if (child && typeof child === "object" &&
        isText((child as Record<string, unknown>).fr) && isText((child as Record<string, unknown>).en)) {
        const locale = child as { fr: Text; en: Text };
        fields.push({ path, fr: locale.fr, en: locale.en });
        // A locale object can also contain independently localized metadata (quotes.role).
        for (const [nestedKey, nested] of Object.entries(child)) {
          if (nested && typeof nested === "object" && !Array.isArray(nested)) {
            visit({ [nestedKey]: nested }, path);
          }
        }
      } else if (!key.endsWith("En")) visit(child, path);
    }
  }
  visit(item, "");
  return fields.sort((a, b) => a.path.localeCompare(b.path, "en"));
}

function itemsById(collections: Collection[]) {
  const items = new Map<string, object>();
  for (const { items: entries, key } of collections) {
    for (const item of entries) items.set(String((item as Record<string, unknown>)[key]), item);
  }
  return items;
}

function hasPath(item: object, path: string): boolean {
  let value: unknown = item;
  for (const key of path.split(".")) {
    if (["__proto__", "prototype", "constructor"].includes(key) || !value ||
      typeof value !== "object" || !Object.hasOwn(value, key)) return false;
    value = (value as Record<string, unknown>)[key];
  }
  return true;
}

/** $src hashes the sorted [path, French text] pairs for the entire item. */
export function collectionTemplate(collections: Collection[]): Overlay {
  return Object.fromEntries([...itemsById(collections)].flatMap(([id, item]) => {
    const fields = translatableFields(item);
    return fields.length ? [[id, {
      $src: sourceHash(fields.map(({ path, fr }) => [path, fr])),
      ...Object.fromEntries(fields.map(({ path, en }) => [path, en])),
    }]] : [];
  }));
}

/** Words of a French source text; tags and {{variables}} are not words. */
export function words(text: unknown): number {
  if (Array.isArray(text)) return text.reduce((sum: number, item) => sum + words(item), 0);
  if (typeof text !== "string") return 0;
  return text.replace(/<[^>]*>|\{\{[^}]*\}\}/g, " ").split(/\s+/).filter(Boolean).length;
}

/** French words of the collection, and those the overlay translates. */
export function collectionWords(collections: Collection[], overlay: Overlay = {}) {
  let total = 0;
  let translated = 0;
  for (const [id, item] of itemsById(collections)) {
    for (const { path, fr } of translatableFields(item)) {
      const count = words(fr);
      total += count;
      if (isText(overlay[id]?.[path])) translated += count;
    }
  }
  return { total, translated };
}

const PLURAL = /_(zero|one|two|few|many|other)$/;

/** French words of the interface strings, and those the language has, by key.
 *  A plural family counts as translated when the language has any of its forms:
 *  a language without a singular form has no `_one` key to give. */
export function interfaceWords(fr: unknown, other: unknown) {
  let total = 0;
  let translated = 0;
  const has = (value: unknown) => typeof value === "string" && value.trim() !== "";
  (function visit(source: unknown, target: unknown) {
    if (!source || typeof source !== "object") return;
    const theirs = target && typeof target === "object" ? (target as Record<string, unknown>) : {};
    for (const [key, child] of Object.entries(source)) {
      if (typeof child !== "string") { visit(child, theirs[key]); continue; }
      const count = words(child);
      total += count;
      const base = key.replace(PLURAL, "");
      const done = base === key ? has(theirs[key])
        : Object.entries(theirs).some(([theirKey, value]) => theirKey.replace(PLURAL, "") === base && PLURAL.test(theirKey) && has(value));
      if (done) translated += count;
    }
  })(fr, other);
  return { total, translated };
}

/** Rounded down: 100 only when nothing is missing. An empty source is complete. */
export function percent({ total, translated }: { total: number; translated: number }): number {
  return total ? Math.floor((100 * translated) / total) : 100;
}

type Pair = { fr: Text; en: Text };

/** What the overlay still lacks, by item and path, with the French source and
 *  the English shown in its place: the file a translator downloads. */
export function missingFields(collections: Collection[], overlay: Overlay = {}): Record<string, Record<string, Pair>> {
  const missing: Record<string, Record<string, Pair>> = {};
  for (const [id, item] of itemsById(collections)) {
    for (const { path, fr, en } of translatableFields(item)) {
      if (!isText(overlay[id]?.[path])) (missing[id] ??= {})[path] = { fr, en };
    }
  }
  return missing;
}

/** Interface strings the language lacks, by dotted key, same plural rule as interfaceWords. */
export function missingInterface(fr: unknown, en: unknown, other: unknown): Record<string, Pair> {
  const missing: Record<string, Pair> = {};
  const has = (value: unknown) => typeof value === "string" && value.trim() !== "";
  (function visit(source: unknown, english: unknown, target: unknown, prefix: string) {
    if (!source || typeof source !== "object") return;
    const theirs = target && typeof target === "object" ? (target as Record<string, unknown>) : {};
    const eng = english && typeof english === "object" ? (english as Record<string, unknown>) : {};
    for (const [key, child] of Object.entries(source)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (typeof child !== "string") { visit(child, eng[key], theirs[key], path); continue; }
      if (child === "" && eng[key] === "") continue;
      const base = key.replace(PLURAL, "");
      const done = base === key ? has(theirs[key])
        : Object.entries(theirs).some(([theirKey, value]) => theirKey.replace(PLURAL, "") === base && PLURAL.test(theirKey) && has(value));
      if (!done) missing[path] = { fr: child, en: typeof eng[key] === "string" ? (eng[key] as string) : "" };
    }
  })(fr, en, other, "");
  return missing;
}

export function collectionCoverage(collections: Collection[], overlay: Overlay = {}) {
  const items = itemsById(collections);
  const template = collectionTemplate(collections);
  let total = 0;
  let translated = 0;
  const unknown: string[] = [];
  const stale: string[] = [];
  for (const [id, fields] of Object.entries(template)) {
    for (const path of Object.keys(fields)) {
      if (path === "$src") continue;
      total++;
      if (Object.hasOwn(overlay[id] ?? {}, path) && isText(overlay[id][path])) translated++;
    }
  }
  for (const [id, fields] of Object.entries(overlay)) {
    const item = items.get(id);
    if (!item) { unknown.push(id); continue; }
    if (fields.$src !== undefined && fields.$src !== template[id]?.$src) stale.push(id);
    for (const path of Object.keys(fields)) {
      if (path !== "$src" && !hasPath(item, path)) unknown.push(`${id}.${path}`);
    }
  }
  return { total, translated, missing: total - translated, unknown, stale };
}
