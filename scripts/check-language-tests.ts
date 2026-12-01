/** Keep language selection in the registry and shared pickers. */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const PATTERNS = [
  /\buseIsEnglish\b/, /\bisEnglish\b/, /\bisEn\b/, /\benglish\b/,
  /["'](?:en-GB|fr-FR|en-US)["']/,
  /\bstartsWith\(\s*["'](?:en|fr)["']\s*\)/,
  /[!=]==?\s*["'](?:en|fr)["']/,
  /["'](?:en|fr)["']\s*[!=]==?/,
  /\{\s*fr\b.*\ben\b.*\}.*\[lang(?:uage)?\]/,
];

// Contractual bilingual examples and historical release prose are not UI selectors.
const ALLOWLIST = new Set(["src/lib/agentApi/llms.ts", "src/data/changelog/data.ts"]);

export function languageTestLines(source: string): number[] {
  return source.split("\n").flatMap((line, index) =>
    PATTERNS.some((pattern) => pattern.test(line)) ? [index + 1] : [],
  );
}

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path);
    return /\.[jt]sx?$/.test(entry.name) && !/\.test\.[jt]sx?$/.test(entry.name) ? [path] : [];
  });
}

if (import.meta.main) {
  const root = join(import.meta.dirname, "..");
  const findings = files(join(root, "src")).flatMap((file) => {
    const path = relative(root, file);
    if (path.startsWith("src/i18n/") || path === "src/lib/i18n-utils.ts" || ALLOWLIST.has(path)) return [];
    return languageTestLines(readFileSync(file, "utf8")).map((line) => `${path}:${line}`);
  });
  if (findings.length) {
    console.error(findings.join("\n"));
    process.exitCode = 1;
  } else console.log("Language selection: no binary language tests.");
}
