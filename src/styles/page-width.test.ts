/**
 * One page, one column. A page is centred at one of three widths, and the
 * choice is made once, on `.zn-page` (shell.css). For months each sheet capped
 * and centred its own root instead: sixteen widths, titles on one edge and the
 * links under them on another. This reads the sheets and refuses the return of
 * a width, an auto margin or a top padding on a page's root.
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = join(import.meta.dir, "components");
const sheet = (name: string) => readFileSync(join(DIR, name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

const shell = sheet("shell.css");
const narrow = [...shell.matchAll(/\.zn-page:has\(([\s\S]*?)\)\s*\{/g)]
  .flatMap((m) => [...m[1].matchAll(/>\s*\.([\w-]+)/g)].map((c) => c[1]));
/** Roots of the pages that take the whole frame. */
const FRAME = ["zn-disc", "zn-pw", "zn-plans", "zn-ref", "zn-num", "zn-acts", "zn-lib", "zn-rs2", "zn-set", "zn-about", "zn-log", "zn-home", "zn-calc-hub"];

/** Every rule of every sheet whose selector is exactly one of the page roots. */
const rules = readdirSync(DIR)
  .filter((f) => f.endsWith(".css"))
  .flatMap((file) =>
    [...sheet(file).matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, selectors, body]) =>
      selectors.split(",").map((s) => ({ file, selector: s.trim(), body })),
    ),
  );

describe("page width", () => {
  test("shell.css names the narrow pages", () => {
    expect(narrow).toContain("zn-calc");
    expect(narrow).toContain("zn-article");
    expect(narrow).toContain("zn-session");
  });

  for (const root of [...new Set([...narrow, ...FRAME])]) {
    test(`.${root} leaves its width, its centring and its top space to the shell`, () => {
      const own = rules.filter((r) => r.selector === `.${root}`);
      const offending = own.filter((r) =>
        /max-(inline-size|width)|margin(-inline)?:[^;]*auto|padding(-block-start|-top|-block)?:(?!\s*0[\s;])/.test(r.body),
      );
      expect(offending.map((r) => `${r.file}: ${r.body.trim()}`)).toEqual([]);
    });
  }
});
