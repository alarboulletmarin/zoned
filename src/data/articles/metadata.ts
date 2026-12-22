import { registerCollection } from "@/i18n/overlay";
// src/data/articles/metadata.ts
// Lightweight article metadata - NO content

import type { ArticleMeta, ArticleCategory } from "./types";

/**
 * Article metadata array - used for listing and navigation
 * Content is loaded separately via dynamic imports
 */
export const articleMetadata: ArticleMeta[] = [
  {
    id: "zones",
    slug: "zones",
    title: "Comprendre les 6 zones d'entraînement",
    titleEn: "The 6 Training Zones in Running: What Is Zone 6?",
    description:
      "La science derrière l'entraînement par zones et comment l'appliquer à ta pratique",
    descriptionEn:
      "The 6 running training zones explained: what Zone 6 is (all-out sprint, 95-100% HRmax) and how to use each one",
    category: "fundamentals",
    readTime: 10,
    publishedAt: "2025-09-12",
    updatedAt: "2026-12-04",
  },
  {
    id: "testing-vma",
    slug: "testing-vma",
    title: "Mesurer sa VMA et sa FCmax",
    titleEn: "Measuring Your VO2max Speed and HRmax",
    description:
      "Protocoles de tests et méthodes pour établir tes références d'entraînement",
    descriptionEn:
      "Test protocols and methods to establish your training benchmarks",
    category: "fundamentals",
    readTime: 12,
    publishedAt: "2025-09-24",
    updatedAt: "2026-03-08",
  },
  {
    id: "warmup",
    slug: "warmup",
    title: "L'échauffement du coureur",
    titleEn: "The Runner's Warm-up",
    description:
      "Préparer son corps à l'effort : physiologie, protocoles et erreurs courantes",
    descriptionEn:
      "Preparing your body for effort: physiology, protocols and common mistakes",
    category: "training",
    readTime: 8,
    publishedAt: "2025-10-07",
    updatedAt: "2026-02-14",
  },
  {
    id: "recovery",
    slug: "recovery",
    title: "La récupération : là où tout se joue",
    titleEn: "Recovery: Where It All Comes Together",
    description:
      "Comprendre pourquoi la progression se fait au repos et comment optimiser ta récupération",
    descriptionEn:
      "Understanding why progression happens at rest and how to optimize your recovery",
    category: "lifestyle",
    readTime: 10,
    publishedAt: "2025-10-29",
    updatedAt: "2026-04-02",
  },
  {
    id: "nutrition",
    slug: "nutrition",
    title: "Nutrition du coureur",
    titleEn: "The Runner's Nutrition",
    description:
      "Alimenter la performance : avant, pendant et après l'effort",
    descriptionEn: "Fueling performance: before, during and after effort",
    category: "lifestyle",
    readTime: 12,
    publishedAt: "2025-11-15",
    updatedAt: "2026-05-09",
  },
  {
    id: "faq",
    slug: "faq",
    title: "Questions fréquentes",
    titleEn: "Frequently Asked Questions",
    description: "Réponses aux interrogations courantes des coureurs",
    descriptionEn: "Answers to common runner questions",
    category: "fundamentals",
    readTime: 8,
    publishedAt: "2025-12-03",
    updatedAt: "2026-05-21",
  },
  {
    id: "periodization",
    slug: "periodization",
    title: "La périodisation en course à pied",
    titleEn: "Periodization in Running",
    description:
      "Organiser son entraînement en cycles pour progresser efficacement et atteindre ses objectifs",
    descriptionEn:
      "Organizing training in cycles to progress efficiently and reach your goals",
    category: "training",
    readTime: 8,
    publishedAt: "2025-12-18",
    updatedAt: "2026-04-12",
  },
  {
    id: "supercompensation",
    slug: "supercompensation",
    title: "Comprendre la surcompensation",
    titleEn: "Understanding Supercompensation",
    description:
      "Le mécanisme clé de la progression : pourquoi on progresse au repos et comment en tirer parti",
    descriptionEn:
      "The key mechanism of progression: why we improve at rest and how to leverage it",
    category: "training",
    readTime: 6,
    publishedAt: "2026-01-09",
    updatedAt: "2026-04-30",
  },
  {
    id: "tapering",
    slug: "tapering",
    title: "L'art du taper",
    titleEn: "The Art of Tapering",
    description:
      "Réduire l'entraînement avant une course pour arriver au sommet de sa forme",
    descriptionEn:
      "Reducing training before a race to arrive at peak form",
    category: "training",
    readTime: 7,
    publishedAt: "2026-01-28",
    updatedAt: "2026-04-18",
  },
  {
    id: "polarized-training",
    slug: "polarized-training",
    title: "L'entraînement polarisé 80/20",
    titleEn: "Polarized Training 80/20",
    description:
      "Cours doucement quatre fois sur cinq. La cinquième, force vraiment.",
    descriptionEn:
      "Run easy four times out of five. The fifth time, really push.",
    category: "training",
    readTime: 1,
    publishedAt: "2026-02-15",
    updatedAt: "2026-12-22",
  },
  {
    id: "progressive-overload",
    slug: "progressive-overload",
    title: "La surcharge progressive",
    titleEn: "Progressive Overload",
    description:
      "Le principe fondamental pour progresser sans se blesser : augmenter graduellement la charge",
    descriptionEn:
      "The fundamental principle for progress without injury: gradually increasing the load",
    category: "training",
    readTime: 6,
    publishedAt: "2026-03-04",
    updatedAt: "2026-05-12",
  },
  {
    id: "consistency",
    slug: "consistency",
    title: "La régularité : clé de la progression",
    titleEn: "Consistency: The Key to Progress",
    description:
      "Pourquoi la régularité compte plus que l'intensité et comment bâtir des habitudes durables",
    descriptionEn:
      "Why consistency matters more than intensity and how to build sustainable habits",
    category: "fundamentals",
    readTime: 5,
    publishedAt: "2026-03-22",
    updatedAt: "2026-05-25",
  },
];

/**
 * Available article categories
 */
export const articleCategories: ArticleCategory[] = [
  "fundamentals",
  "training",
  "lifestyle",
];

/**
 * Index by slug for O(1) lookup
 */
const metadataBySlug = new Map<string, ArticleMeta>(
  articleMetadata.map((a) => [a.slug, a])
);

/**
 * Get article metadata by slug
 */
export function getArticleMetaBySlug(slug: string): ArticleMeta | undefined {
  return metadataBySlug.get(slug);
}

/**
 * Get all article metadata
 */
export function getAllArticleMeta(): ArticleMeta[] {
  return articleMetadata;
}

/**
 * Get article metadata by category
 */
export function getArticleMetaByCategory(category: ArticleCategory): ArticleMeta[] {
  return articleMetadata.filter((a) => a.category === category);
}

/**
 * Get adjacent articles for navigation
 */
export function getAdjacentArticleMeta(
  slug: string
): { prev: ArticleMeta | null; next: ArticleMeta | null } {
  const index = articleMetadata.findIndex((a) => a.slug === slug);
  if (index === -1) return { prev: null, next: null };

  return {
    prev: index > 0 ? articleMetadata[index - 1] : null,
    next: index < articleMetadata.length - 1 ? articleMetadata[index + 1] : null,
  };
}

registerCollection("articles", articleMetadata);
