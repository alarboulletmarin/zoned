import type { TextSource } from "@/i18n/overlay";

export type CatalogueText = string | string[];

/** One block of the page shown in a fallback language, and what its panel needs. */
export type FallbackEntry = {
  el: HTMLElement | null;
  source: TextSource;
  /** Key under `translate.fields` and `translate.titles`: the field, or a kind such as "step". */
  kind: string;
  from: string;
  fr: CatalogueText | undefined;
  en: CatalogueText | undefined;
};

type State = { entries: ReadonlyMap<string, FallbackEntry>; open: string | null };

const EMPTY: State = { entries: new Map(), open: null };
let state: State = EMPTY;
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  for (const listener of listeners) listener();
}

/** Page order, so Next passage follows the reading order whatever mounted first. */
export function ordered(entries: ReadonlyMap<string, FallbackEntry>): [string, FallbackEntry][] {
  return [...entries].sort(([, a], [, b]) => {
    if (!a.el || !b.el || a.el === b.el) return 0;
    return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  });
}

export const fallbackStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  get: () => state,
  getServer: () => EMPTY,
  add(key: string, entry: FallbackEntry) {
    set({ ...state, entries: new Map(state.entries).set(key, entry) });
  },
  remove(key: string) {
    const entries = new Map(state.entries);
    entries.delete(key);
    set({ entries, open: state.open === key ? null : state.open });
  },
  open(key: string | null) {
    set({ ...state, open: key });
  },
  /** The block after `key` in page order, wrapping to the first. */
  next(key: string | null) {
    const list = ordered(state.entries);
    if (!list.length) return null;
    const index = list.findIndex(([candidate]) => candidate === key);
    return list[(index + 1) % list.length][0];
  },
};
