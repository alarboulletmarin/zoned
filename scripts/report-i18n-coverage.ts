import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { COVERAGE_AREAS, LANGUAGES, type Coverage, type CoverageArea } from "../src/i18n/languages";
import { getRegisteredCollections, type Overlay } from "../src/i18n/overlay";
import { collectionCoverage, collectionTemplate, collectionWords, interfaceWords, missingFields, missingInterface, percent } from "../src/i18n/coverage";

/** The area a catalogue collection counts in; the others (labels, guides, tips...) only count overall. */
function areaOf(collection: string): CoverageArea | undefined {
  if (/^(workouts|strength-sessions|strength-exercises)-/.test(collection)) return "sessions";
  if (/^(prebuilt-plans|prebuilt-weeks|plan-methodology)$/.test(collection)) return "plans";
  if (/^glossary/.test(collection)) return "glossary";
  if (collection === "articles") return "articles";
  return undefined;
}

async function readLocale(lang: string) {
  const directory = new URL(`../src/i18n/locales/${lang}/`, import.meta.url).pathname;
  const files = existsSync(directory) ? readdirSync(directory).filter((file) => file.endsWith(".json")) : [];
  return Object.fromEntries(await Promise.all(files.map(async (file) => [file.slice(0, -5), await Bun.file(directory + file).json()])));
}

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
const [code, collection] = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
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
  // --complete (`check:translations`, in `bun run check` and CI): every
  // optional language ships whole, see "Translations, on every change" in
  // CLAUDE.md. Italian sat at 99% for five releases with nothing failing.
  const complete = process.argv.includes("--complete");
  const gaps: string[] = [];
  const measured: Record<string, Coverage> = {};
  const frenchInterface = await readLocale("fr");
  const englishInterface = await readLocale("en");
  // What each language still lacks, one file per area, linked from /contribute.
  // Written into public/ so Vite copies it; not precached (no .json in globPatterns).
  const missingRoot = new URL("../public/i18n/missing/", import.meta.url).pathname;
  const missing: Record<string, Record<string, Record<string, unknown>>> = {};
  for (const lang of languages) {
    const lacks = (missing[lang] = {} as Record<string, Record<string, unknown>>);
    const sums = Object.fromEntries(COVERAGE_AREAS.map((area) => [area, { total: 0, translated: 0 }])) as Record<CoverageArea, { total: number; translated: number }>;
    const overall = { total: 0, translated: 0 };
    const add = (area: CoverageArea | undefined, part: { total: number; translated: number }) => {
      overall.total += part.total;
      overall.translated += part.translated;
      if (area) { sums[area].total += part.total; sums[area].translated += part.translated; }
    };
    const localeStrings = await readLocale(lang);
    add("interface", interfaceWords(frenchInterface, localeStrings));
    lacks.interface = Object.fromEntries(Object.keys(frenchInterface).flatMap((namespace) => {
      const keys = missingInterface(frenchInterface[namespace], englishInterface[namespace], localeStrings[namespace]);
      // A key left empty in French has nothing to translate.
      for (const [key, { fr }] of Object.entries(keys)) {
        if (fr.trim()) gaps.push(`${lang} interface ${namespace}:${key} missing`);
      }
      return Object.keys(keys).length ? [[namespace, keys]] : [];
    }));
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
      if (result.missing) gaps.push(`${lang} ${name}: ${result.missing} missing`);
      if (result.stale.length) gaps.push(`${lang} ${name}: stale ${result.stale.join(", ")}`);
      if (result.unknown.length) gaps.push(`${lang} ${name}: unknown ${result.unknown.join(", ")}`);
      if (collections.has(name)) {
        add(areaOf(name), collectionWords(entries, overlays.get(name)));
        const fields = missingFields(entries, overlays.get(name));
        if (Object.keys(fields).length) (lacks[areaOf(name) ?? "other"] ??= {})[name] = fields;
      }
    }
    measured[lang] = { overall: percent(overall), ...Object.fromEntries(COVERAGE_AREAS.map((area) => [area, percent(sums[area])])) } as Coverage;
    console.log(`${lang} words: ${overall.translated}/${overall.total}, ${JSON.stringify(measured[lang])}`);
  }
  if (process.argv.includes("--write")) {
    writeFileSync(new URL("../src/i18n/coverage.json", import.meta.url), `${JSON.stringify(measured, null, 2)}\n`);
    rmSync(missingRoot, { recursive: true, force: true });
    for (const [lang, areas] of Object.entries(missing)) {
      mkdirSync(`${missingRoot}${lang}`, { recursive: true });
      for (const area of [...COVERAGE_AREAS, "other"]) {
        writeFileSync(`${missingRoot}${lang}/${area}.json`, `${JSON.stringify(areas[area] ?? {}, null, 2)}\n`);
      }
    }
  }
  if (complete) {
    // The figures the language menu shows must be the measured ones.
    const recorded = await Bun.file(new URL("../src/i18n/coverage.json", import.meta.url)).json();
    if (JSON.stringify(recorded) !== JSON.stringify(measured)) {
      gaps.push("src/i18n/coverage.json is out of date: run bun run report:i18n --write");
    }
    if (gaps.length) {
      console.error(`\nTranslations incomplete (${gaps.length}):\n${gaps.map((gap) => `  ${gap}`).join("\n")}`);
      console.error("Translate every language in the same change, see CLAUDE.md.");
    } else {
      console.log(`\nOK, ${languages.join(", ")} complete.`);
    }
  }
  // A French field renamed under a translation must not block a deploy: the
  // build writes the figures and prints the drift, a plain run fails on it.
  process.exitCode = (invalid && !process.argv.includes("--write")) || (complete && gaps.length > 0) ? 1 : 0;
}
