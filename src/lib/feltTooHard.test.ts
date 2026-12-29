import { describe, expect, test } from "bun:test";
import { feltTooHard } from "./feltTooHard";

describe("feltTooHard", () => {
  test("9 et 10 sur une séance facile", () => {
    for (const sessionType of ["recovery", "endurance", "long_run"] as const) {
      expect(feltTooHard({ sessionType }, 9)).toBe(true);
      expect(feltTooHard({ sessionType }, 10)).toBe(true);
    }
  });
  test("ni à 8, ni sans ressenti, ni sur une séance dure", () => {
    expect(feltTooHard({ sessionType: "endurance" }, 8)).toBe(false);
    expect(feltTooHard({ sessionType: "endurance" }, undefined)).toBe(false);
    expect(feltTooHard({ sessionType: "vo2max" }, 10)).toBe(false);
  });
});
