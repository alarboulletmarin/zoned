/**
 * La règle a deux moitiés qui ne servent à rien l'une sans l'autre : la course
 * (un quart de la hauteur), pour le glissement franc, et l'élan, pour le
 * flick, qui part vite et s'arrête au bout de trois centimètres. Le second a
 * un plancher de course, sans quoi un tremblement rapide du pouce sur la barre
 * de titre fermerait la sheet que l'utilisateur vient d'ouvrir.
 */
import { describe, expect, test } from "bun:test";

import { shouldCloseSheet } from "./sheetDrag";

const close = (dy: number, height: number, velocity: number) => shouldCloseSheet({ dy, height, velocity });

describe("shouldCloseSheet", () => {
  test("au-delà du quart de la hauteur, ferme même lentement", () => {
    expect(close(101, 400, 0)).toBe(true);
    expect(close(165, 650, 0.1)).toBe(true);
  });

  test("en deçà, lent, la sheet revient", () => {
    expect(close(100, 400, 0)).toBe(false);
    expect(close(150, 650, 0.2)).toBe(false);
  });

  test("le flick court ferme sur son seul élan", () => {
    expect(close(41, 650, 0.7)).toBe(true);
  });

  test("le tremblement rapide ne ferme pas : l'élan a un plancher de course", () => {
    expect(close(40, 650, 5)).toBe(false);
    expect(close(10, 650, 5)).toBe(false);
  });

  test("le geste vers le haut ou nul ne ferme jamais", () => {
    expect(close(-150, 400, -2)).toBe(false);
    expect(close(0, 400, 0)).toBe(false);
  });
});
