import { expect, test } from "bun:test";

test("a chosen date follows the reader's language", () => {
  // Isolate the app's i18n stub from the other render tests.
  const script = `
    const { mock } = await import("bun:test");
    const appI18n = { language: "fr" };
    mock.module(process.cwd() + "/src/i18n/index.ts", () => ({ default: appI18n }));
    const { createElement } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { DateInput } = await import("./src/components/ui/date-input.tsx");
    const shown = {};
    for (const lang of ["fr", "en", "it", "de", "es"]) {
      appI18n.language = lang;
      const html = renderToStaticMarkup(createElement(DateInput, { value: "2026-02-01" }));
      shown[lang] = html.match(/zn-date-input__value">([^<]*)/)?.[1];
    }
    console.log(JSON.stringify(shown));
  `;
  const run = Bun.spawnSync([process.execPath, "-e", script], { cwd: process.cwd() });
  expect(run.stderr.toString()).not.toContain("error:");
  expect(JSON.parse(run.stdout.toString().trim().split("\n").at(-1)!)).toEqual({
    fr: "01/02/2026", en: "2026-02-01", it: "01/02/2026", de: "01.02.2026", es: "01/02/2026",
  });
});
