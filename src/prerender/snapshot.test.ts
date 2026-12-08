import { afterEach, describe, expect, test } from "bun:test";
import { LANGUAGE_CODES } from "../i18n/languages";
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

for (const stamped of LANGUAGE_CODES) {
  test(`bare URL stamped ${stamped} follows supported stored languages`, () => {
    for (const stored of [...LANGUAGE_CODES, "it-IT", "de-DE"]) {
      page("/x", "", stamped, stored);
      expect(isServerSnapshot()).toBe(stored.split("-")[0] === stamped);
    }
    page("/x", "", stamped);
    expect(isServerSnapshot()).toBe(true);
  });
  test(`URL wins over storage for ${stamped}`, () => {
    page("/x", `?lang=${stamped}`, stamped, "en");
    expect(isServerSnapshot()).toBe(true);
    page("/x", "", stamped);
    g.localStorage = { getItem: () => { throw new Error("denied"); } };
    expect(isServerSnapshot()).toBe(true);
  });
}
test("service worker French document repaints for non-default language URLs", () => {
  for (const lang of ["en", "it", "it-IT", "de", "de-DE"]) {
    page("/x", `?lang=${lang}`, "fr", lang);
    expect(isServerSnapshot()).toBe(false);
  }
});
test("empty and unsupported URL codes clamp to French; unsupported storage is not cached", () => {
  for (const lang of ["", "ja"]) {
    page("/x", `?lang=${lang}`, "fr", "en");
    expect(isServerSnapshot()).toBe(true);
    page("/x", `?lang=${lang}`, "en");
    expect(isServerSnapshot()).toBe(false);
  }
  page("/x", "", "fr", "ja");
  expect(isServerSnapshot()).toBe(true);
});
