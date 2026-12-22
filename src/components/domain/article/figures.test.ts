import { describe, expect, test } from "bun:test";
import { loadArticleContent } from "@/data/articles";
import { ARTICLE_FIGURES } from "./figures";

const MAX_WORDS = 250;

describe("article sheets", () => {
  for (const slug of Object.keys(ARTICLE_FIGURES)) {
    for (const field of ["content", "contentEn"] as const) {
      test(`${slug}, ${field}: short, and sourced`, async () => {
        const text = (await loadArticleContent(slug))![field];
        const [body, sources] = text.split("\n## Sources\n");
        const words = body
          .replace(/\]\([^)]*\)/g, "")
          .split(/\s+/)
          .filter((w) => /[\p{L}\p{N}]/u.test(w));
        expect(words.length).toBeLessThanOrEqual(MAX_WORDS);

        const lines = sources.trim().split("\n");
        for (const line of lines) expect(line).toMatch(/^- \[.+\]\(https:\/\/.+\)$/);

        // Every study named in the text is in the list, and the other way round.
        const cited = [...body.matchAll(/\((\p{L}+), (\d{4})\)/gu)].map((m) => `${m[1]} ${m[2]}`);
        const listed = lines.map((l) => l.replace(/^- \[(\p{L}+).*?(\d{4}).*$/u, "$1 $2"));
        expect(listed.sort()).toEqual([...new Set(cited)].sort());
      });
    }
  }
});
