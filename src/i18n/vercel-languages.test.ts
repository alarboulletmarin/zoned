import { expect, test } from "bun:test";
import vercel from "../../vercel.json";
import { DEFAULT_LANGUAGE, LANGUAGE_CODES, prerenderPrefix } from "./languages";

test("Vercel routes cover every registered non-default language", () => {
  const defaultRewrite = vercel.rewrites.find((route) => !route.source.startsWith("/_"))!;
  for (const lang of LANGUAGE_CODES.filter((code) => code !== DEFAULT_LANGUAGE)) {
    const prefix = `/${prerenderPrefix(lang)}`;
    expect(vercel.rewrites).toContainEqual({
      source: `${prefix}${defaultRewrite.source}`,
      destination: defaultRewrite.destination,
    });
    const localized = vercel.routes.filter((route) => route.has.some((condition) =>
      condition.type === "query" && condition.key === "lang" && condition.value === lang,
    ));
    expect(localized).toHaveLength(2);
    expect(localized).toContainEqual({
      src: "/", has: [{ type: "query", key: "lang", value: lang }], dest: prefix,
    });
    const nested = localized.find((route) => route.dest === `${prefix}/$1`)!;
    expect(nested).toBeDefined();
    const matcher = new RegExp(`^${nested.src}$`);
    expect(matcher.test("/library")).toBe(true);
    for (const other of LANGUAGE_CODES.filter((code) => code !== DEFAULT_LANGUAGE)) {
      const excluded = `/${prerenderPrefix(other)}`;
      expect(matcher.test(excluded)).toBe(false);
      expect(matcher.test(`${excluded}/library`)).toBe(false);
    }
  }
});

// `routes` run before `redirects` on Vercel: a legacy URL rewritten to /_xx/ never
// reaches its redirect and 404s. Left alone, the redirect keeps the query string.
test("every redirect is one hop to a page in every language", () => {
  const nested = (lang: string) => vercel.routes.filter((route) => route.src !== "/" && route.has.some((condition) => condition.value === lang));
  const rewritten = (path: string, lang: string) => nested(lang).some((route) => new RegExp(`^${route.src}$`).test(path));
  const samples = (source: string) => source.includes(":path*") ? [source.replace(":path*", "abc"), source.replace(":path*", "a/b")] : [source];
  const sources = vercel.redirects.flatMap((redirect) => samples(redirect.source));
  for (const lang of LANGUAGE_CODES.filter((code) => code !== DEFAULT_LANGUAGE)) {
    for (const redirect of vercel.redirects) {
      expect(redirect.permanent).toBe(true);
      for (const path of samples(redirect.source)) expect([lang, path, rewritten(path, lang)]).toEqual([lang, path, false]);
      expect(sources).not.toContain(redirect.destination);
      expect(redirect.destination).not.toContain("?");
      expect([lang, redirect.destination, rewritten(redirect.destination, lang)]).toEqual([lang, redirect.destination, true]);
      // A longer path that merely starts like a legacy one is still a page.
      if (!redirect.source.includes(":path*")) expect(rewritten(`${redirect.source}-x`, lang)).toBe(true);
    }
  }
});
