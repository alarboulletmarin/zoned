import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Glob } from "bun";

describe("Disclosure", () => {
  test("no <details> written by hand outside the primitive", async () => {
    const byHand: string[] = [];
    for (const dir of ["pages", "components"]) {
      const root = `${import.meta.dir}/../../${dir}`;
      for await (const file of new Glob("**/*.tsx").scan(root)) {
        if (file === "ui/disclosure.tsx" || file.includes(".test.")) continue;
        const code = (await Bun.file(`${root}/${file}`).text())
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/^\s*\/\/.*$/gm, "");
        if (/<(details|summary)[\s>]/.test(code)) byHand.push(`${dir}/${file}`);
      }
    }
    expect(byHand).toEqual([]);
  });

  test("the row carries its label and a chevron, closed unless asked", async () => {
    const { Disclosure } = await import("./disclosure");
    const html = renderToStaticMarkup(createElement(Disclosure, { label: "Why" }, "Because"));
    expect(html).toMatch(/^<details class="zn-disclosure"><summary class="zn-disclosure__summary">Why<svg/);
    expect(html).toContain('<div class="zn-disclosure__panel">Because</div>');
    expect(renderToStaticMarkup(createElement(Disclosure, { label: "Why", open: true }, "x"))).toContain('<details class="zn-disclosure" open=""');
  });

  test("a bare row draws its own chevron", async () => {
    const { Disclosure } = await import("./disclosure");
    const html = renderToStaticMarkup(createElement(Disclosure, { label: "Why", bare: true }, "x"));
    expect(html).not.toContain("<svg");
    expect(html).toContain("data-bare");
  });
});
