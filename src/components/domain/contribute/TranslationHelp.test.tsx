import { afterEach, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import i18next from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { LANGUAGES, LANGUAGE_CODES, type Coverage } from "@/i18n/languages";
import coverage from "@/i18n/coverage.json";
import contribute from "@/i18n/locales/fr/contribute.json";
import common from "@/i18n/locales/fr/common.json";
import { TranslationHelp } from "./TranslationHelp";

const registry = LANGUAGES as unknown as Record<string, (typeof LANGUAGES)["it"]>;
const measured = coverage as Record<string, Coverage>;
const originalCodes = [...LANGUAGE_CODES];
const originalItalian = { ...registry.it };
const originalCoverage = structuredClone(measured);
const complete: Coverage = { overall: 100, interface: 100, sessions: 100, plans: 100, glossary: 100, articles: 100 };
const i18n = i18next.createInstance();
await i18n.use(initReactI18next).init({ lng: "fr", fallbackLng: "fr", resources: { fr: { contribute, common } } });

function render(language = "fr") {
  i18n.changeLanguage(language);
  return renderToStaticMarkup(<I18nextProvider i18n={i18n}><MemoryRouter><TranslationHelp /></MemoryRouter></I18nextProvider>);
}

/** A language still being translated must not decide what these tests see. */
function allComplete() {
  for (const code of Object.keys(measured)) measured[code] = { ...complete };
}

afterEach(() => {
  for (const code of LANGUAGE_CODES) if (!originalCodes.includes(code)) delete registry[code];
  LANGUAGE_CODES.splice(0, LANGUAGE_CODES.length, ...originalCodes);
  registry.it = originalItalian;
  for (const code of Object.keys(measured)) delete measured[code];
  Object.assign(measured, structuredClone(originalCoverage));
});

test("one partial language has one area list and no selector", () => {
  allComplete();
  measured.de = { ...complete, overall: 99, interface: 99 };
  const html = render();
  expect(html.match(/class="zn-contrib-tr__areas"/g)).toHaveLength(1);
  expect(html).not.toContain("<select");
  expect(html).toContain("/i18n/missing/de/interface.json");
});

test("15 languages with 12 partial languages have one selectable area list", () => {
  measured.it = { ...complete };
  measured.de = { ...complete, overall: 80, interface: 0 };
  for (const code of ["es", "pt", "nl", "pl", "sv", "da", "fi", "el", "ro", "cs", "uk"]) {
    registry[code] = { ...originalItalian, label: code, dateLocale: code };
    (LANGUAGE_CODES as string[]).push(code);
    measured[code] = { ...complete, overall: 80, interface: 0 };
  }
  const html = render("es");
  expect(html.match(/class="zn-contrib-tr__areas"/g)).toHaveLength(1);
  expect(html).toContain("<select");
  expect(html).toMatch(/<option[^>]*value="es"[^>]*selected=""/);
  expect(html).toContain('/i18n/missing/es/interface.json');
  expect(html).not.toContain('/i18n/missing/de/interface.json');
});

test("complete languages have neither area list nor missing-text download", () => {
  allComplete();
  const html = render();
  expect(html).not.toContain('class="zn-contrib-tr__areas"');
  expect(html).not.toContain('/i18n/missing/');
});

test("thanks keep three translator names including a long one", () => {
  registry.it = { ...originalItalian, translators: ["a".repeat(80), "second", "third"] } as unknown as typeof originalItalian;
  const html = render();
  expect(html).toContain("Italiano</span>, par ");
  for (const login of registry.it.translators) expect(html).toContain(`https://github.com/${login}`);
  expect(html).not.toContain(" · ");
});
