/**
 * Writes dist/release.json: the latest releases of the changelog, with every
 * registered language's translation applied (`textIt`, `categoryDe`...).
 *
 * The running app reads it when a new service worker is waiting, to name the
 * version and list its changes: its own changelog is the one it was built with
 * and knows nothing of the next. The file is not precached (workbox
 * `globPatterns` takes no .json), so that read reaches the deployment.
 */
import { readFileSync, writeFileSync } from "fs";
import { join, resolve } from "path";
import { changelogVersions } from "@/data/changelog/data";
import { LANGUAGE_CODES } from "@/i18n/languages";
import { createOverlayStore, type Overlay } from "@/i18n/overlay";

/** A user rarely skips more than a few releases; older ones are on the page of the new version. */
const RELEASES = 5;

const root = resolve(import.meta.dir, "..");
const releases = structuredClone(changelogVersions.slice(0, RELEASES));

const optional = LANGUAGE_CODES.filter((code) => code !== "fr" && code !== "en");
const loaders = Object.fromEntries(
  optional.map((code) => {
    const path = `../data/i18n/${code}/changelog.json`;
    const file = join(root, "src/data/i18n", code, "changelog.json");
    return [path, async () => ({ default: JSON.parse(readFileSync(file, "utf8")) as Overlay })];
  }),
);
const store = createOverlayStore(loaders);
store.registerCollection("changelog", releases, "version");
for (const code of optional) await store.loadOverlays(code);

const out = join(root, "dist/release.json");
writeFileSync(out, JSON.stringify(releases));
console.log(`release.json: ${releases.map((r) => r.version).join(", ")} (${optional.join(", ")})`);
