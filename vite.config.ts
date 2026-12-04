import { LANGUAGES } from "./src/i18n/languages";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";
import { VitePWA } from "vite-plugin-pwa";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("./package.json", "utf-8")) as { version: string };

const PURE_BARRELS =
  /\/src\/(components\/(domain(\/(raceSim|translate))?|layout|search|seo|skeletons|visualization|weekly)|data\/(guides\/[^/]+|nutrition|recommendations|science)|hooks|lib\/(agentApi|export)|pages)\/index\.ts$/;

const vendor = (name: string, priority: number, packages: string[]) => ({
  name,
  priority,
  test: new RegExp(`node_modules[\\\\/](${packages.join("|")})[\\\\/]`),
});

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    // The day of the build, for example links that must read the same in the
    // prerendered HTML and in the client's first render (AgentsPage).
    __BUILD_DAY__: JSON.stringify(process.env.ZONED_BUILD_DAY ?? new Date().toISOString().slice(0, 10)),
  },
  plugins: [
    react(),
    svgr(),
    VitePWA({
      // "prompt", not "autoUpdate": a new service worker installs, precaches,
      // then sits in `waiting` until <UpdatePrompt> is told to activate it.
      // Every byte of user data lives in this browser, so a deploy must never
      // reload the page out from under someone mid-edit.
      registerType: "prompt",
      includeAssets: ["favicon.svg", "favicon-32x32.png", "favicon-16x16.png"],
      manifest: {
        // English strings: the install prompt is the first thing an
        // international visitor sees, and the app itself still switches to
        // French automatically from the browser locale.
        name: "Zoned — Endurance Training",
        short_name: "Zoned",
        description:
          "Science-based endurance training: structured workouts, training plans and calculators built on a 6-zone system. No account, no tracking.",
        lang: "en",
        categories: ["health", "fitness", "sports", "lifestyle"],
        theme_color: "#F6F5F2",
        background_color: "#F6F5F2",
        display: "standalone",
        // L'app installée ouvre sur le cockpit, pas sur la landing. C'est le
        // sens même d'avoir séparé les deux : "/" est la page publique qu'on
        // partage et qu'un robot indexe, /today est l'écran de quelqu'un qui
        // s'entraîne. Aucune redirection depuis "/" en revanche — ce serait
        // une plaie SEO, et ça rendrait la page marketing inatteignable.
        start_url: "/today",
        scope: "/",
        // Appui long sur l'icône installée. Les trois destinations qu'on
        // ouvre vraiment, sans passer par un écran.
        shortcuts: [
          { name: "Library", short_name: "Library", url: "/library" },
          { name: "New plan", short_name: "New plan", url: "/plan/new" },
          { name: "Calculators", short_name: "Calculators", url: "/calculators" },
        ],
        // Toutes dessinées par scripts/generate-wordmark.mjs depuis
        // public/app-icon.svg, et toutes à fond perdu : le carré d'encre va
        // jusqu'au bord, c'est le système qui pose son masque. Le favicon,
        // lui, garde sa plaque de papier arrondie et ne sert QUE l'onglet.
        // any et maskable sont deux dessins, pas deux usages du même : un
        // masque rond ne garde que le disque inscrit à 80 % du côté, donc le
        // z. y est plus petit, et le générateur refuse de sortir un maskable
        // dont la diagonale déborde de cette zone.
        //
        // Que du PNG ici, volontairement. `app-icon.svg` a figuré en tête de
        // cette liste, et c'est ce qui a fait disparaître l'icône sur iOS.
        // Depuis iOS 16.4, quand un manifeste déclare des `icons`, Safari les
        // préfère à <link rel="apple-touch-icon"> au lieu de s'y replier — et
        // un écran d'accueil iOS ne pose pas un vecteur. `sizes: "any"`
        // répondant à toutes les tailles demandées, Safari élisait donc le
        // SVG, ne le rasterisait pas, et l'app atterrissait en pastille grise
        // frappée de l'initiale du <title>, sans jamais regarder les PNG plus
        // bas. Le SVG reste généré et vérifié par la CI, il est seulement
        // hors du manifeste : c'est le dessin de référence dont les PNG
        // sortent, pas une icône qu'une plateforme sait servir.
        icons: [
          {
            src: "pwa-64x64.png",
            sizes: "64x64",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        // Drives Chrome's rich install prompt; without both form factors it
        // falls back to the bare icon-and-name dialog.
        // Regenerate with `bun run generate:pwa-screenshots`.
        screenshots: [
          {
            src: "screenshots/wide-home.png",
            sizes: "1280x800",
            type: "image/png",
            form_factor: "wide",
            label: "Structured training, without the noise",
          },
          {
            src: "screenshots/wide-library.png",
            sizes: "1280x800",
            type: "image/png",
            form_factor: "wide",
            label: "Browse the workout library",
          },
          {
            src: "screenshots/narrow-home.png",
            sizes: "540x960",
            type: "image/png",
            form_factor: "narrow",
            label: "Structured training, without the noise",
          },
          {
            src: "screenshots/narrow-library.png",
            sizes: "540x960",
            type: "image/png",
            form_factor: "narrow",
            label: "Browse the workout library",
          },
        ],
      },
      workbox: {
        // ttf: the four TrueType faces the week's PDF embeds, fetched only
        // when a PDF is asked for, and precached so the export works offline.
        // Installed copies keep the licence notices alongside the offline assets.
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff,woff2,ttf}", "licenses.txt"],
        // og/workout: the 250 per-session share cards, 16MB that only social
        // crawlers ever fetch. Precaching them would make every install pay
        // for images the app never renders.
        globIgnores: [
          "**/pdfmake*",
          "**/vfs_fonts*",
          "**/og/workout/*",
          // The agent API (scripts/generate-agent-api.ts) is for agents, not
          // for the app: 2MB of JSON no screen reads. It is written after
          // vite build, so this only guards against a future reordering.
          "**/api/**",
          // Optional languages (chunkFileNames below): only their readers
          // download them, so an install does not carry every language.
          "**/assets/lang-*",
        ],
        // Same-hash files never change: kept on first use, for offline reading.
        runtimeCaching: [
          {
            urlPattern: /\/assets\/lang-[^/]+\.js$/,
            handler: "CacheFirst",
            options: { cacheName: "languages", expiration: { maxEntries: 300 } },
          },
        ],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Files served verbatim out of public/, not SPA routes. The navigation
        // fallback hands every navigation index.html, so without this the
        // router receives /licenses.txt, matches nothing and renders its 404 —
        // while curl, having no service worker, gets the real file. No route
        // ends in .txt or .xml, so the pattern cannot swallow a real page.
        navigateFallback: "/index.html",
        // /api and .json: the agent API's static files, which a navigation
        // (an agent's browser tool, a user opening a link) must reach as JSON.
        //
        // /plan/import: the door an assistant's link opens, usually on a
        // device that last cached Zoned versions ago. Served by an old worker,
        // that link ran the old app, which had no such route and showed
        // "Plan not found" until the update banner was accepted. From the
        // network it always runs the current app; offline it fails, but a
        // link just pasted from an assistant was not opened offline.
        navigateFallbackDenylist: [/\.(txt|xml|json)$/, /^\/api\//, /^\/plan\/import(?:[/?#]|$)/],
        // No skipWaiting, no clientsClaim, deliberately. Together with
        // registerType "prompt" they are the whole guarantee: with neither set,
        // no code path can activate a new version behind the app's back.
        //
        // These two used to be true, on the reasoning that mobile users never
        // "close all tabs" and would otherwise be stranded on the first version
        // they cached. That problem is real, and the banner is what answers it:
        // `watchForegroundUpdates` re-checks whenever the app comes back to the
        // foreground, so a resumed PWA is *asked*, not stranded. The 404s that
        // comment accepted — in-flight lazy chunks pointing at hashes the new
        // worker no longer serves — stop happening too, because the old worker
        // keeps serving its own precache until the user consents.
      },
    }),
  ],
  resolve: {
    alias: {
      "@": "/src",
    },
  },
  build: {
    outDir: "dist",
    // Vite 7's default browser floor, kept: Vite 8 raises it (Chrome 111,
    // Firefox 114, Safari 16.4), and a bundler upgrade is not the place to
    // drop browsers.
    target: ["chrome107", "edge107", "firefox104", "safari16"],
    rolldownOptions: {
      // The index.ts files that only re-export. Told they have no side effect,
      // Rolldown leaves what nobody asks of them where it is used, as Vite 7
      // did. Without this, useWorkouts lands on the startup path and a lazy page
      // wanting one export helper downloads every exporter, yup included.
      treeshake: {
        moduleSideEffects: [{ test: PURE_BARRELS, sideEffects: false }],
      },
      output: {
        chunkFileNames: ({ facadeModuleId }) => {
          const code = /\/src\/(?:i18n\/locales|data\/i18n)\/([^/]+)\//.exec(facadeModuleId ?? "")?.[1];
          return code && !LANGUAGES[code as keyof typeof LANGUAGES]?.required
            ? `assets/lang-${code}-[name]-[hash].js`
            : "assets/[name]-[hash].js";
        },
        // Each group also takes its packages' dependencies, the higher
        // priority choosing first.
        codeSplitting: {
          groups: [
            // The whole react-dom package, react-dom/client included: that
            // subpath is where the renderer lives, and without it here the
            // renderer lands in the app entry chunk. react-router is named too,
            // although only react-router-dom is declared: the latter merely
            // re-exports it, and Rolldown skips such a module, dependencies and
            // all.
            vendor("vendor-react", 3, ["react", "react-dom", "react-router", "react-router-dom"]),
            // Rien qui ne soit déclaré dans package.json. Un nom de trop ici
            // ne casse plus le build, il ne capture simplement rien : relire la
            // liste quand une dépendance part.
            //
            // react-popover n'entre PAS : il est bien déclaré et utilisé, mais
            // il n'a jamais été listé ici, et l'ajouter ferait entrer son poids
            // dans le chemin de démarrage que le budget Lighthouse borne à
            // 850KB. Changer ce chunk n'est pas l'occasion de le changer.
            vendor("vendor-radix", 2, [
              "@radix-ui/react-dropdown-menu",
              "@radix-ui/react-select",
              "@radix-ui/react-tooltip",
            ]),
            vendor("vendor-i18n", 1, ["i18next", "i18next-browser-languagedetector", "react-i18next"]),
            // Everything else the entry imports statically, in one chunk as
            // under Vite 7: left to itself Rolldown cuts it into some fifty
            // files, all preloaded, 15KB more once compressed.
            { name: "index", tags: ["$initial"] },
          ],
        },
      },
    },
  },
});
