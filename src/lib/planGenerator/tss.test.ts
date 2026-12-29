import { describe, expect, test } from "bun:test";

import {
  tssFromHoursAndIf,
  bikeTssFromZone,
  swimTssFromZone,
  runTssFromZone,
  crossDisciplineTss,
  tssMatchRatio,
} from "./tss";

describe("tssFromHoursAndIf", () => {
  test("1h at threshold (IF=1.0) = 100 TSS", () => {
    expect(tssFromHoursAndIf(1, 1.0)).toBe(100);
  });

  test("scales with duration", () => {
    expect(tssFromHoursAndIf(2, 1.0)).toBe(200);
    expect(tssFromHoursAndIf(0.5, 1.0)).toBe(50);
  });

  test("scales with IF squared", () => {
    expect(tssFromHoursAndIf(1, 0.5)).toBe(25);
    expect(tssFromHoursAndIf(1, 1.2)).toBe(144);
  });

  test("guards against invalid inputs", () => {
    expect(tssFromHoursAndIf(-1, 1.0)).toBe(0);
    expect(tssFromHoursAndIf(1, 0)).toBe(0);
    expect(tssFromHoursAndIf(NaN, 1.0)).toBe(0);
  });
});

describe("bike TSS", () => {
  test("zone-based endurance ride (Z2, 2h) matches Coggan Z2 IF (0.70)", () => {
    // 2h × 0.70² × 100 = 98
    expect(bikeTssFromZone(120, "Z2")).toBe(98);
  });
});

describe("swim TSS", () => {
  test("zone-based endurance swim (Z2, 45min) matches CSS Z2 IF (0.75)", () => {
    // 0.75h × 0.75² × 100 = 42.1875 → 42
    expect(swimTssFromZone(45, "Z2")).toBe(42);
  });
});

describe("cross-discipline TSS invariants", () => {
  test("1h Z2 running and cycling produce identical TSS (same IF 0.70)", () => {
    expect(runTssFromZone(60, 2)).toBe(bikeTssFromZone(60, "Z2"));
  });

  test("1h threshold (Z4) is anchored to 100 TSS in both running and cycling", () => {
    expect(runTssFromZone(60, 4)).toBe(100);
    expect(bikeTssFromZone(60, "Z4")).toBe(100);
  });

  test("1h Z2 swim is within ±20% of run Z2 (slightly higher due to CSS IF 0.75)", () => {
    const runTss = runTssFromZone(60, 2);
    const swimTss = swimTssFromZone(60, "Z2");
    const ratio = swimTss / runTss;
    expect(ratio).toBeGreaterThanOrEqual(0.85);
    expect(ratio).toBeLessThanOrEqual(1.20);
  });
});

describe("run TSS", () => {
  test("1h at Z4 ≈ 100 TSS", () => {
    expect(runTssFromZone(60, 4)).toBe(100);
  });

  test("easy Z2 hour < Z4 hour", () => {
    expect(runTssFromZone(60, 2)).toBeLessThan(runTssFromZone(60, 4));
  });
});

describe("crossDisciplineTss dispatcher", () => {
  test("dispatches to the right per-discipline formula", () => {
    expect(
      crossDisciplineTss({ discipline: "running", durationMin: 60, zone: 4 }),
    ).toBe(runTssFromZone(60, 4));

    expect(
      crossDisciplineTss({ discipline: "cycling", durationMin: 60, zone: "Z4" }),
    ).toBe(bikeTssFromZone(60, "Z4"));

    expect(
      crossDisciplineTss({ discipline: "swimming", durationMin: 45, zone: "Z3" }),
    ).toBe(swimTssFromZone(45, "Z3"));
  });
});

describe("tssMatchRatio", () => {
  test("returns candidate/target", () => {
    expect(tssMatchRatio(55, 50)).toBeCloseTo(1.1, 5);
    expect(tssMatchRatio(45, 50)).toBeCloseTo(0.9, 5);
  });

  test("returns 0 for invalid target", () => {
    expect(tssMatchRatio(50, 0)).toBe(0);
  });
});
