import { expect, test } from "bun:test";
import i18n from "@/i18n";
import { formatDistanceWithUnit, formatSpeedWithUnit, convertDistanceText } from "./units";

test("display units localize decimal results without changing precision", () => {
  const previous = i18n.language;
  try {
    for (const lang of ["fr", "de", "it", "en"]) {
      i18n.language = lang;
      const separator = lang === "en" ? "." : ",";
      expect(formatDistanceWithUnit(45.5, "metric")).toBe(`45${separator}5 km`);
      expect(formatDistanceWithUnit(5, "imperial")).toBe(`3${separator}1 mi`);
      expect(formatSpeedWithUnit(12.5, "metric")).toBe(`12${separator}5 km/h`);
      expect(formatSpeedWithUnit(12.5, "imperial")).toBe(`7${separator}8 mph`);
      expect(convertDistanceText("5k", "imperial")).toBe(`3${separator}1mi`);
      expect(convertDistanceText("21.1km", "imperial")).toBe(`13${separator}1mi`);
      expect(convertDistanceText("400m", "imperial")).toBe("437yd");
    }
  } finally {
    i18n.language = previous;
  }
});
