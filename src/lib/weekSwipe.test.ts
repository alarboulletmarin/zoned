import { describe, expect, test } from "bun:test";
import { landingOffset, neighbourWeek, swipeAxis, swipeOffset, swipeTarget } from "./weekSwipe";

describe("swipeAxis", () => {
  test("n'a pas d'axe sous 10 px, un tap reste un tap", () => {
    expect(swipeAxis(0, 0)).toBeNull();
    expect(swipeAxis(9, -9)).toBeNull();
  });
  test("suit le plus grand écart, le vertical gagne l'égalité", () => {
    expect(swipeAxis(-10, 0)).toBe("x");
    expect(swipeAxis(12, 11)).toBe("x");
    expect(swipeAxis(12, 12)).toBe("y");
    expect(swipeAxis(3, -40)).toBe("y");
  });
});

describe("swipeOffset", () => {
  test("suit le doigt entre deux semaines", () => {
    expect(swipeOffset(-120, 4, 10)).toBe(-120);
    expect(swipeOffset(120, 4, 10)).toBe(120);
  });
  test("résiste aux deux bornes, et des deux côtés d'un plan d'une semaine", () => {
    expect(swipeOffset(100, 1, 10)).toBe(25);
    expect(swipeOffset(-100, 10, 10)).toBe(-25);
    expect(swipeOffset(100, 1, 1)).toBe(25);
    expect(swipeOffset(-100, 1, 1)).toBe(-25);
  });
});

describe("swipeTarget", () => {
  test("valide à 60 px, pas à 59", () => {
    expect(swipeTarget(-60, 0, 4, 10)).toBe(5);
    expect(swipeTarget(60, 0, 4, 10)).toBe(3);
    expect(swipeTarget(-59, 0, 4, 10)).toBe(4);
    expect(swipeTarget(0, 0, 4, 10)).toBe(4);
  });
  test("une semaine par geste, même très long", () => {
    expect(swipeTarget(-5000, -9, 4, 10)).toBe(5);
  });
  test("un coup sec valide tôt, pas un frôlement", () => {
    expect(swipeTarget(-24, -0.4, 4, 10)).toBe(5);
    expect(swipeTarget(24, 0.4, 4, 10)).toBe(3);
    expect(swipeTarget(-23, -2, 4, 10)).toBe(4);
    expect(swipeTarget(-40, -0.39, 4, 10)).toBe(4);
  });
  test("repartir en arrière d'un coup sec annule", () => {
    expect(swipeTarget(-200, 0.4, 4, 10)).toBe(4);
    expect(swipeTarget(200, -1, 4, 10)).toBe(4);
  });
  test("ne sort jamais du plan", () => {
    expect(swipeTarget(300, 2, 1, 10)).toBe(1);
    expect(swipeTarget(-300, -2, 10, 10)).toBe(10);
    expect(swipeTarget(300, 2, 1, 1)).toBe(1);
    expect(swipeTarget(-300, -2, 1, 2)).toBe(2);
    expect(swipeTarget(-300, -2, 52, 52)).toBe(52);
  });
});

describe("la semaine voisine", () => {
  test("elle suit le sens du doigt, jamais hors du plan", () => {
    expect(neighbourWeek(-1, 3, 10)).toBe(4);
    expect(neighbourWeek(1, 3, 10)).toBe(2);
    expect(neighbourWeek(0, 3, 10)).toBeNull();
    expect(neighbourWeek(40, 1, 10)).toBeNull();
    expect(neighbourWeek(-40, 10, 10)).toBeNull();
    expect(neighbourWeek(-40, 1, 1)).toBeNull();
  });

  test("au changement, la piste se pose où la voisine se trouvait", () => {
    expect(landingOffset(-200, 3, 4, 382)).toBe(182);
    expect(landingOffset(200, 3, 2, 382)).toBe(-182);
    expect(landingOffset(0, 2, 9, 382)).toBe(382);
  });
});
