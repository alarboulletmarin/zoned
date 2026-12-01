import { describe, expect, test } from "bun:test";
import { EMPTY_CHOICES, PREVIEW_MAX_MIN, previewBars, weekdayIndex } from "./todayEmpty";

describe("weekdayIndex", () => {
  test("lundi ouvre la semaine, dimanche la ferme", () => {
    expect(weekdayIndex(new Date(2026, 10, 30))).toBe(0);
    expect(weekdayIndex(new Date(2026, 11, 6))).toBe(6);
  });
});

describe("previewBars", () => {
  test.each([0, 1, 6])("la barre unique tombe sur le jour %d", (today) => {
    const bars = previewBars("draw", today);
    expect(bars).toHaveLength(7);
    expect(bars.flatMap((min, day) => (min > 0 ? [day] : []))).toEqual([today]);
  });

  test("les deux autres exemples ne dépendent pas du jour", () => {
    expect(previewBars("plan", 0)).toEqual(previewBars("plan", 6));
    expect(previewBars("week", 0)).toEqual(previewBars("week", 6));
  });

  test("sept jours, aucune barre au-delà de l'échelle", () => {
    for (const choice of EMPTY_CHOICES) {
      const bars = previewBars(choice, 6);
      expect(bars).toHaveLength(7);
      expect(Math.max(...bars)).toBeLessThanOrEqual(PREVIEW_MAX_MIN);
    }
  });
});
