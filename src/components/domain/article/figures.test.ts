import { describe, expect, test } from "bun:test";
import de from "@/data/i18n/de/articles.json";
import it from "@/data/i18n/it/articles.json";
import uiDe from "@/i18n/locales/de/content.json";
import uiEn from "@/i18n/locales/en/content.json";
import uiFr from "@/i18n/locales/fr/content.json";
import uiIt from "@/i18n/locales/it/content.json";
import { loadArticleContent } from "@/data/articles";
import { articleQuestions } from "@/data/articles/questions";
import { ARTICLE_FIGURES } from "./figures";

const MAX_WORDS = 250;
/** Nine questions: short answers, but nine of them. */
const MAX_WORDS_FAQ = 400;

const SOURCES = /\n## (?:Sources|Fonti|Quellen)\n/;

async function versions(slug: string): Promise<Record<string, string>> {
  if (slug === "methodology") {
    return Object.fromEntries(Object.entries({ fr: uiFr, en: uiEn, it: uiIt, de: uiDe }).map(([l, ui]) => [l, ui.methodology.body]));
  }
  const { content, contentEn } = (await loadArticleContent(slug))!;
  const overlay = (all: Record<string, { content?: string }>) => all[slug].content!;
  return { fr: content, en: contentEn, it: overlay(it), de: overlay(de) };
}

describe("article sheets", () => {
  for (const slug of [...Object.keys(ARTICLE_FIGURES), "methodology"]) {
    test(`${slug}: short and sourced, the same studies in every language`, async () => {
      const texts = await versions(slug);
      const studies: Record<string, string[]> = {};
      for (const [lang, text] of Object.entries(texts)) {
        const [body, sources] = text.split(SOURCES);
        const words = body
          .replace(/\]\([^)]*\)/g, "")
          .split(/\s+/)
          .filter((w) => /[\p{L}\p{N}]/u.test(w));
        expect(words.length, lang).toBeLessThanOrEqual(slug === "faq" ? MAX_WORDS_FAQ : MAX_WORDS);

        const lines = sources.trim().split("\n");
        for (const line of lines) expect(line).toMatch(/^- \[.+\]\(https:\/\/[^()\s]+\)$/);

        // Every study named in the text is in the list, and the other way round.
        const cited = [...body.matchAll(/\((\p{Lu}[\p{L} ]+, \d{4})\)/gu)].map((m) => m[1]);
        const listed = lines.map((l) => l.replace(/^- \[(.+?)(?: et al\.)?, (\d{4})\..*$/u, "$1, $2"));
        expect(listed.sort(), lang).toEqual([...new Set(cited)].sort());
        studies[lang] = listed;
      }
      for (const lang of ["en", "it", "de"]) expect(studies[lang]).toEqual(studies.fr);
    });
  }

  test("the FAQ structured data carries every question on the page", async () => {
    for (const text of Object.values(await versions("faq"))) {
      const questions = articleQuestions(text);
      expect(questions).toHaveLength(9);
      for (const { question, answer } of questions) {
        expect(question).toEndWith("?");
        expect(answer).not.toMatch(/[[\]*#]/);
      }
    }
  });
});
