import { extraLanguages, pickField } from "@/lib/i18n-utils";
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

  // Run all searches in parallel
  const [workoutResults, strengthResults, glossaryTerms] = await Promise.all([
    searchWorkouts(trimmed),
    searchStrengthSessions(trimmed),
    loadAllTerms(),
  ]);

  // --- Workouts (running + strength merged) ---
  const allWorkoutResults = [...workoutResults, ...strengthResults];

  const workouts: UnifiedSearchResult[] = allWorkoutResults
    .slice(0, maxPerType)
    .map((w) => ({
      type: "workout" as const,
      id: w.id,
      title: pickField(w, "name", lang) as string,
      subtitle: pickField(w, "description", lang) as string,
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
      title: pickField(a, "title", lang) as string,
      subtitle: pickField(a, "description", lang) as string,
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
      title: pickField(t, "term", lang) as string,
      subtitle: pickField(t, "shortDefinition", lang) as string,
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
      title: pickField(c, "name", lang) as string,
      subtitle: pickField(c, "description", lang) as string,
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
      title: pickField(s, "title", lang) as string,
      subtitle: pickField(s, "subtitle", lang) as string,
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
