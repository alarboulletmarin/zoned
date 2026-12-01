/** Ce qui se sert déjà des flèches : champs, menus, boîtes, choix groupés. */
const OWN_ARROWS = [
  "input",
  "textarea",
  "select",
  "[contenteditable]:not([contenteditable='false'])",
  "dialog",
  ...["dialog", "menu", "menubar", "listbox", "combobox", "radiogroup", "tablist", "slider"].map((r) => `[role='${r}']`),
].join(", ");

/** Une boîte ou un menu ouvert prend les flèches, où que soit le focus. */
export const OPEN_LAYER = "dialog[open], [role='menu'][data-state='open'], [role='dialog'][data-state='open']";

type ArrowEvent = Pick<
  KeyboardEvent,
  "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "repeat" | "defaultPrevented"
> & { target: unknown };

/**
 * La semaine où mène une touche, le pendant du glissé : flèche droite la
 * suivante, gauche la précédente. `null` quand la touche n'est pas pour nous.
 */
export function weekForKey(e: ArrowEvent, week: number, total: number): number | null {
  const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  // Alt + flèche est le retour du navigateur ; maintenue, une touche ne défile pas.
  if (step === 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat || e.defaultPrevented) return null;
  const target = e.target as { closest?: (selector: string) => unknown } | null;
  if (target?.closest?.(OWN_ARROWS)) return null;
  const next = week + step;
  return next >= 1 && next <= total ? next : null;
}
