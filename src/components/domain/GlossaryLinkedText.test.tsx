import { describe, expect, mock, test } from "bun:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import i18next from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { buildContentMatcher } from "@/lib/content-matcher";
import type { ArticleMeta } from "@/data/articles";
import type { GlossaryTerm } from "@/data/glossary/types";

mock.module("@/i18n", () => ({ default: { language: "fr" } }));

const glycogen = {
  id: "glycogene",
  term: "Glycogène",
  termEn: "Glycogen",
  shortDefinition: "Réserve de sucre.",
  shortDefinitionEn: "Stored sugar.",
} as unknown as GlossaryTerm;

const atl = {
  id: "atl",
  term: "Fatigue",
  termEn: "Fatigue",
  shortDefinition: "Elle vide le glycogène.",
  shortDefinitionEn: "It drains glycogen.",
} as unknown as GlossaryTerm;

const article = {
  slug: "recovery",
  category: "training",
  title: "Récupérer",
  titleEn: "Recover",
  description: "Refaire le glycogène.",
  descriptionEn: "Refill glycogen.",
  readTime: 5,
} as unknown as ArticleMeta;

let matcherLang = "fr";
mock.module("@/contexts/GlossaryMatcherContext", () => ({
  useGlossaryMatcher: () => buildContentMatcher([glycogen, atl], [], matcherLang),
}));

const { GlossaryCard } = await import("./GlossaryCard");
const { ArticleCard } = await import("./ArticleCard");
const { GlossaryLinkedText } = await import("./GlossaryLinkedText");

async function render(lang: string, element: ReactElement) {
  matcherLang = lang;
  const i18n = i18next.createInstance();
  await i18n.use(initReactI18next).init({ lng: lang, resources: {}, interpolation: { escapeValue: false } });
  return renderToStaticMarkup(
    createElement(I18nextProvider, { i18n }, createElement(MemoryRouter, null, element)),
  );
}

describe("glossary links", () => {
  test("a term matching its acronym is printed once", async () => {
    const term = { ...glycogen, id: "bcaa", term: "BCAA", acronym: "BCAA" };
    const html = await render("fr", createElement(GlossaryCard, { term }));
    expect(html.match(/BCAA/g)).toHaveLength(1);
  });

  for (const lang of ["fr", "en", "it"]) {
    test(`a card that is a link holds no other link (${lang})`, async () => {
      for (const card of [createElement(GlossaryCard, { term: atl }), createElement(ArticleCard, { article })]) {
        const html = await render(lang, card);
        expect(html.match(/<a /g)).toHaveLength(1);
        expect(html.toLowerCase()).toContain("glyco");
      }
    });
  }

  test("term links keep the page language", async () => {
    const link = (lang: string, text: string) => render(lang, createElement(GlossaryLinkedText, { text }));
    expect(await link("fr", "Le glycogène")).toContain('href="/glossary/glycogene"');
    expect(await link("en", "The glycogen")).toContain('href="/glossary/glycogene?lang=en"');
    expect(await link("it", "Il glycogen")).toContain('href="/glossary/glycogene?lang=it"');
  });
});
