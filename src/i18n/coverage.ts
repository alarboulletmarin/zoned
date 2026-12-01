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
