import { describe, expect, test } from "bun:test";
import { resultText } from "./unified-search";
import italian from "@/data/i18n/it/command-surfaces.json";
import { COMMAND_SURFACES } from "@/data/command-surfaces";

const surface = { title: "Aujourd'hui", titleEn: "Today", titleIt: "Oggi", subtitle: "Ta séance", subtitleEn: "Your session" };

describe("resultText", () => {
  test("marks the lines that fell back in an optional language", () => {
    expect(resultText(surface, "title", "subtitle", "it")).toEqual({
      title: "Oggi", subtitle: "Your session", titleLang: undefined, subtitleLang: "en",
    });
  });

  test("adds nothing in French and English", () => {
    for (const lang of ["fr", "en"]) {
      const { titleLang, subtitleLang } = resultText(surface, "title", "subtitle", lang);
      expect([titleLang, subtitleLang]).toEqual([undefined, undefined]);
    }
  });
});

test("every quick access surface has an Italian title", () => {
  const overlay: Record<string, { title?: string }> = italian;
  const missing = COMMAND_SURFACES.filter((s) => s.featured && !overlay[s.id]?.title).map((s) => s.id);
  expect(missing).toEqual([]);
});
