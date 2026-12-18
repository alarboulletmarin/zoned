import { useSyncExternalStore } from "react";
import type { ChangeType, ChangelogItem, ChangelogVersion } from "@/data/changelog/types";

/**
 * A version waiting in the service worker, as every screen sees it: the update
 * banner, Settings and What's new. <UpdatePrompt> owns the registration and
 * writes here; the others only read.
 *
 * The running bundle cannot know what the waiting one contains: its changelog
 * is the one it was built with. `release.json`, written next to the build by
 * `scripts/generate-release-json.ts`, is left out of the precache, so fetching
 * it reaches the network and answers with the deployed version.
 */
export const RELEASE_URL = "/release.json";

export interface PendingUpdate {
  /** A new worker was found: it is downloading or waiting. */
  ready: boolean;
  /** The banner was closed with Later; it stays closed for this session. */
  dismissed: boolean;
  /** Releases newer than the running one, newest first. Empty until fetched, or offline. */
  releases: ChangelogVersion[];
  /** Reload was pressed: the new version is downloading or activating. */
  installing: boolean;
}

const initial: PendingUpdate = { ready: false, dismissed: false, releases: [], installing: false };
let state = initial;
let install: () => void = () => window.location.reload();
const listeners = new Set<() => void>();

function set(patch: Partial<PendingUpdate>): void {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePendingUpdate(): PendingUpdate {
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

/**
 * Called by <UpdatePrompt> as soon as a new worker is found, with the one way
 * to install it, and again once it waits.
 */
export function markUpdateReady(apply: () => void, current: string): void {
  install = apply;
  if (state.ready) return;
  set({ ready: true });
  fetch(RELEASE_URL, { cache: "no-store" })
    .then((response) => (response.ok ? response.json() : []))
    .then((releases: ChangelogVersion[]) => set({ releases: newerReleases(releases, current) }))
    .catch(() => {
      // Offline or not deployed yet: the banner still offers the update, without its number.
    });
}

/**
 * A tab no worker controls (the first visit, a hard reload) fetches its lazy
 * chunks from the network, and after a deploy the old hashes are gone: an
 * in-app link to What's new would land on a 404 chunk. A document navigation
 * is served by the active worker from its own precache, so links that open
 * What's new while an update waits take that path in such a tab.
 */
export function needsDocumentNavigation(): boolean {
  return typeof navigator !== "undefined" && "serviceWorker" in navigator && !navigator.serviceWorker.controller;
}

export function dismissUpdate(): void {
  set({ dismissed: true });
}

/** The new worker failed to install (the connection dropped mid-download): nothing to offer any more. */
export function retractUpdate(): void {
  if (!state.installing) set({ ready: false, releases: [] });
}

export function installUpdate(): void {
  set({ installing: true });
  install();
}

function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** The releases strictly newer than `current`, newest first; anything malformed is dropped. */
export function newerReleases(releases: unknown, current: string): ChangelogVersion[] {
  if (!Array.isArray(releases)) return [];
  return releases
    .filter((r): r is ChangelogVersion =>
      typeof r?.version === "string" && typeof r?.date === "string" && typeof r?.changes === "object" && r.changes !== null)
    .filter((r) => compareVersions(r.version, current) > 0)
    .sort((a, b) => compareVersions(b.version, a.version));
}

/** What's new shows three groups: performance work is an improvement to the reader. */
export type ChangeGroup = "added" | "changed" | "fixed";
const GROUP_OF: Record<ChangeType, ChangeGroup> = {
  added: "added",
  changed: "changed",
  performance: "changed",
  fixed: "fixed",
};

export function groupChanges(changes: ChangelogVersion["changes"]): [ChangeGroup, ChangelogItem[]][] {
  const groups: Record<ChangeGroup, ChangelogItem[]> = { added: [], changed: [], fixed: [] };
  for (const type of Object.keys(GROUP_OF) as ChangeType[]) {
    groups[GROUP_OF[type]].push(...(changes[type] ?? []));
  }
  return (Object.entries(groups) as [ChangeGroup, ChangelogItem[]][]).filter(([, items]) => items.length > 0);
}
