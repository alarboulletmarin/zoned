import { describe, expect, test } from "bun:test";
import { calculateFueling } from "./calculator";
import { formatFluidVolume } from "@/lib/units";

describe("fueling fluid display units", () => {
  test("the shared formatter handles amounts, ranges and the existing metric spacing", () => {
    expect(formatFluidVolume(170, "metric")).toBe("170 ml");
    expect(formatFluidVolume(170, "imperial")).toBe("6 fl oz");
    expect(formatFluidVolume([150, 200], "imperial")).toBe("5-7 fl oz");
    expect(formatFluidVolume([400, 600], "metric", "")).toBe("400-600ml");
    expect(formatFluidVolume(170, "metric", "\u00a0")).toBe("170\u00a0ml");
  });

  // Independently convert the numeric quantities present in the original
  // metric output, not just the unit suffix (including both ends of ranges).
  const expectedImperial = (metric: string) =>
    metric.replace(/(\d+)(?:-(\d+))?\s*ml\b/g, (_, lo: string, hi?: string) => {
      const convert = (n: string) => Math.round(Number(n) / 29.5735);
      return `${convert(lo)}${hi === undefined ? "" : `-${convert(hi)}`} fl oz`;
    });

  const actionKeys = ["action", "actionEn", "actionIt", "actionDe", "actionEs"] as const;
  const tipKeys = ["text", "textEn", "textIt", "textDe", "textEs"] as const;
  for (const durationMin of [25, 45, 60, 75, 90, 120, 151, 180, 215, 240, 360, 480]) {
    test(`${durationMin} min: all five languages use the selected display units only`, () => {
      const input = { durationMin, distanceKm: durationMin / 5, bodyWeightKg: 70 };
      const metric = calculateFueling({ ...input, unitSystem: "metric" });
      const imperial = calculateFueling({ ...input, unitSystem: "imperial" });
      expect(calculateFueling(input)).toEqual(metric);
      const { timeline: metricTimeline, tips: metricTips, ...metricNumbers } = metric;
      const { timeline: imperialTimeline, tips: imperialTips, ...imperialNumbers } = imperial;
      expect(imperialNumbers).toEqual(metricNumbers);
      expect(imperialTimeline).toHaveLength(metricTimeline.length);
      expect(imperialTips).toHaveLength(metricTips.length);
      metricTimeline.forEach((checkpoint, index) => {
        const converted = imperialTimeline[index];
        expect(converted.timeMin).toBe(checkpoint.timeMin);
        for (const key of actionKeys) {
          expect(converted[key]).toBe(expectedImperial(checkpoint[key]));
          expect(converted[key]).not.toMatch(/\bml\b/i);
        }
      });
      metricTips.forEach((tip, index) => {
        for (const key of tipKeys) {
          expect(imperialTips[index][key]).toBe(expectedImperial(tip[key]));
          expect(imperialTips[index][key]).not.toMatch(/\bml\b/i);
        }
      });
      expect(metricTimeline.find((checkpoint) => checkpoint.timeMin === -15)?.actionEn).toContain("150-200ml");
      expect(imperialTimeline.find((checkpoint) => checkpoint.timeMin === -15)?.actionEn).toContain("5-7 fl oz");
    });
  }
});
