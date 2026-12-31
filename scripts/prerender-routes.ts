/**
 * USAGE: bun run scripts/prerender-routes.ts
 *        bun run scripts/prerender-routes.ts --only /workout/ASS-001
 *
 * HTML statique de chaque URL du sitemap, francais et anglais, puis
 * hydratation cote client. Pas de serveur au runtime : les fichiers
 * anglais vivent sous dist/_en et Vercel les sert pour ?lang=en.
 */

import { unlocalizedContentLinks } from "./prerender-links";
import { replaceDefaultSeo } from "./default-seo";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DEFAULT_LANGUAGE, LANGUAGES, LANGUAGE_CODES, prerenderPrefix, type SupportedLanguage } from "../src/i18n/languages";

const ROOT = join(import.meta.dirname, "..");
const DIST = join(ROOT, "dist");
const SSR_ENTRY = join(ROOT, "dist-ssr/entry-server.js");
const SITEMAP = join(ROOT, "public/sitemap.xml");

const onlyArg = process.argv.indexOf("--only");
const ONLY = onlyArg >= 0 ? process.argv[onlyArg + 1] : undefined;

installDomShim();

function installDomShim(): void {
  const store = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() {
      return store.size;
    },
  };

  const element = () => {
    const node: Record<string, unknown> = {
      style: {},
      dataset: {},
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      children: [],
      childNodes: [],
      setAttribute() {},
      getAttribute: () => null,
      removeAttribute() {},
      addEventListener() {},
      removeEventListener() {},
      appendChild(child: unknown) { return child; },
      removeChild(child: unknown) { return child; },
      querySelector: () => null,
      querySelectorAll: () => [],
      getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0, right: 0, bottom: 0 }),
      focus() {},
      click() {},
    };
    return node;
  };

  const documentElement = element();
  documentElement.lang = DEFAULT_LANGUAGE;

  const document = {
    documentElement,
    body: element(),
    head: element(),
    cookie: "",
    visibilityState: "visible",
    readyState: "complete",
    createElement: () => element(),
    createElementNS: () => element(),
    createTextNode: (text: string) => ({ nodeType: 3, textContent: text }),
    getElementById: () => null,
    getElementsByTagName: () => [],
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
  };

  const window = {
    document,
    localStorage,
    sessionStorage: localStorage,
    navigator: {
      language: LANGUAGES[DEFAULT_LANGUAGE].dateLocale,
      languages: [LANGUAGES[DEFAULT_LANGUAGE].dateLocale],
      userAgent: "zoned-prerender",
      onLine: true,
      platform: "Linux",
      maxTouchPoints: 0,
    },
    location: {
      pathname: "/",
      search: "",
      hash: "",
      href: "https://zoned.run/",
      origin: "https://zoned.run",
    },
    history: { length: 1, pushState() {}, replaceState() {}, state: null },
    matchMedia: () => ({
      matches: false,
      media: "",
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    }),
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
    requestAnimationFrame: (cb: (t: number) => void) => setTimeout(() => cb(0), 0),
    cancelAnimationFrame: (id: number) => clearTimeout(id),
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    pageYOffset: 0,
    scrollY: 0,
  };

  const g = globalThis as Record<string, unknown>;
  g.window = window;
  g.document = document;
  g.localStorage = localStorage;
  g.sessionStorage = localStorage;
  g.navigator = window.navigator;
  if (typeof g.HTMLElement === "undefined") g.HTMLElement = class HTMLElement {};
  if (typeof g.Element === "undefined") g.Element = class Element {};
  if (typeof g.Node === "undefined") g.Node = class Node {};
  if (typeof g.SVGElement === "undefined") g.SVGElement = class SVGElement {};
}

function pathsFromSitemap(): string[] {
  const xml = readFileSync(SITEMAP, "utf-8");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => {
    const raw = match[1].replace("https://zoned.run", "").split("?")[0];
    return raw === "" ? "/" : raw;
  });
  const unique = [...new Set(locs)];
  if (!ONLY) return unique;
  const wanted = ONLY.startsWith("/") ? ONLY : `/${ONLY}`;
  return unique.filter((path) => path === wanted);
}

function shellPath(pathname: string, lang: SupportedLanguage): string {
  if (lang === DEFAULT_LANGUAGE) {
    return pathname === "/" ? join(DIST, "index.html") : join(DIST, `${pathname.slice(1)}.html`);
  }
  const prefix = prerenderPrefix(lang);
  return pathname === "/" ? join(DIST, `${prefix}.html`) : join(DIST, prefix, `${pathname.slice(1)}.html`);
}

function splitPrelude(html: string): { head: string; body: string } {
  const marker = html.search(/<a\b[^>]*class="zn-skip"/);
  if (marker === -1) return { head: "", body: html };
  return { head: html.slice(0, marker), body: html.slice(marker) };
}

function removeLoadingShell(html: string): string {
  const start = html.indexOf('<div id="loading-shell"');
  if (start === -1) return html;
  let index = start;
  let depth = 0;
  while (index < html.length) {
    if (html.startsWith("<div", index)) {
      depth += 1;
      index += 4;
      continue;
    }
    if (html.startsWith("</div>", index)) {
      depth -= 1;
      index += 6;
      if (depth === 0) return html.slice(0, start) + html.slice(index);
      continue;
    }
    index += 1;
  }
  return html;
}

function languageGuard(lang: SupportedLanguage): string {
  const prefix = `/${prerenderPrefix(lang)}`;
  return `<script>
(function () {
  var path = location.pathname;
  if (path === "${prefix}" || path.indexOf("${prefix}/") === 0) {
    var rest = path === "${prefix}" ? "/" : path.slice(${prefix.length});
    var search = location.search ? location.search + "&" : "?";
    location.replace(rest + search + "lang=${lang}");
  }
})();
</script>`;
}

function applyRender(shell: string, rendered: string, pathname: string, lang: SupportedLanguage): string {
  const { head, body } = splitPrelude(rendered);
  const hoisted = head.replace(/hrefLang=/g, "hreflang=");
  let html = replaceDefaultSeo(shell, hoisted);
  html = html.replace(
    /<html\b[^>]*>/,
    `<html lang="${lang}" data-prerender-path="${pathname}" data-prerender-lang="${lang}">`,
  );
  if (!html.includes('id="root"')) {
    throw new Error(`Pas de #root dans la coquille de ${pathname}`);
  }
  html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  if (lang !== DEFAULT_LANGUAGE) {
    html = html.replace("</head>", `${languageGuard(lang)}</head>`);
  }
  if (!(pathname === "/" && lang === DEFAULT_LANGUAGE)) html = removeLoadingShell(html);
  return html;
}

/**
 * Pages an assistant reads when asked for a Zoned plan, and what each must
 * say in its own content, footer aside: a link to /agents, and on the home
 * page and /agents an import link it can copy. A cold ChatGPT test read the
 * home page and the wizard and never found the import, the footer link alone
 * went unseen (2026-11-26).
 */
const agentLink = new RegExp(`href="/agents(?:\\?lang=(?:${LANGUAGE_CODES.filter((code) => code !== DEFAULT_LANGUAGE).join("|")}))?"`);
const AGENT_DOORS: Record<string, readonly RegExp[]> = {
  "/": [agentLink, /\/plan\/import#distance=/],
  "/plan/new": [agentLink],
  "/plans/methodology": [agentLink],
  "/agents": [/\/plan\/import#distance=/],
};

function missingAgentDoor(pathname: string, html: string): string | null {
  const body = html.replace(/<footer[\s\S]*?<\/footer>/g, "");
  const miss = (AGENT_DOORS[pathname] ?? []).find((re) => !re.test(body));
  return miss ? `ne mène pas les assistants à l'import (${miss.source})` : null;
}

/** og:image advertised by a static shell or by the hoisted head of a rendered page. */
function ogImageFromHtml(html: string): string | null {
  const tag = /<meta\b[^>]*\bproperty="og:image"[^>]*>/i.exec(html)?.[0];
  return tag ? (/\bcontent="([^"]*)"/i.exec(tag)?.[1] ?? null) : null;
}

async function main(): Promise<void> {
  if (!existsSync(join(DIST, "index.html"))) {
    console.error("dist/index.html est absent. Lancer vite build d'abord.");
    process.exit(1);
  }
  if (!existsSync(SITEMAP)) {
    console.error("public/sitemap.xml est absent.");
    process.exit(1);
  }

  if (process.env.SKIP_SSR_BUILD !== "1" || !existsSync(SSR_ENTRY)) {
    const built = spawnSync("bun", ["x", "vite", "build", "--config", "vite.ssr.config.ts"], {
      cwd: ROOT,
      stdio: "inherit",
    });
    if (built.status !== 0) process.exit(built.status ?? 1);
  }

  const { renderRoute } = await import(SSR_ENTRY);
  const paths = pathsFromSitemap();
  if (paths.length === 0) {
    console.error(ONLY ? `Route absente du sitemap : ${ONLY}` : "Sitemap vide.");
    process.exit(1);
  }

  console.log(`Prerendu de ${paths.length} routes, ${LANGUAGE_CODES.length === 2 ? "deux" : LANGUAGE_CODES.length} langues.`);
  const shells = new Map<string, string>();
  for (const pathname of paths) {
    const file = shellPath(pathname, DEFAULT_LANGUAGE);
    if (!existsSync(file)) {
      console.error(`Coquille absente : ${pathname}`);
      process.exit(1);
    }
    shells.set(pathname, readFileSync(file, "utf-8"));
  }
  // Vercel sert dist/404.html avec un statut 404 pour toute URL sans fichier ni
  // rewrite. Coquille nue en noindex : le SPA y affiche NotFoundPage.
  const notFound = replaceDefaultSeo(
    shells.get("/") ?? readFileSync(join(DIST, "index.html"), "utf-8"),
    `    <title>Page introuvable | Zoned</title><meta name="robots" content="noindex" />`,
  );
  writeFileSync(join(DIST, "404.html"), notFound);

  const langs = LANGUAGE_CODES;
  const failures: string[] = [];
  let done = 0;

  for (const lang of langs) {
    for (const pathname of paths) {
      try {
        const rendered = await renderRoute(pathname, lang);
        const shell = shells.get(pathname);
        if (!shell) {
          failures.push(`${lang} ${pathname} : coquille FR absente`);
          continue;
        }
        const html = applyRender(shell, rendered, pathname, lang);
        // generate-route-meta.ts wrote the card the shell advertises. The
        // rendered page replaces that block with <SEOHead>'s own tags, so a
        // wrong ogImage prop, or a missing canonical falling back to "/",
        // would ship a different card without failing the build.
        const card = ogImageFromHtml(shell);
        const renderedCard = ogImageFromHtml(rendered);
        if (!card || renderedCard !== card) {
          failures.push(`${lang} ${pathname} : og:image ${renderedCard ?? "absent"} au lieu de ${card ?? "absent"} dans la coquille`);
        }
        if (!/<h1[\s>]/i.test(html)) failures.push(`${lang} ${pathname} : pas de h1`);
        if (!/<a\s[^>]*href="/i.test(html)) failures.push(`${lang} ${pathname} : pas de lien`);
        const unlocalized = unlocalizedContentLinks(html, lang);
        if (unlocalized.length > 0) {
          failures.push(`${lang} ${pathname} : liens publics sans lang=${lang} : ${unlocalized.slice(0, 5).join(", ")}`);
        }
        const door = missingAgentDoor(pathname, html);
        if (door) failures.push(`${lang} ${pathname} : ${door}`);
        const out = shellPath(pathname, lang);
        mkdirSync(dirname(out), { recursive: true });
        writeFileSync(out, html);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        failures.push(`${lang} ${pathname} : ${message}`);
      }
      done += 1;
      if (done % 25 === 0 || done === paths.length * LANGUAGE_CODES.length) {
        console.log(`  ${done}/${paths.length * LANGUAGE_CODES.length}`);
      }
    }
  }

  if (failures.length > 0) {
    console.error(`\n${failures.length} route(s) en echec :`);
    for (const line of failures.slice(0, 40)) console.error(`  ${line}`);
    process.exit(1);
  }
  console.log(`HTML pret pour ${paths.length * LANGUAGE_CODES.length} documents.`);
}

await main();
