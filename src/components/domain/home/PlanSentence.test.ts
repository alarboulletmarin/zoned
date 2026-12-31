import { describe, expect, test } from "bun:test";
import de from "@/i18n/locales/de/homepage.json";
import en from "@/i18n/locales/en/homepage.json";
import es from "@/i18n/locales/es/homepage.json";
import fr from "@/i18n/locales/fr/homepage.json";
import it from "@/i18n/locales/it/homepage.json";

/** Les lignes d'une phrase, sur téléphone (`l`) et au-delà (`r`). */
const lines = (sentence: string) => ["l", "r"].map((tag) => sentence.split(`<${tag}>`).length - 1);

describe("the sentence of the home page", () => {
  test.each(Object.entries({ de, en, es, fr, it }))("keeps its line count when the goal changes (%s)", (_, { home }) => {
    const { sentence, sentenceZero_one, sentenceZero_other } = home.build;
    expect(lines(sentence)[0]).toBeGreaterThan(0);
    // En français, le trou mes 30 premières minutes se coupe : sa ligne en vaut deux.
    const wrapped = home === fr.home ? 1 : 0;
    for (const zero of [sentenceZero_one, sentenceZero_other]) {
      const [phone, wide] = lines(zero);
      expect([phone + wrapped, wide]).toEqual(lines(sentence));
    }
  });
});
