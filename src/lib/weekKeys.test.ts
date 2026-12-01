import { describe, expect, test } from "bun:test";
import { weekForKey } from "./weekKeys";

const press = (key: string, over: object = {}) => ({
  key,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  repeat: false,
  defaultPrevented: false,
  target: { closest: () => null },
  ...over,
});
/** Un élément qui se trouve dans `inside` (un sélecteur de la liste). */
const within = (inside: string) => ({ closest: (list: string) => (list.split(", ").includes(inside) ? {} : null) });

describe("weekForKey", () => {
  test("droite la suivante, gauche la précédente", () => {
    expect(weekForKey(press("ArrowRight"), 4, 10)).toBe(5);
    expect(weekForKey(press("ArrowLeft"), 4, 10)).toBe(3);
  });
  test("s'arrête aux bornes", () => {
    expect(weekForKey(press("ArrowLeft"), 1, 10)).toBeNull();
    expect(weekForKey(press("ArrowRight"), 10, 10)).toBeNull();
    expect(weekForKey(press("ArrowLeft"), 1, 1)).toBeNull();
    expect(weekForKey(press("ArrowRight"), 1, 1)).toBeNull();
    expect(weekForKey(press("ArrowRight"), 1, 2)).toBe(2);
  });
  test.each(["ArrowUp", "ArrowDown", "Enter", "Escape", " ", "a"])("ignore %s", (key) => {
    expect(weekForKey(press(key), 4, 10)).toBeNull();
  });
  test.each(["altKey", "ctrlKey", "metaKey", "shiftKey", "repeat", "defaultPrevented"])("ignore avec %s", (flag) => {
    expect(weekForKey(press("ArrowRight", { [flag]: true }), 4, 10)).toBeNull();
  });
  test.each(["input", "textarea", "select", "dialog", "[role='dialog']", "[role='menu']", "[role='radiogroup']", "[role='slider']"])(
    "laisse les flèches à %s",
    (selector) => {
      expect(weekForKey(press("ArrowRight", { target: within(selector) }), 4, 10)).toBeNull();
    },
  );
  test("un document sans focus, ou une cible sans closest", () => {
    expect(weekForKey(press("ArrowRight", { target: null }), 4, 10)).toBe(5);
    expect(weekForKey(press("ArrowRight", { target: {} }), 4, 10)).toBe(5);
  });
});
