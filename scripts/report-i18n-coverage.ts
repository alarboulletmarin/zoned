import { existsSync } from "node:fs";
import { LANGUAGES } from "../src/i18n/languages";
import { getRegisteredCollections, type Overlay } from "../src/i18n/overlay";
import { collectionCoverage, collectionTemplate } from "../src/i18n/coverage";

// Only this offline report imports the entire catalogue; runtime registration stays local.
await Promise.all([
  import("../src/types/index"), import("../src/types/plan"), import("../src/types/activity"),
  import("../src/types/practice"), import("../src/lib/labels"),
  import("../src/data/collections/data"), import("../src/data/tips/data"),
  import("../src/data/science/data"), import("../src/data/command-surfaces"),
  import("../src/data/seo/link-targets"), import("../src/data/plan-methodology"),
  import("../src/data/quotes"), import("../src/data/changelog/data"),
  import("../src/data/prebuilt-plans"), import("../src/data/prebuilt-weeks"),
  import("../src/data/recommendations/engine"),
  import("../src/data/guides/warmup/data"), import("../src/data/guides/race-prep/data"),
  import("../src/data/guides/nutrition/data"),
]);
const workouts = await import("../src/data/workouts");
const strength = await import("../src/data/strength");
const glossary = await import("../src/data/glossary");
const articles = await import("../src/data/articles");
await Promise.all([
  workouts.loadAllWorkouts(), workouts.loadDisciplineWorkouts("cycling"), workouts.loadDisciplineWorkouts("swimming"),
  strength.loadAllExercises(), strength.loadAllStrengthSessions(), glossary.loadAllTerms(),
  ...articles.articleMetadata.map(({ slug }) => articles.loadArticleContent(slug)),
]);

const collections = getRegisteredCollections();
const [code, collection] = process.argv.slice(2).filter((arg) => arg !== "--template");
if (process.argv.includes("--template")) {
  if (!code || !collection || !collections.has(collection)) {
    console.error("Usage: bun run report:i18n --template <code> <collection>");
    process.exit(1);
  }
  console.log(JSON.stringify(collectionTemplate(collections.get(collection)!), null, 2));
} else {
  const languages = Object.keys(LANGUAGES).filter((lang) => lang !== "fr" && lang !== "en" && (!code || code === lang));
  if (!languages.length) console.log("No optional language registered; catalogue overlays fall back to English.");
  let invalid = false;
  for (const lang of languages) {
    const overlays = new Map<string, Overlay>();
    const directory = new URL(`../src/data/i18n/${lang}/`, import.meta.url).pathname;
    for (const file of existsSync(directory) ? new Bun.Glob("*.json").scanSync({ cwd: directory, onlyFiles: true }) : []) {
      overlays.set(file.slice(0, -5), await Bun.file(`${directory}/${file}`).json());
    }
    for (const name of new Set([...collections.keys(), ...overlays.keys()])) {
      const entries = collections.get(name) ?? [];
      const result = collectionCoverage(entries, overlays.get(name));
      // An unknown collection with an empty overlay still names an unknown catalogue.
      if (!collections.has(name)) result.unknown.unshift(`collection:${name}`);
      console.log(`${lang} ${name}: fields=${result.total} translated=${result.translated} missing=${result.missing} stale=${result.stale.length} unknown=${result.unknown.length}`);
      if (result.unknown.length) console.log(`  unknown: ${result.unknown.slice(0, 20).join(", ")}`);
      if (result.stale.length) console.log(`  stale: ${result.stale.slice(0, 20).join(", ")}`);
      invalid ||= result.unknown.length > 0;
    }
  }
  process.exitCode = invalid ? 1 : 0;
}
