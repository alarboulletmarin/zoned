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
      "Six niveaux d'effort, du plus tranquille au sprint. La zone 6, c'est le sprint.",
    descriptionEn:
      "Six effort levels, from very easy to all-out sprint. Zone 6 is the sprint.",
    category: "fundamentals",
    readTime: 1,
    publishedAt: "2025-09-12",
    updatedAt: "2026-12-22",
  },
  {
    id: "testing-vma",
    slug: "testing-vma",
    title: "Mesurer sa VMA et sa FCmax",
    titleEn: "Measuring Your VO2max Speed and HRmax",
    description:
      "Cours 6 minutes le plus vite possible. La distance te donne ta VMA, la fin de course ton cœur au maximum.",
    descriptionEn:
      "Run as far as you can in 6 minutes. The distance gives your VO2max speed, the finish your maximum heart rate.",
    category: "fundamentals",
    readTime: 1,
    publishedAt: "2025-09-24",
    updatedAt: "2026-12-22",
  },
  {
    id: "warmup",
    slug: "warmup",
    title: "L'échauffement du coureur",
    titleEn: "The Runner's Warm-up",
    description:
      "Dix minutes faciles, quelques exercices, trois accélérations. Plus la séance est rapide, plus ça compte.",
    descriptionEn:
      "Ten easy minutes, a few drills, three strides. The faster the session, the more it matters.",
    category: "training",
    readTime: 1,
    publishedAt: "2025-10-07",
    updatedAt: "2026-12-22",
  },
  {
    id: "recovery",
    slug: "recovery",
    title: "La récupération : là où tout se joue",
    titleEn: "Recovery: Where It All Comes Together",
    description:
      "Dors assez, mange, et laisse deux jours entre deux séances dures.",
    descriptionEn:
      "Sleep enough, eat, and leave two days between hard sessions.",
    category: "lifestyle",
    readTime: 1,
    publishedAt: "2025-10-29",
    updatedAt: "2026-12-22",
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
    description:
      "Neuf questions de coureurs, neuf réponses courtes.",
    descriptionEn:
      "Nine questions from runners, nine short answers.",
    category: "fundamentals",
    readTime: 2,
    publishedAt: "2025-12-03",
    updatedAt: "2026-12-22",
  },
  {
    id: "periodization",
    slug: "periodization",
    title: "La périodisation en course à pied",
    titleEn: "Periodization in Running",
    description:
      "Commence par du facile, ajoute du rapide, allège avant la course.",
    descriptionEn:
      "Start with easy running, add speed, ease off before the race.",
    category: "training",
    readTime: 1,
    publishedAt: "2025-12-18",
    updatedAt: "2026-12-22",
  },
  {
    id: "supercompensation",
    slug: "supercompensation",
    title: "Comprendre la surcompensation",
    titleEn: "Understanding Supercompensation",
    description:
      "La séance te fatigue. Le repos te ramène, un peu plus en forme qu'avant.",
    descriptionEn:
      "The session tires you. Rest brings you back, a little fitter than before.",
    category: "training",
    readTime: 1,
    publishedAt: "2026-01-09",
    updatedAt: "2026-12-22",
  },
  {
    id: "tapering",
    slug: "tapering",
    title: "L'art du taper",
    titleEn: "The Art of Tapering",
    description:
      "Les deux semaines avant la course, cours de moins en moins, mais garde ta vitesse.",
    descriptionEn:
      "In the two weeks before the race, run less and less, but keep your speed.",
    category: "training",
    readTime: 1,
    publishedAt: "2026-01-28",
    updatedAt: "2026-12-22",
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
      "Augmente petit à petit, surtout ta sortie la plus longue.",
    descriptionEn:
      "Increase bit by bit, above all your longest run.",
    category: "training",
    readTime: 1,
    publishedAt: "2026-03-04",
    updatedAt: "2026-12-22",
  },
  {
    id: "consistency",
    slug: "consistency",
    title: "La régularité : clé de la progression",
    titleEn: "Consistency: The Key to Progress",
    description:
      "Un peu chaque semaine vaut mieux que beaucoup, puis plus rien.",
    descriptionEn:
      "A little every week beats a lot, then nothing.",
    category: "fundamentals",
    readTime: 1,
    publishedAt: "2026-03-22",
    updatedAt: "2026-12-22",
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
