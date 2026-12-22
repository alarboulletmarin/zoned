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
  {
    id: "everyday-eating",
    slug: "everyday-eating",
    title: "Manger au quotidien quand on court",
    titleEn: "Everyday Eating for Runners",
    description:
      "Des féculents, des protéines à chaque repas, et surtout manger assez.",
    descriptionEn:
      "Starchy food, protein at every meal and, above all, enough food.",
    category: "nutrition",
    readTime: 1,
    publishedAt: "2026-12-22",
    updatedAt: "2026-12-22",
  },
  {
    id: "carb-loading",
    slug: "carb-loading",
    title: "Faire le plein avant la course",
    titleEn: "Carb Loading Before a Race",
    description:
      "La veille, repose-toi et mange beaucoup de pâtes, de riz ou de pain. Un jour suffit.",
    descriptionEn:
      "The day before, rest and eat plenty of pasta, rice or bread. One day is enough.",
    category: "nutrition",
    readTime: 1,
    publishedAt: "2026-12-22",
    updatedAt: "2026-12-22",
  },
  {
    id: "race-fueling",
    slug: "race-fueling",
    title: "Manger pendant la course",
    titleEn: "Eating During a Race",
    description:
      "Moins d'une heure, rien n'est obligatoire. Plus long, prends du sucre régulièrement.",
    descriptionEn:
      "Under an hour, nothing is compulsory. For longer, take sugar regularly.",
    category: "nutrition",
    readTime: 1,
    publishedAt: "2026-12-22",
    updatedAt: "2026-12-22",
  },
  {
    id: "hydration",
    slug: "hydration",
    title: "Boire quand on court",
    titleEn: "Drinking When You Run",
    description:
      "Bois quand tu as soif. Pas avant, pas beaucoup plus.",
    descriptionEn:
      "Drink when you are thirsty. Not before, not much more.",
    category: "nutrition",
    readTime: 1,
    publishedAt: "2026-12-22",
    updatedAt: "2026-12-22",
  },
  {
    id: "cramps",
    slug: "cramps",
    title: "Les crampes du coureur",
    titleEn: "Muscle Cramps in Runners",
    description:
      "Elles viennent surtout d'un effort trop rapide pour toi, pas d'un manque d'eau.",
    descriptionEn:
      "They mostly come from running too fast for you, not from a lack of water.",
    category: "nutrition",
    readTime: 1,
    publishedAt: "2026-12-22",
    updatedAt: "2026-12-22",
  },
  {
    id: "heat",
    slug: "heat",
    title: "Courir quand il fait chaud",
    titleEn: "Running in the Heat",
    description:
      "Ralentis, et laisse à ton corps une semaine pour s'habituer.",
    descriptionEn:
      "Slow down, and give your body a week to get used to it.",
    category: "nutrition",
    readTime: 1,
    publishedAt: "2026-12-22",
    updatedAt: "2026-12-22",
  },
  {
    id: "supplements",
    slug: "supplements",
    title: "Café et compléments : ce qui marche",
    titleEn: "Coffee and Supplements: What Works",
    description:
      "La caféine aide un peu. La plupart des autres produits, non.",
    descriptionEn:
      "Caffeine helps a little. Most other products do not.",
    category: "nutrition",
    readTime: 1,
    publishedAt: "2026-12-22",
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
  "nutrition",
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
