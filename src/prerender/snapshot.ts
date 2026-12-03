import { LANGUAGES, parseLanguage, type LanguageRegistry } from "../i18n/languages";

/**
 * Premier rendu aligne sur le HTML pret a l'emploi.
 *
 * Le serveur n'a pas de localStorage. Le client qui hydrate le meme
 * document doit partir du meme etat, puis lire le stockage dans un effet.
 */

export function isServerSnapshot(registry: LanguageRegistry = LANGUAGES): boolean {
  if (import.meta.env.SSR) return true;
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  const stampedPath = document.documentElement.getAttribute("data-prerender-path");
  if (!stampedPath) return false;
  const path = window.location.pathname.replace(/\/$/, "") || "/";
  const expected = stampedPath.replace(/\/$/, "") || "/";
  if (path !== expected) return false;
  const query = new URLSearchParams(window.location.search);
  // Le HTML a ete rendu sans parametres : un lien qui en porte (?kmh=15,
  // ?race=..., ?d=...) donne un autre premier rendu. Le client repeint.
  if ([...query.keys()].some((key) => key !== "lang")) return false;
  const stampedLang = parseLanguage(document.documentElement.getAttribute("data-prerender-lang"), registry);
  // An explicit URL wins, including unsupported/empty codes clamped to French.
  if (query.has("lang")) return parseLanguage(query.get("lang"), registry) === stampedLang;
  try {
    const stored = localStorage.getItem("zoned-language");
    if (stored) return parseLanguage(stored, registry) === stampedLang;
  } catch {
    // Stockage illisible : le HTML fait foi.
  }
  // Without a query or a stored preference, detection uses the HTML language.
  return true;
}
