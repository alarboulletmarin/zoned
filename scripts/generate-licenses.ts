/**
 * USAGE: bun run scripts/generate-licenses.ts
 *
 * Generates public/licenses.txt, the third-party notices for everything the
 * production bundle redistributes.
 *
 * Why this file has to exist: almost every licence in the dependency tree (MIT,
 * BSD, ISC, Apache-2.0) grants the right to redistribute *on condition* that the
 * copyright notice travels with the copy. Minification strips those comments, so
 * without this file `dist/assets/*.js` ships the code and drops the notice. The
 * repository already documents the material vendored into git (THIRD-PARTY.md);
 * this covers the material that only appears once the site is built.
 *
 * Scope: `dependencies` from package.json plus their transitive `dependencies`,
 * the Workbox runtime the service worker ships, what pdfmake inlines into its
 * prebuilt bundle, Zoned's own licence and the material committed into the
 * repository (fonts, icons). The walk reads each package's own declared deps
 * rather than listing node_modules, which would otherwise sweep in the whole dev
 * toolchain.
 *
 * Licence texts are reproduced in full, verbatim. Summarising or omitting a
 * notice is the exact failure this file exists to prevent. Texts a package does
 * not ship are vendored in licenses/packages/, see its README for provenance.
 *
 * Output is sorted by package name so the file is deterministic: rebuilding
 * without a dependency change produces a byte-identical result.
 */

import { readFileSync, writeFileSync, existsSync, readdirSync, realpathSync } from "fs";
import { dirname, join } from "path";

const ROOT = join(import.meta.dirname, "..");
const LICENSES_DIR = join(ROOT, "licenses");
const VENDORED_DIR = join(LICENSES_DIR, "packages");
const OUTPUT_PATH = join(ROOT, "public/licenses.txt");

/** Filenames that hold a licence text: LICENSE, LICENSE.md, LICENSE-MIT.txt... */
const LICENSE_FILE_PATTERN = /^(LICENSE|LICENCE|COPYING|NOTICE)(-\w+)?(\.(md|txt|markdown|mit))?$/i;

/** Declared in `dependencies` but only used by scripts/, never by the browser. */
const NOT_SHIPPED = new Set(["@sparticuz/chromium", "puppeteer-core", "@types/qrcode"]);

/** devDependencies of Zoned that vite-plugin-pwa ships in sw.js and the client. */
const SERVICE_WORKER_ROOTS = [
  "workbox-core",
  "workbox-expiration",
  "workbox-precaching",
  "workbox-routing",
  "workbox-strategies",
  "workbox-window",
];

/** The pdfmake release the vendored notices of its inlined packages match. */
const PDFMAKE_VERSION = "0.3.3";

/** Said in licenses.txt where a vendored notice is not the installed version's. */
const LATER_NOTICE =
  "this version ships no licence file; text added to its repository later";
const NOTICE_REMARKS: Record<string, string> = {
  "fontkit@2.0.4": LATER_NOTICE,
  "html-parse-stringify@3.0.1": LATER_NOTICE,
  "react-remove-scroll-bar@2.3.8": LATER_NOTICE,
};

/** Committed material, reproduced from licenses/ after the packages. */
const COMMITTED_NOTICES: Array<[title: string, file: string, credit?: string]> = [
  ["Bricolage Grotesque (web and PDF fonts)", "bricolage-grotesque-OFL.txt"],
  ["JetBrains Mono (web and PDF fonts)", "jetbrains-mono-OFL.txt"],
  ["Space Grotesk (web font)", "space-grotesk-OFL.txt"],
  ["Roboto (PDF fallback font, shipped by pdfmake)", "roboto-OFL.txt"],
  [
    "Material Symbols (icons, modified)",
    "APACHE-2.0.txt",
    "Material Symbols © Google, https://github.com/google/material-design-icons\n" +
      "Modified by Zoned: each glyph is wrapped in a React component, the <svg>\n" +
      "attributes are rewritten (size, currentColor, accessibility) and the outline\n" +
      "and filled variants are merged. The path data is not altered.",
  ],
  ["Lucide (icons)", "lucide-ISC.txt"],
  ["Feather (icons Lucide derives from)", "feather-MIT.txt"],
];

interface PackageManifest {
  name?: string;
  version?: string;
  license?: string | { type?: string };
  licenses?: Array<{ type?: string }>;
  author?: string | { name?: string };
  homepage?: string;
  repository?: string | { url?: string };
  dependencies?: Record<string, string>;
}

interface Notice {
  name: string;
  version: string;
  license: string;
  publisher: string;
  url: string;
  text: string;
  /** Where the text or the version comes from, when that needs saying. */
  remark?: string;
}

function readManifest(dir: string): PackageManifest | null {
  const path = join(dir, "package.json");
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as PackageManifest;
  } catch {
    return null;
  }
}

/** Normalises the several shapes npm has allowed for `license` over the years. */
function licenseOf(manifest: PackageManifest): string {
  if (typeof manifest.license === "string") return manifest.license;
  if (manifest.license?.type) return manifest.license.type;
  const legacy = manifest.licenses?.map((l) => l.type).filter(Boolean);
  if (legacy?.length) return legacy.join(" OR ");
  return "UNKNOWN";
}

function publisherOf(manifest: PackageManifest): string {
  if (typeof manifest.author === "string") return manifest.author;
  return manifest.author?.name ?? "";
}

function urlOf(manifest: PackageManifest): string {
  if (manifest.homepage) return manifest.homepage;
  const repo =
    typeof manifest.repository === "string"
      ? manifest.repository
      : (manifest.repository?.url ?? "");
  return repo.replace(/^git\+/, "").replace(/\.git$/, "");
}

/**
 * Reads every licence-bearing file in the package. Apache-2.0 packages ship a
 * separate NOTICE whose contents section 4(d) requires us to propagate, so we
 * concatenate rather than take the first match.
 */
function licenseTextOf(dir: string): string {
  const files = readdirSync(dir)
    .filter((f) => LICENSE_FILE_PATTERN.test(f))
    .sort();
  const parts: string[] = [];
  for (const file of files) {
    try {
      const body = readFileSync(join(dir, file), "utf8").trim();
      if (body) parts.push(files.length > 1 ? `--- ${file} ---\n${body}` : body);
    } catch {
      // Unreadable file (a directory named LICENSE, a broken symlink): skip it
      // rather than fail the build, and let the missing-text report flag it.
    }
  }
  return parts.join("\n\n");
}

/** Node's lookup: the nearest node_modules/<name> above `from`. */
function resolvePackage(name: string, from: string): string | null {
  for (let dir = realpathSync(from); ; dir = dirname(dir)) {
    const candidate = join(dir, "node_modules", name);
    if (existsSync(join(candidate, "package.json"))) return candidate;
    if (dir === dirname(dir)) return null;
  }
}

/** Notice kept in licenses/packages/ for a package that provides none. */
function vendoredTextOf(name: string, version: string): string {
  const file = name.startsWith("@radix-ui/")
    ? "radix-ui-primitives.txt"
    : `${name.replace("/", "__")}@${version}.txt`;
  const path = join(VENDORED_DIR, file);
  return existsSync(path) ? readFileSync(path, "utf8").trim() : "";
}

/** Names of the packages pdfmake's prebuilt browser bundle contains. */
function inlinedByPdfmake(dir: string): string[] {
  const map = JSON.parse(
    readFileSync(join(dir, "build/pdfmake.js.map"), "utf8"),
  ) as { sources: string[] };
  const names = map.sources
    // An empty stub left by linebreak's own build, no code of that package.
    .filter((s) => s.includes("node_modules/") && !s.endsWith("/_empty.js"))
    .map((s) => {
      const [first, second] = s.split("node_modules/").pop()!.split("/");
      return first.startsWith("@") ? `${first}/${second}` : first;
    });
  return [...new Set(names)];
}

/**
 * Walks the shipped dependency graph breadth-first from the direct
 * dependencies, resolving each package from its parent so that nested versions
 * get their own notice.
 */
function collectNotices(): { notices: Notice[]; missing: string[] } {
  const rootManifest = readManifest(ROOT);
  const queue: Array<[name: string, from: string]> = [
    ...Object.keys(rootManifest?.dependencies ?? {}).filter((n) => !NOT_SHIPPED.has(n)),
    ...SERVICE_WORKER_ROOTS,
  ].map((name) => [name, ROOT]);
  // These tools inject helpers in the client. Include their full notices
  // (Vite also includes its CommonJS helper licence), not their toolchains.
  const helpers = new Set(["vite", "rollup", "vite-plugin-pwa"]);
  for (const name of helpers) {
    const from = name === "rollup" ? resolvePackage("vite", ROOT) ?? ROOT : ROOT;
    queue.push([name, from]);
  }
  const notices = new Map<string, Notice>();
  const missing: string[] = [];

  const add = (notice: Notice) => {
    if (!notice.text) missing.push(`${notice.name}@${notice.version} (no licence text)`);
    notices.set(`${notice.name}@${notice.version}`, notice);
  };

  while (queue.length > 0) {
    const [name, from] = queue.shift()!;
    const dir = resolvePackage(name, from);
    const manifest = dir ? readManifest(dir) : null;
    if (!dir || !manifest) {
      missing.push(`${name} (not installed)`);
      continue;
    }

    const version = manifest.version ?? "";
    if (notices.has(`${name}@${version}`)) continue;

    add({
      name,
      version,
      license: licenseOf(manifest),
      publisher: publisherOf(manifest),
      url: urlOf(manifest),
      text: licenseTextOf(dir) || vendoredTextOf(name, version),
      remark: NOTICE_REMARKS[`${name}@${version}`],
    });

    if (helpers.has(name)) continue;
    for (const dep of Object.keys(manifest.dependencies ?? {})) {
      queue.push([dep, dir]);
    }

    if (name !== "pdfmake") continue;
    if (version !== PDFMAKE_VERSION) {
      missing.push(`pdfmake@${version} (inlined notices were checked for ${PDFMAKE_VERSION})`);
    }
    const vendored = readdirSync(VENDORED_DIR);
    for (const inner of inlinedByPdfmake(dir)) {
      if (resolvePackage(inner, dir)) {
        queue.push([inner, dir]);
        continue;
      }
      // Not installed: pdfmake's own devDependencies, known only by the notice.
      const file = vendored.find((f) => f.startsWith(`${inner}@`));
      const innerVersion = file?.slice(inner.length + 1, -".txt".length) ?? "";
      // core-js writes its version into the bundle, the others leave no trace.
      const confirmed = inner === "core-js";
      add({
        name: inner,
        version: confirmed ? innerVersion : "",
        license: "see text",
        publisher: "",
        url: `https://www.npmjs.com/package/${inner}`,
        text: vendoredTextOf(inner, innerVersion),
        remark: confirmed
          ? undefined
          : `version inlined by pdfmake unknown; notice taken from candidate version ${innerVersion}`,
      });
    }
    // Copied into pdfmake's own sources, so no node_modules path names it.
    add({
      name: "svg-to-pdfkit",
      version: "b091ebd",
      license: "MIT",
      publisher: "",
      url: "https://github.com/alafr/SVG-to-PDFKit",
      text: vendoredTextOf("svg-to-pdfkit", "b091ebd"),
    });
  }

  const sorted = [...notices.values()].sort(
    (a, b) => a.name.localeCompare(b.name, "en") || a.version.localeCompare(b.version, "en"),
  );
  missing.sort((a, b) => a.localeCompare(b, "en"));
  return { notices: sorted, missing };
}

function section(header: string, body: string): string {
  return `${"=".repeat(78)}\n${header}\n${"=".repeat(78)}\n\n${body}`;
}

function render(notices: Notice[]): string {
  const label = (n: Notice) => (n.version ? `${n.name}@${n.version}` : n.name);
  const summary = notices
    .map((n) => `  ${label(n)}, ${n.license}`)
    .join("\n");

  const bodies = notices.map((n) => {
    const header = [
      label(n),
      `Licence: ${n.license}`,
      n.publisher ? `Publisher: ${n.publisher}` : "",
      n.url ? `Source: ${n.url}` : "",
      n.remark ? `Note: ${n.remark}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    return section(header, n.text);
  });

  const own = section("Zoned", readFileSync(join(ROOT, "LICENSE"), "utf8").trim());
  const committed = COMMITTED_NOTICES.map(([title, file, credit]) => {
    const text = readFileSync(join(LICENSES_DIR, file), "utf8").trim();
    return section(title, credit ? `${credit}\n\n${text}` : text);
  });

  return `Third-party licences bundled into the Zoned web application
${"=".repeat(78)}

Zoned's own source code is MIT licensed, reproduced first below. Source:
https://github.com/alarboulletmarin/zoned.

Then come the fonts and icons committed into the repository or shipped to the
browser (described in THIRD-PARTY.md), and every third-party package the site
depends on at runtime, as their licences require. This file is generated by
scripts/generate-licenses.ts from the "dependencies" declared in package.json
plus their transitive dependencies, the Workbox service worker runtime and the
packages inlined in pdfmake's browser bundle, plus the build tools whose helper
code ends up in the output.

Some listed packages are not reachable from the browser bundle, code splitting
means a given build may not include all of them. Erring towards one notice too
many is deliberate: a missing notice breaks a licence, a surplus one does not.

Packages (${notices.length}):

${summary}

${[own, ...committed, ...bodies].join("\n\n")}
`;
}

const { notices, missing } = collectNotices();
if (missing.length > 0) {
  throw new Error(`Incomplete redistribution notices:\n${missing.join("\n")}`);
}
writeFileSync(OUTPUT_PATH, render(notices), "utf8");
console.log(`licenses.txt: ${notices.length} packages -> ${OUTPUT_PATH.replace(ROOT + "/", "")}`);
