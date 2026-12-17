/**
 * USAGE: bun run scripts/generate-icons.ts [--check]
 *
 * Generates src/components/icons/index.tsx from the Point drawings in
 * src/assets/icons/ (#327). Every file is one export:
 *
 *   <Export>.svg           the drawing, on the 48 grid
 *   <Export>.small.svg     optional, the simpler drawing shown under 20px, where
 *                          a notion loses its dot (docs/doodles.md). Both are
 *                          emitted and src/styles/components/picto.css picks one
 *                          by the size the icon is actually drawn at, so a size
 *                          set in CSS counts as much as the `size` prop.
 *   <Export>.filled.svg    optional, the solid variant selected by `filled`
 *
 * The output is committed, so the app keeps zero icon dependencies at runtime
 * and Vite tree-shakes per named export. The brand logos live in ./brand.tsx,
 * hand-maintained, and are only re-exported here.
 *
 * --check exits non-zero if the committed file is out of date instead of
 * rewriting it, so the build catches a stale or hand-edited index.tsx.
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

const ROOT = join(import.meta.dirname, "..");
const DIR = join(ROOT, "src/assets/icons");
const OUTPUT_PATH = join(ROOT, "src/components/icons/index.tsx");
const BRAND = ["GithubIcon", "StravaIcon", "KofiIcon"];

/**
 * Reads a drawing: the inner markup of an <svg viewBox="0 0 48 48">. The
 * wrapper fills with currentColor, so every drawn element must say its own
 * fill (`none` for a stroke), or it would silently turn into a solid blob.
 */
function parse(file: string): string {
  const raw = readFileSync(join(DIR, file), "utf-8").trim();
  const viewBox = raw.match(/^<svg[^>]*viewBox="([^"]+)"/)?.[1];
  if (viewBox !== "0 0 48 48") throw new Error(`${file}: expected viewBox="0 0 48 48", got ${viewBox}`);
  const inner = raw.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "").trim();
  const elements = inner.match(/<\w+[^>]*>/g) ?? [];
  if (elements.length === 0) throw new Error(`${file}: empty <svg>`);
  for (const el of elements) {
    if (!/^<(path|circle|rect|ellipse|line|polyline|polygon|g)\s/.test(el)) {
      throw new Error(`${file}: unsupported element ${el.slice(0, 40)}`);
    }
    if (!/\sfill="/.test(el) && !el.startsWith("<g")) {
      throw new Error(`${file}: every element needs an explicit fill: ${el.slice(0, 60)}`);
    }
  }
  // SVG attribute names to their JSX spelling (stroke-width -> strokeWidth).
  return inner.replace(/\s([a-z]+(?:-[a-z]+)+)=/g, (_, name: string) =>
    " " + name.replace(/-([a-z])/g, (__, c: string) => c.toUpperCase()) + "=",
  );
}

interface Glyph {
  name: string;
  main: string;
  small: string | null;
  filled: string | null;
}

function readGlyphs(): Glyph[] {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".svg"));
  const names = files.filter((f) => !/\.(small|filled)\.svg$/.test(f)).map((f) => f.slice(0, -4));
  for (const f of files) {
    const base = f.replace(/\.(small|filled)\.svg$/, "").replace(/\.svg$/, "");
    if (!names.includes(base)) throw new Error(`${f}: no ${base}.svg next to it`);
  }
  return names.sort().map((name) => ({
    name,
    main: parse(`${name}.svg`),
    small: existsSync(join(DIR, `${name}.small.svg`)) ? parse(`${name}.small.svg`) : null,
    filled: existsSync(join(DIR, `${name}.filled.svg`)) ? parse(`${name}.filled.svg`) : null,
  }));
}

function renderComponent(g: Glyph): string {
  // Without a solid variant the component does not accept `filled`, so a call
  // site asking for one fails tsc instead of drawing the outline silently.
  const signature = g.filled
    ? "{ className, size = 24, filled = false }: IconProps"
    : "{ className, size = 24 }: Omit<IconProps, \"filled\">";
  const plain = g.small
    ? `<>\n        <g className="zn-picto__lg">${g.main}</g>\n        <g className="zn-picto__sm">${g.small}</g>\n      </>`
    : `<>${g.main}</>`;
  const body = g.filled ? `filled ? (\n        <>${g.filled}</>\n      ) : ${plain}` : plain;
  return (
    `export function ${g.name}(${signature}) {\n` +
    `  return (\n` +
    `    <Svg size={size} className={className}>\n` +
    `      {${body}}\n` +
    `    </Svg>\n` +
    `  );\n` +
    `}\n`
  );
}

function renderFile(glyphs: Glyph[]): string {
  const header = `/**
 * Zoned icons, the Point's line. GENERATED FILE, DO NOT EDIT BY HAND.
 *
 * Regenerate with: bun run generate:icons
 * Generator:       scripts/generate-icons.ts
 * Drawings:        src/assets/icons/ (48 grid, see docs/doodles.md)
 *
 * Brand logos (${BRAND.join(", ")}) are re-exported from ./brand, that file is
 * hand-maintained.
 */

import type { ReactNode } from "react";
import type { IconProps } from "./types";

export type { IconProps } from "./types";
export { ${BRAND.join(", ")} } from "./brand";

/**
 * Shared <svg> wrapper. \`zn-picto\` keeps the dot ink, vermillon only on the
 * selected item of a list (src/styles/components/picto.css).
 */
function Svg({
  size,
  className,
  children,
}: {
  size: number | string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className ? \`zn-picto \${className}\` : "zn-picto"}
    >
      {children}
    </svg>
  );
}
`;
  return [header, ...glyphs.map(renderComponent)].join("\n");
}

function main() {
  const glyphs = readGlyphs();
  const output = renderFile(glyphs);

  if (process.argv.includes("--check")) {
    const current = existsSync(OUTPUT_PATH) ? readFileSync(OUTPUT_PATH, "utf-8") : "";
    if (current !== output) {
      console.error("✗ src/components/icons/index.tsx is out of date, run: bun run generate:icons");
      process.exit(1);
    }
    console.log(`✓ ${glyphs.length} icons up to date`);
    return;
  }

  writeFileSync(OUTPUT_PATH, output);
  const small = glyphs.filter((g) => g.small).length;
  console.log(
    `✓ ${glyphs.length} icons (${small} with a small drawing) + ${BRAND.length} brand re-exports → src/components/icons/index.tsx`,
  );
}

main();
