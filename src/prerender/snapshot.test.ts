import { afterEach, describe, expect, test } from "bun:test";
import { LANGUAGES } from "../i18n/languages";
import { isServerSnapshot } from "./snapshot";

const g = globalThis as Record<string, unknown>;

function page(path: string, search: string, lang = "fr", stored: string | null = null) {
  g.document = { documentElement: { getAttribute: (k: string) => (k === "data-prerender-path" ? path : lang) } };
  g.window = { location: { pathname: path, search } };
  g.localStorage = { getItem: () => stored };
}

afterEach(() => {
  delete g.document;
  delete g.window;
  delete g.localStorage;
});

describe("isServerSnapshot", () => {
  test("une page prérendue sans paramètres s'hydrate", () => {
    page("/calculators/allures", "");
    expect(isServerSnapshot()).toBe(true);
  });

  test("un lien avec paramètres ne s'hydrate pas : le HTML a été rendu sans eux", () => {
    page("/calculators/allures", "?kmh=15");
    expect(isServerSnapshot()).toBe(false);
  });

  test("?lang reste le seul paramètre compatible avec le HTML", () => {
    page("/calculators/allures", "?lang=fr");
    expect(isServerSnapshot()).toBe(true);
  });
});

const registry = { ...LANGUAGES, it: { ...LANGUAGES.en, suffix: "It" } };
for (const stamped of ["fr", "en", "it"]) {
  test(`bare URL stamped ${stamped} follows supported stored languages`, () => {
    for (const stored of ["fr", "en", "it", "it-IT"]) {
      page("/x", "", stamped, stored);
      expect(isServerSnapshot(registry)).toBe(stored.split("-")[0] === stamped);
    }
    page("/x", "", stamped);
    expect(isServerSnapshot(registry)).toBe(true);
  });
  test(`URL wins over storage for ${stamped}`, () => {
    page("/x", `?lang=${stamped}`, stamped, "en");
    expect(isServerSnapshot(registry)).toBe(true);
    page("/x", "", stamped);
    g.localStorage = { getItem: () => { throw new Error("denied"); } };
    expect(isServerSnapshot(registry)).toBe(true);
  });
}
test("service worker French document repaints for English and third-language URLs", () => {
  for (const lang of ["en", "it", "it-IT"]) {
    page("/x", `?lang=${lang}`, "fr", lang);
    expect(isServerSnapshot(registry)).toBe(false);
  }
});
test("empty and unsupported URL codes clamp to French; unsupported storage is not cached", () => {
  for (const lang of ["", "de"]) {
    page("/x", `?lang=${lang}`, "fr", "en");
    expect(isServerSnapshot(registry)).toBe(true);
    page("/x", `?lang=${lang}`, "en");
    expect(isServerSnapshot(registry)).toBe(false);
  }
  page("/x", "", "fr", "de");
  expect(isServerSnapshot(registry)).toBe(true);
});
