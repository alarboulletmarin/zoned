// src/data/collections/index.ts
// Public API for collections data

import type { Collection } from "./types";
import { collections } from "./data";

export type { Collection } from "./types";
export { collections } from "./data";

/**
 * Index by slug for O(1) lookup
 */
const collectionsBySlug = new Map<string, Collection>(
  collections.map((c) => [c.slug, c])
);

/**
 * Get all collections
 */
export function getAllCollections(): Collection[] {
  return collections;
}

/**
 * Get a collection by slug
 */
export function getCollectionBySlug(slug: string): Collection | undefined {
  return collectionsBySlug.get(slug);
}
