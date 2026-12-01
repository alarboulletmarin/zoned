import type { To } from "react-router-dom";
import { DEFAULT_LANGUAGE, localePath, type SupportedLanguage } from "@/i18n/languages";

/**
 * Sur une page anglaise, les liens internes gardent ?lang=en.
 * Sinon le maillage anglais retombe sur les URL francaises.
 */
export function localeTo(to: string, lang: SupportedLanguage): To {
  if (lang === DEFAULT_LANGUAGE) return to;
  const localized = localePath(to, lang);
  if (localized === to) return to;
  const [, pathname, search, hash] = /^([^?#]*)(\?[^#]*)(#.*)?$/.exec(localized)!;
  return hash ? { pathname, search, hash } : { pathname, search };
}
