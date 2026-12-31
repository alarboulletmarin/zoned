import { fallbackChain, type SupportedLanguage } from "@/i18n/languages";
import type { Lexicon } from "./types";

/** Une langue enregistrée sans lexique ne compile pas. */
const LOADERS: Record<SupportedLanguage, () => Promise<{ default: Lexicon }>> = {
  fr: () => import("./fr"),
  en: () => import("./en"),
  it: () => import("./it"),
  de: () => import("./de"),
  es: () => import("./es"),
};

/** La langue affichée d'abord, puis l'anglais et le français. Un lexique absent hors ligne laisse la place aux autres. */
export async function loadLexicons(lang: SupportedLanguage): Promise<Lexicon[]> {
  const loaded = await Promise.allSettled(fallbackChain(lang).map((code) => LOADERS[code]()));
  return loaded.flatMap((x) => (x.status === "fulfilled" ? [x.value.default] : []));
}
