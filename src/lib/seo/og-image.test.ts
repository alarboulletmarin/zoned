import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import i18next from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { SEOHead } from "@/components/seo/SEOHead";
import { DEFAULT_OG_IMAGE_FILE, defaultOgImagePath, routeOgImageFile } from "./og-image";

async function renderHead(props: Record<string, unknown>, lang = "fr"): Promise<string> {
  const i18n = i18next.createInstance();
  await i18n.use(initReactI18next).init({ lng: lang, resources: {}, interpolation: { escapeValue: false } });
  return renderToStaticMarkup(createElement(I18nextProvider, { i18n }, createElement(SEOHead, props)));
}

function metaContent(html: string, key: string, attr: "property" | "name" = "property"): string | undefined {
  const re = new RegExp(`<meta [^>]*${attr}="${key}"[^>]*content="([^"]*)"`);
  return re.exec(html)?.[1];
}

describe("route share card mapping", () => {
  test("maps section pages and their detail routes to their section card", () => {
    const expected: Record<string, string> = {
      "/library": "og-library.png",
      "/library/draw": "og-library.png",
      "/calculators": "og-calculators.png",
      "/calculators/vma": "og-calculators.png",
      "/calculators/css": "og-calculators.png",
      "/plans/methodology": "og-plans.png",
      "/plan/new": "og-plans.png",
      "/plan/new/prebuilt": "og-plans.png",
      "/weeks/new/prebuilt": "og-plans.png",
      "/learn": "og-learn.png",
      "/methodology": "og-learn.png",
      "/glossary": "og-learn.png",
      "/guides": "og-learn.png",
      "/guides/race-prep": "og-learn.png",
      "/guides/warmup": "og-learn.png",
      "/race-simulator": "og-race-simulator.png",
      "/collections": "og-library.png",
      "/nutrition": "og-learn.png",
      "/glossary/vo2max": "og-learn.png",
      "/learn/polarise-80-20": "og-learn.png",
      "/collections/debuter": "og-library.png",
      "/plan/prebuilt/10k-debutant": "og-plans.png",
      "/weeks/prebuilt/base-aerobie": "og-plans.png",
    };
    for (const [route, file] of Object.entries(expected)) {
      expect(routeOgImageFile(route)).toBe(file);
      expect(defaultOgImagePath(route)).toBe(`/${file}`);
    }
  });

  test("keeps the default card for routes without a dedicated card and ignores query or hash", () => {
    for (const route of ["/", "/compare", "/compare/garmin", "/legal", "/about", "/plan/import", "/workout/shared"]) {
      expect(routeOgImageFile(route)).toBe(DEFAULT_OG_IMAGE_FILE);
    }
    expect(routeOgImageFile("/library?foo=1#bar")).toBe("og-library.png");
    expect(routeOgImageFile("/library/")).toBe("og-library.png");
    expect(routeOgImageFile("")).toBe(DEFAULT_OG_IMAGE_FILE);
    // Inherited Object properties must never be read as map entries.
    expect(routeOgImageFile("toString")).toBe(DEFAULT_OG_IMAGE_FILE);
  });
});

describe("SEOHead ogImage fallback", () => {
  test("uses the section card for og:image and twitter:image when a page passes no ogImage", async () => {
    for (const lang of ["fr", "en"]) {
      for (const [route, file] of [
        ["/library", "og-library.png"],
        ["/calculators/vma", "og-calculators.png"],
        ["/plans/methodology", "og-plans.png"],
        ["/learn/polarise", "og-learn.png"],
        ["/glossary/vo2max", "og-learn.png"],
        ["/race-simulator", "og-race-simulator.png"],
      ] as const) {
        const html = await renderHead({ canonical: route, title: "Title" }, lang);
        expect(metaContent(html, "og:image")).toBe(`https://zoned.run/${file}`);
        expect(metaContent(html, "twitter:image", "name")).toBe(`https://zoned.run/${file}`);
      }
    }
  });

  test("falls back to the site-wide card on pages without a section card", async () => {
    const html = await renderHead({ canonical: "/legal", title: "Legal" });
    expect(metaContent(html, "og:image")).toBe("https://zoned.run/og-image.png");
  });

  test("keeps an explicit ogImage prop (session cards keep their own card)", async () => {
    const html = await renderHead({ canonical: "/workout/END-001", ogImage: "/og/workout/END-001.png" });
    expect(metaContent(html, "og:image")).toBe("https://zoned.run/og/workout/END-001.png");
    expect(metaContent(html, "twitter:image", "name")).toBe("https://zoned.run/og/workout/END-001.png");

    const absolute = await renderHead({ canonical: "/library", ogImage: "https://cdn.example.com/card.png" });
    expect(metaContent(absolute, "og:image")).toBe("https://cdn.example.com/card.png");
  });
});
