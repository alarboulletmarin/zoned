import { useCallback, useEffect, useId, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Languages } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isOptional } from "@/i18n/languages";
import { locateText } from "@/i18n/overlay";
import { pickFieldFrom, pickLocaleFrom, useLanguage } from "@/lib/i18n-utils";
import { fallbackStore, type CatalogueText } from "./store";

type Options = {
  /** Translation key under `translate.fields`; defaults to the field name. */
  kind?: string;
  /** The dashed language badge, for a title. */
  badge?: boolean;
};

/** `lang` to set on the element showing the text and `mark` to render after it:
 *  both empty unless an optional language fell back, so French and English
 *  output is untouched. */
export type Localized<T> = { value: T; lang: string | undefined; mark: React.ReactNode };

function TranslateMark({ obj, field, kind, from, fr, en, badge, uiLang }: {
  obj: object; field: string; kind: string; from: string; uiLang: string;
  fr: CatalogueText | undefined; en: CatalogueText | undefined; badge?: boolean;
}) {
  const { t } = useTranslation("common");
  const key = useId();
  const ref = useRef<HTMLButtonElement>(null);
  // Only text the catalogue overlays can receive gets a button: a computed line
  // (the fuelling calculator), a plan's copy of a step or a contributor's draft
  // has no file to translate into, so it keeps its lang and nothing more.
  const where = useMemo(() => locateText(obj), [obj]);
  const label = t("translate.button", {
    field: t(`translate.fields.${kind}`, { defaultValue: t("translate.fields.default") }),
  });
  useEffect(() => {
    if (!where) return;
    const source = { ...where, path: [where.path, field].filter(Boolean).join(".") };
    fallbackStore.add(key, { el: ref.current, source, kind, from, fr, en });
    return () => fallbackStore.remove(key);
  }, [key, where, field, kind, from, fr, en]);
  if (!where) return null;
  return (
    <>
      {badge && (
        <Badge variant="outline" data-size="sm" className="zn-badge--dashed zn-fallback__badge">
          {from.toUpperCase()}
        </Badge>
      )}
      <Button
        ref={ref}
        // The mark often sits inside the fallen-back text: its label is in the page's language.
        lang={uiLang}
        type="button"
        variant="ghost"
        size="icon-sm"
        className="zn-fallback__button"
        aria-label={label}
        title={label}
        onClick={() => fallbackStore.open(key)}
      >
        <Languages size={16} />
      </Button>
    </>
  );
}

/** Catalogue text for the active language, and in an optional language a way to
 *  translate whatever fell back to English or French. */
export function useLocalize() {
  const lang = useLanguage();
  return useMemo(() => {
    const optional = isOptional(lang);
    function mark(obj: object, field: string, from: string | undefined, present: boolean,
      fr: CatalogueText | undefined, en: CatalogueText | undefined, options?: Options) {
      if (!optional || !from || from === lang || !present) return { lang: undefined, mark: null };
      return {
        lang: from,
        mark: <TranslateMark obj={obj} field={field} kind={options?.kind ?? (field || "default")} from={from} fr={fr} en={en} badge={options?.badge} uiLang={lang} />,
      };
    }
    const raw = (obj: object) => obj as Record<string, CatalogueText | undefined>;
    return {
      text(obj: object | null | undefined, field: string, options?: Options): Localized<string> {
        const { value, from } = pickFieldFrom(obj, field, lang);
        const text = typeof value === "string" ? value : "";
        if (!obj) return { value: text, lang: undefined, mark: null };
        const record = raw(obj);
        return { value: text, ...mark(obj, field, from, text !== "", record[field] ?? record[`${field}Fr`], record[`${field}En`], options) };
      },
      list<T = string>(obj: object | null | undefined, field: string, options?: Options): Localized<T[]> {
        const { value, from } = pickFieldFrom(obj, field, lang);
        const items = Array.isArray(value) ? (value as T[]) : [];
        if (!obj) return { value: items, lang: undefined, mark: null };
        const record = raw(obj);
        return { value: items, ...mark(obj, field, from, items.length > 0, record[field] ?? record[`${field}Fr`], record[`${field}En`], options) };
      },
      locale(obj: Partial<Record<string, string>> | null | undefined, options?: Options): Localized<string> {
        const { value = "", from } = pickLocaleFrom(obj, lang);
        if (!obj) return { value, lang: undefined, mark: null };
        return { value, ...mark(obj, "", from, value !== "", obj.fr, obj.en, options) };
      },
    };
  }, [lang]);
}

/** Only the language a text fell back to, for lists and cards: they set `lang`
 *  so a screen reader switches voice, and leave translating to the detail page. */
export function useFallbackLang() {
  const lang = useLanguage();
  return useCallback((obj: object | null | undefined, field: string): string | undefined => {
    if (!isOptional(lang)) return undefined;
    const { from } = pickFieldFrom(obj, field, lang);
    return from && from !== lang ? from : undefined;
  }, [lang]);
}
