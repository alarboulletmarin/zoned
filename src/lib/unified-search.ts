import { extraLanguages, fallbackLangOf, pickField } from "@/lib/i18n-utils";
// src/lib/unified-search.ts
// Unified search across workouts, collections, calculators, guides, articles,
// glossary terms and navigable product pages.

import { searchWorkouts } from "@/data/workouts";
import { searchStrengthSessions } from "@/data/strength";
import { getAllArticleMeta } from "@/data/articles/metadata";
import { loadAllTerms } from "@/data/glossary";
import { getAllCollections } from "@/data/collections";
import { searchSurfaces, type SurfaceSection } from "@/data/command-surfaces";
import { normalizeSearch } from "@/lib/search-utils";

export type SearchResultType =
  | "workout"
  | "collection"
  | "calculator"
  | "guide"
  | "article"
  | "glossary"
  | "page";

export interface UnifiedSearchResult {
  type: SearchResultType;
  id: string;
  title: string;
  subtitle?: string;
  /** Set when the text fell back from an optional language. */
  titleLang?: string;
  subtitleLang?: string;
  url: string;
}

export interface UnifiedSearchResults {
  workouts: UnifiedSearchResult[];
  collections: UnifiedSearchResult[];
  calculators: UnifiedSearchResult[];
  guides: UnifiedSearchResult[];
  articles: UnifiedSearchResult[];
  glossary: UnifiedSearchResult[];
  pages: UnifiedSearchResult[];
  total: number;
}

/** Maps a static surface section to the result type used by the palette. */
const SURFACE_SECTION_TYPE: Record<SurfaceSection, SearchResultType> = {
  calculator: "calculator",
  guide: "guide",
  page: "page",
};

const emptyResults = (): UnifiedSearchResults => ({
  workouts: [],
  collections: [],
  calculators: [],
  guides: [],
  articles: [],
  glossary: [],
  pages: [],
  total: 0,
});

/** "40 min" asks for a length, not for those characters. */
export function durationQuery(query: string): number | null {
  const match = /^(\d{1,3}) ?(min|mins|minutes?|minuten|minutos?|minuti)$/i.exec(query.trim());
  return match ? Number(match[1]) : null;
}

/** Nearest first: ranges holding `minutes`, then by distance to their middle. */
export function byNearestDuration<T extends { typicalDuration: { min: number; max: number } }>(
  workouts: T[],
  minutes: number,
): T[] {
  const gap = ({ typicalDuration: { min, max } }: T) => Math.max(min - minutes, minutes - max, 0);
  const offMiddle = ({ typicalDuration: { min, max } }: T) => Math.abs((min + max) / 2 - minutes);
  return [...workouts].sort((a, b) => gap(a) - gap(b) || offMiddle(a) - offMiddle(b));
}

/** A result's two lines in `lang`, and the language each one fell back to. */
export function resultText(obj: object, titleField: string, subtitleField: string, lang: string) {
  return {
    title: pickField(obj, titleField, lang) as string,
    subtitle: pickField(obj, subtitleField, lang) as string,
    titleLang: fallbackLangOf(obj, titleField, lang),
    subtitleLang: fallbackLangOf(obj, subtitleField, lang),
  };
}

export async function unifiedSearch(
  query: string,
  lang: string,
  maxPerType: number = 5,
): Promise<UnifiedSearchResults> {
  const trimmed = query.trim();
  if (!trimmed) {
    return emptyResults();
  }

  const lowerQuery = normalizeSearch(trimmed);

  const minutes = durationQuery(trimmed);

  // Run all searches in parallel. A length is matched against every session.
  const [workoutResults, strengthResults, glossaryTerms] = await Promise.all([
    searchWorkouts(minutes === null ? trimmed : ""),
    searchStrengthSessions(minutes === null ? trimmed : ""),
    loadAllTerms(),
  ]);

  // --- Workouts (running + strength merged) ---
  const allWorkoutResults = [...workoutResults, ...strengthResults];

  const workouts: UnifiedSearchResult[] = (
    minutes === null ? allWorkoutResults : byNearestDuration(allWorkoutResults, minutes)
  )
    .slice(0, maxPerType)
    .map((w) => ({
      type: "workout" as const,
      id: w.id,
      ...resultText(w, "name", "description", lang),
      url: `/workout/${w.id}`,
    }));

  // --- Articles ---
  const allArticles = getAllArticleMeta();
  const matchingArticles = allArticles.filter((a) => {
    const searchable = normalizeSearch(
      [a.title, a.titleEn, a.description, a.descriptionEn, ...extraLanguages(a, "title"), ...extraLanguages(a, "description")].join(" ")
    );
    return searchable.includes(lowerQuery);
  });

  const articles: UnifiedSearchResult[] = matchingArticles
    .slice(0, maxPerType)
    .map((a) => ({
      type: "article" as const,
      id: a.id,
      ...resultText(a, "title", "description", lang),
      url: `/learn/${a.slug}`,
    }));

  // --- Glossary ---
  const matchingTerms = glossaryTerms.filter((t) => {
    const searchable = normalizeSearch(
      [
        t.term,
        t.termEn,
        t.acronym,
        t.shortDefinition,
        ...(t.keywords ?? []),
        ...extraLanguages(t, "term"),
        ...extraLanguages(t, "shortDefinition"),
        ...extraLanguages(t, "acronym"),
        ...extraLanguages(t, "keywords"),
      ]
        .filter(Boolean)
        .join(" ")
    );
    return searchable.includes(lowerQuery);
  });

  const glossary: UnifiedSearchResult[] = matchingTerms
    .slice(0, maxPerType)
    .map((t) => ({
      type: "glossary" as const,
      id: t.id,
      ...resultText(t, "term", "shortDefinition", lang),
      url: `/glossary/${t.id}`,
    }));

  // --- Collections ---
  const matchingCollections = getAllCollections().filter((c) => {
    const searchable = normalizeSearch(
      [c.name, c.nameEn, c.description, c.descriptionEn, ...c.tags, ...extraLanguages(c, "name"), ...extraLanguages(c, "description"), ...extraLanguages(c, "tags")].join(" ")
    );
    return searchable.includes(lowerQuery);
  });

  const collections: UnifiedSearchResult[] = matchingCollections
    .slice(0, maxPerType)
    .map((c) => ({
      type: "collection" as const,
      id: c.id,
      ...resultText(c, "name", "description", lang),
      url: `/collections/${c.slug}`,
    }));

  // --- Navigable surfaces (calculators / guides / pages) ---
  const surfaces = searchSurfaces(trimmed);
  const calculators: UnifiedSearchResult[] = [];
  const guides: UnifiedSearchResult[] = [];
  const pages: UnifiedSearchResult[] = [];

  for (const s of surfaces) {
    const result: UnifiedSearchResult = {
      type: SURFACE_SECTION_TYPE[s.section],
      id: s.id,
      ...resultText(s, "title", "subtitle", lang),
      url: s.url,
    };
    const bucket =
      s.section === "calculator" ? calculators : s.section === "guide" ? guides : pages;
    if (bucket.length < maxPerType) bucket.push(result);
  }

  return {
    workouts,
    collections,
    calculators,
    guides,
    articles,
    glossary,
    pages,
    total:
      workouts.length +
      collections.length +
      calculators.length +
      guides.length +
      articles.length +
      glossary.length +
      pages.length,
  };
}
