import { describe, expect, test } from "bun:test";
import { DEFAULT_LANGUAGE, LANGUAGE_CODES } from "../src/i18n/languages";
import { unlocalizedContentLinks } from "./prerender-links";

describe("prerender public content language guard", () => {
  for (const lang of LANGUAGE_CODES.filter((code) => code !== DEFAULT_LANGUAGE)) {
    test(`rejects missing and incorrect language parameters (${lang})`, () => {
      for (const path of ["/workout/TMP-013", "/glossary/vma", "/learn/zones", "/collections/objectif-marathon"]) {
        expect(unlocalizedContentLinks(`<a href="${path}">Link</a>`, lang)).toEqual([path]);
        expect(unlocalizedContentLinks(`<a href="${path}?lang=fr">Link</a>`, lang)).toEqual([`${path}?lang=fr`]);
        expect(unlocalizedContentLinks(`<a href="${path}?view=all&amp;lang=${lang}#details">Link</a>`, lang)).toEqual([]);
      }
    });
    test(`only checks anchors to public content (${lang})`, () => {
      expect(unlocalizedContentLinks('<link href="/learn/zones"/><a href="/workout/builder/TMP-013">Edit</a><a href="/today">Today</a><a href="https://example.com/learn/zones">External</a>', lang)).toEqual([]);
      expect(unlocalizedContentLinks('<a href="https://zoned.run/learn/zones">Article</a>', lang)).toEqual(["https://zoned.run/learn/zones"]);
    });
  }
  test("French links need no language parameter", () => {
    expect(unlocalizedContentLinks('<a href="/workout/TMP-013">Session</a>', "fr")).toEqual([]);
  });
});
