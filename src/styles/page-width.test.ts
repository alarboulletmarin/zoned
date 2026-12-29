/**
 * One frame for every page: its width is stated once, on `.zn-page`
 * (shell.css). For months each sheet capped and centred its own root instead,
 * then the shell had three widths: the title moved from page to page. This
 * reads the sheets and refuses the return of a width per page, and of a width,
 * an auto margin or a top padding on a page's root.
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = join(import.meta.dir, "components");
const sheet = (name: string) => readFileSync(join(DIR, name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

const shell = sheet("shell.css");
/** The root of every page's content. */
const ROOTS = [
  "zn-home", "zn-cockpit", "zn-lib", "zn-disc", "zn-pw", "zn-plans", "zn-wiz", "zn-pc", "zn-planpage", "zn-planshared",
  "zn-week", "zn-session", "zn-shared", "zn-calc", "zn-calc-hub", "zn-rs2", "zn-num", "zn-acts", "zn-set", "zn-about",
  "zn-log", "zn-legal", "zn-contrib-page", "zn-agents", "zn-ref", "zn-article", "zn-sheetpage",
];

/** Every rule of every sheet whose selector is exactly one of the page roots. */
const rules = readdirSync(DIR)
  .filter((f) => f.endsWith(".css"))
  .flatMap((file) =>
    [...sheet(file).matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, selectors, body]) =>
      selectors.split(",").map((s) => ({ file, selector: s.trim(), body })),
    ),
  );

describe("page width", () => {
  test("every page has the same width", () => {
    expect(shell).not.toContain(".zn-page:has(");
    expect(rules.filter((r) => /^\.zn-page$/.test(r.selector) && /max-inline-size/.test(r.body))).toHaveLength(1);
  });

  for (const root of ROOTS) {
    test(`.${root} leaves its width, its centring and its top space to the shell`, () => {
      const own = rules.filter((r) => r.selector === `.${root}`);
      const offending = own.filter((r) =>
        /max-(inline-size|width)|margin(-inline)?:[^;]*auto|padding(-block-start|-top|-block)?:(?!\s*0[\s;])/.test(r.body),
      );
      expect(offending.map((r) => `${r.file}: ${r.body.trim()}`)).toEqual([]);
    });
  }
});
