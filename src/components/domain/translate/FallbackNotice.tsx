import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n-utils";
import { fallbackStore, ordered } from "./store";

/** Top of a content page: some of it shows in another language, and where to
 *  help. Only rendered once a block of the page has fallen back. */
export function FallbackNotice() {
  const { t } = useTranslation("common");
  const lang = useLanguage();
  const { entries } = useSyncExternalStore(fallbackStore.subscribe, fallbackStore.get, fallbackStore.getServer);
  if (!entries.size) return null;
  const [first] = ordered(entries);
  const from = first[1].from;
  const language = new Intl.DisplayNames([lang], { type: "language" }).of(from) ?? from;
  return (
    <div role="note" className="zn-fallback-notice">
      <Badge variant="outline" data-size="sm" className="zn-badge--dashed">{from.toUpperCase()}</Badge>
      <span className="zn-fallback-notice__text">{t("translate.notice", { language })}</span>
      <Button variant="link" size="sm" onClick={() => fallbackStore.open(first[0])}>{t("translate.help")}</Button>
    </div>
  );
}
