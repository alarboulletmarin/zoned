import { describe, expect, test } from "bun:test";
import { LANGUAGES, type SupportedLanguage } from "@/i18n/languages";
import { loadLexicons } from "./lexicon";
import { parse } from "./phrase";

// Les exemples et les blocs à ajouter sont des phrases : chacune doit se lire dans sa langue, sans mot inconnu.
const languages = Object.keys(LANGUAGES) as SupportedLanguage[];
describe("phrases proposées par le créateur", () => {
  for (const lang of languages) {
    test(lang, async () => {
      const { compose } = (await import(`../../i18n/locales/${lang}/calculators.json`)).default.workoutBuilder;
      const french = (await import("../../i18n/locales/fr/calculators.json")).default.workoutBuilder.compose;
      const [words] = await loadLexicons(lang);
      const reference = await loadLexicons("fr");
      const read = (text: string) => parse(text, lang, [words]);
      // La note (lignes droites, strides) s'écrit dans la langue : seule sa présence se compare.
      const shape = (tree: unknown) => JSON.stringify(tree, (key, value) => (key === "note" ? Boolean(value) : value));
      for (const key of Object.keys(french.examples) as (keyof typeof french.examples)[]) {
        const said = read(compose.examples[key]);
        expect(said.bad).toEqual([]);
        expect(shape(said.tree)).toBe(shape(parse(french.examples[key], "fr", reference).tree));
      }
      for (const key of Object.keys(french.add) as (keyof typeof french.add)[]) {
        const said = read(compose.add[key].phrase);
        expect(said.bad).toEqual([]);
        expect(said.tree).toHaveLength(1);
        expect(shape(said.tree)).toBe(shape(parse(french.add[key].phrase, "fr", reference).tree));
      }
    });
  }
});
