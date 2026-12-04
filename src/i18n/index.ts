import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { LANGUAGES, LANGUAGE_CODES, fallbackChain, isSupported, parseLanguage, type SupportedLanguage } from "./languages";
import { loadOverlays } from "./overlay";

// i18next caches whatever it detects, the HTML language included. Only an
// explicit choice may be stored: a switch, or a supported ?lang= in the URL.
class RegisteredLanguageDetector extends LanguageDetector {
  detect() {
    // The built-in query detector drops ?lang=. Clamp it consistently with
    // unsupported URL codes and the snapshot before considering storage.
    if (typeof window !== "undefined") {
      const query = new URLSearchParams(window.location.search);
      if (query.has("lang")) {
        const lang = parseLanguage(query.get("lang"));
        if (isSupported(query.get("lang")?.toLowerCase().split("-")[0])) cacheLanguage(lang);
        return [lang];
      }
    }
    try {
      return super.detect();
    } catch {
      // Some browsers allow the storage probe but throw on reading a key.
      return super.detect(["htmlTag"]);
    }
  }
}
const detector = new RegisteredLanguageDetector();
const writeLanguage = detector.cacheUserLanguage.bind(detector);
function cacheLanguage(lang: SupportedLanguage): void {
  try {
    writeLanguage(lang);
  } catch {
    // Storage denied or full: the language still applies to this visit.
  }
}
detector.cacheUserLanguage = () => {};

// Boot-critical namespaces, bundled statically for the default language so
// the first paint (TopBar, Footer, MobileMenu, toasts) never waits on a
// network round-trip. Everything else, the other 14 namespaces and the
// entire inactive language, is loaded through dynamic imports below, which
// keeps ~120 KB gzip of locale JSON out of the entry chunk.
import frCommon from "./locales/fr/common.json";
import frHomepage from "./locales/fr/homepage.json";

export const NAMESPACES = [
  "common",
  "activity",
  "library",
  "session",
  "glossary",
  "contribute",
  "plan",
  "guides",
  "simulator",
  "strength",
  "calculators",
  "content",
  "homepage",
  "profile",
  "nutrition",
  "today",
] as const;

// One lazy chunk per locale file (32 total), fetched on demand.
const localeLoaders = (() => {
  try {
    return import.meta.glob<{ default: Record<string, unknown> }>("./locales/*/*.json");
  } catch {
    // Bun unit tests have no Vite glob transform.
    return {};
  }
})();

i18n
  // Detect user language
  .use(detector)
  // Pass the i18n instance to react-i18next
  .use(initReactI18next)
  // Init i18next
  .init({
    resources: {
      fr: {
        common: frCommon,
        homepage: frHomepage,
      },
    },
    // Resources are completed at runtime via addResourceBundle; without this
    // flag i18next would treat the partial `resources` above as the full set.
    partialBundledLanguages: true,
    supportedLngs: LANGUAGE_CODES,
    fallbackLng: (lng) => fallbackChain(parseLanguage(lng)),
    // Some keys are empty on purpose (no unit, no detail line); since i18next 27
    // an empty value would otherwise count as missing and show a fallback or the key.
    returnEmptyString: true,
    defaultNS: "common",
    fallbackNS: "common",
    ns: ["common", "activity", "library", "session", "glossary", "contribute", "plan", "guides", "simulator", "strength", "calculators", "content", "homepage", "profile", "nutrition", "today"],

    // Detection options
    detection: {
      // The URL is the source of truth for language, then the user's own
      // stored choice. `navigator` is deliberately absent: it made the bare
      // FR URL render in English for anyone whose browser asked for English,
      // including Google's renderer, whose navigator.language is always
      // "en-US". Google was therefore indexing English content on every URL
      // the sitemap declares as hreflang="fr-FR"/x-default, and rejecting the
      // ?lang=en twins as duplicates. Language now follows the URL, so the
      // page a crawler renders always matches the one it was promised.
      // English speakers reach English through ?lang=en or the switcher,
      // which persists to localStorage.
      order: ["querystring", "localStorage", "htmlTag"],
      // Read ?lang= query parameter (default is ?lng=)
      lookupQuerystring: "lang",
      convertDetectedLanguage: (lng) => parseLanguage(lng),
      // Key to store in localStorage
      lookupLocalStorage: "zoned-language",
      // Cache user language
      caches: ["localStorage"],
    },

    interpolation: {
      escapeValue: false, // React already escapes
    },

    react: {
      useSuspense: false,
    },
  });

export default i18n;

export type { SupportedLanguage } from "./languages";


export function getCurrentLanguage(): SupportedLanguage {
  return parseLanguage(i18n.language);
}

export function activeLanguage(): SupportedLanguage {
  return getCurrentLanguage();
}

const loadedBundles = new Set<string>(["fr:common", "fr:homepage"]);
const bundlePromises = new Map<string, Promise<void>>();

function loadBundle(lng: SupportedLanguage, ns: string): Promise<void> {
  const key = `${lng}:${ns}`;
  if (loadedBundles.has(key)) return Promise.resolve();
  let promise = bundlePromises.get(key);
  if (!promise) {
    const loader = localeLoaders[`./locales/${lng}/${ns}.json`];
    promise = loader
      ? loader().then((mod) => {
          i18n.addResourceBundle(lng, ns, mod.default, true, true);
          loadedBundles.add(key);
        })
      : Promise.resolve();
    bundlePromises.set(key, promise);
  }
  return promise;
}

/** Load every namespace for `lng`. Resolved bundles are cached, so calling
 *  this repeatedly (every lazy page joins it) is free after the first run. */
export function ensureTranslations(
  lng: SupportedLanguage = activeLanguage()
): Promise<void> {
  // Optional languages must have both fallback bundles before any render.
  const languages = lng === "fr" || lng === "en" ? [lng] : fallbackChain(lng);
  return Promise.all([
    ...languages.flatMap((code) => NAMESPACES.map((ns) =>
      LANGUAGES[code].required ? loadBundle(code, ns) : loadBundle(code, ns).catch((error) => {
        // Optional languages are not precached: offline, English stands in.
        bundlePromises.delete(`${code}:${ns}`);
        console.warn("i18n: bundle load failed", code, ns, error);
      }))),
    loadOverlays(lng),
  ]).then(() => undefined);
}

// Non-French boot: the eager shell (TopBar, Footer) renders before any lazy
// page resolves, so its namespaces must be present before the first render.
// Top-level await holds main.tsx until these two small bundles land (one
// round-trip, en users only, fr is already bundled statically).
if (activeLanguage() !== "fr") {
  const lang = activeLanguage();
  if (lang === "en") {
    await Promise.all([loadBundle(lang, "common"), loadBundle(lang, "homepage")]);
  } else {
    await ensureTranslations(lang);
  }
}

/** Every React.lazy page joins this promise so a page never renders before
 *  its translations exist, same Suspense fallback as the code-split wait,
 *  hence zero flash-of-keys and zero CLS. */
export const i18nReady = ensureTranslations();

// For en users, make sure fallback lookups eventually
// resolve to French rather than raw keys (FR/EN parity is enforced by
// scripts/check-i18n-parity.ts, so this is defence in depth). Idle priority.
if (activeLanguage() === "en") {
  i18nReady.then(() => {
    const idle =
      typeof requestIdleCallback === "function"
        ? requestIdleCallback
        : (cb: () => void) => setTimeout(cb, 2000);
    idle(() => void ensureTranslations("fr"));
  });
}

// Helper to change language
let lastRequested: SupportedLanguage | null = null;

export async function changeLanguage(lang: SupportedLanguage): Promise<void> {
  // Load the target language fully before switching so already-rendered
  // screens swap atomically instead of flashing missing keys.
  lastRequested = lang;
  await ensureTranslations(lang);
  // A slower, older request must not override the latest choice.
  if (lastRequested !== lang) return;
  await i18n.changeLanguage(lang);
  cacheLanguage(lang);
}
