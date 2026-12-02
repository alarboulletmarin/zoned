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
