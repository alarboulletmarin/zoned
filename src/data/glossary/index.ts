// src/data/glossary/index.ts
// Lazy-loading API with code-splitting for glossary terms

export type {
  GlossaryTerm,
  GlossaryCategory,
  GlossaryCategoryInfo,
  ExternalLink,
} from "./types";

export { categories } from "./categories";

import type {
  GlossaryTerm,
  GlossaryCategory,
  GlossaryCategoryInfo,
} from "./types";
import { categories } from "./categories";

// ============================================================
// Lazy Loading API with Code-Splitting
// Each category is loaded as a separate chunk on demand
// ============================================================

// Cache for loaded terms
let allTermsCache: GlossaryTerm[] | null = null;
let termsByCategoryCache: Map<GlossaryCategory, GlossaryTerm[]> | null = null;

// Loading promise to prevent duplicate fetches
let loadingPromise: Promise<GlossaryTerm[]> | null = null;

// Dynamic import loaders for each term category (explicit for proper code-splitting)
const termLoaders: Record<GlossaryCategory, () => Promise<GlossaryTerm[]>> = {
  metrics: () => import("./terms/metrics").then((m) => m.metricsTerms),
  periodization: () => import("./terms/periodization").then((m) => m.periodizationTerms),
  sessions: () => import("./terms/sessions").then((m) => m.sessionsTerms),
  zones: () => import("./terms/zones").then((m) => m.zonesTerms),
  physiology: () => import("./terms/physiology").then((m) => m.physiologyTerms),
  recovery: () => import("./terms/recovery").then((m) => m.recoveryTerms),
  biomechanics: () => import("./terms/biomechanics").then((m) => m.biomechanicsTerms),
  injuries: () => import("./terms/injuries").then((m) => m.injuriesTerms),
  nutrition: () => import("./terms/nutrition").then((m) => m.nutritionTerms),
};

/**
 * Build lookup caches from loaded terms
 */
function buildCaches(terms: GlossaryTerm[]): void {
  termsByCategoryCache = new Map();
  for (const term of terms) {
    const existing = termsByCategoryCache.get(term.category) ?? [];
    existing.push(term);
    termsByCategoryCache.set(term.category, existing);
  }
}

/**
 * Load all glossary terms lazily (with dynamic imports for code-splitting)
 * Returns immediately from cache if available
 */
export async function loadAllTerms(): Promise<GlossaryTerm[]> {
  // Return from cache if available
  if (allTermsCache) {
    return allTermsCache;
  }

  // Return existing promise if already loading
  if (loadingPromise) {
    return loadingPromise;
  }

  // Create loading promise with dynamic imports
  loadingPromise = (async () => {
    const categoryKeys = Object.keys(termLoaders) as GlossaryCategory[];
    const results = await Promise.all(
      categoryKeys.map((cat) => termLoaders[cat]())
    );

    const allTerms = results.flat();
    allTermsCache = allTerms;
    buildCaches(allTerms);
    loadingPromise = null;
    return allTerms;
  })();

  return loadingPromise;
}

/**
 * Load terms for a specific category
 */
export async function loadTermsByCategory(
  category: GlossaryCategory
): Promise<GlossaryTerm[]> {
  // If all terms are cached, use the category cache
  if (termsByCategoryCache) {
    return termsByCategoryCache.get(category) ?? [];
  }

  // Otherwise load the specific category
  const loader = termLoaders[category];
  if (!loader) {
    return [];
  }

  return loader();
}

/**
 * Check if all terms are loaded in cache
 */
export function isAllTermsLoaded(): boolean {
  return allTermsCache !== null;
}

/**
 * Get all terms synchronously (returns empty array if not loaded)
 * Use loadAllTerms() for async loading with caching
 */
export function getAllTermsSync(): GlossaryTerm[] {
  return allTermsCache ?? [];
}

// ============================================================
// Category Functions (synchronous - categories are lightweight)
// ============================================================

/**
 * Get all category metadata
 */
export function getCategories(): GlossaryCategoryInfo[] {
  return categories;
}

/**
 * Get category metadata by ID
 */
export function getCategoryInfo(
  id: GlossaryCategory
): GlossaryCategoryInfo | undefined {
  return categories.find((c) => c.id === id);
}
