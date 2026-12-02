import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Check } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { DEFAULT_LANGUAGE, LANGUAGES, type LanguageRegistry } from "@/i18n/languages";
import { buildGithubIssueUrl, copyToClipboard } from "@/lib/issueBuilder";
import { useLanguage } from "@/lib/i18n-utils";
import { localeTo } from "@/lib/seo/locale-to";
import { buildTranslationIssue } from "@/lib/translationIssue";
import { fallbackStore, ordered, type CatalogueText } from "./store";

const show = (text: CatalogueText | undefined) => (Array.isArray(text) ? text.join("\n") : text ?? "");

/** The in-context translation panel: French source, English shown now, a field
 *  for the active language and a prefilled GitHub issue. No server involved. */
export function TranslatePanel() {
  const { t } = useTranslation("common");
  const lang = useLanguage();
  const { entries, open } = useSyncExternalStore(fallbackStore.subscribe, fallbackStore.get, fallbackStore.getServer);
  const entry = open ? entries.get(open) : undefined;
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<"opened" | "copied" | "failed" | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => setSent(null), [open]);

  if (!open || !entry) return null;
  const list = ordered(entries);
  const position = list.findIndex(([key]) => key === open) + 1;
  // Drafts follow the text, not the button: the same page component shows
  // another session's title under the same button when the route changes.
  const draftKey = `${entry.source.collection}/${entry.source.id}/${entry.source.path}`;
  const draft = drafts[draftKey] ?? "";

  const label = (LANGUAGES as LanguageRegistry & Record<string, { label?: string }>)[lang]?.label ?? lang;
  const title = t(`translate.titles.${entry.kind}`, { defaultValue: t("translate.titles.default") });

  // The title is the passage's address, so it is known before anything is typed.
  const issueTitle = buildTranslationIssue({
    lang, languageLabel: "", source: entry.source, field: title, pageUrl: "", fr: undefined, en: undefined, translation: "",
  }).title;
  const blankIssue = buildGithubIssueUrl("translation", issueTitle, "");

  async function send() {
    if (!entry || !draft.trim()) return;
    const { body } = buildTranslationIssue({
      lang, languageLabel: String(label), source: entry.source, field: title,
      pageUrl: window.location.href, fr: entry.fr, en: entry.en, translation: draft,
    });
    const url = buildGithubIssueUrl("translation", issueTitle, body);
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
      setSent("opened");
    } else {
      // Too long for a URL (an article): the issue opens with its title only,
      // inside the click so no browser blocks it, and the body goes to the
      // clipboard for the reader to paste; the done state links it again.
      if (blankIssue) window.open(blankIssue, "_blank", "noopener,noreferrer");
      setSent((await copyToClipboard(body)) ? "copied" : "failed");
    }
  }

  return (
    <Sheet open onOpenChange={(next) => { if (!next) fallbackStore.open(null); }}>
      <SheetContent side="right" className="zn-translate" initialFocus={input}>
        <span className="zn-kicker">
          {t("translate.kicker", { id: entry.source.id, position, total: list.length })}
        </span>
        <SheetTitle className="zn-translate__title">{title}</SheetTitle>
        <SheetDescription className="sr-only">{t("translate.description")}</SheetDescription>
        {sent === "failed" && (
          <p role="alert" className="zn-caption zn-translate__error">{t("translate.copyFailed")}</p>
        )}
        {sent && sent !== "failed" ? (
          <div role="status" className="zn-translate__done">
            <span className="zn-label zn-translate__thanks"><Check size={16} />{t(sent === "opened" ? "translate.thanks" : "translate.copied")}</span>
            <span className="zn-caption zn-muted">{t("translate.after")}</span>
            <div className="zn-translate__actions">
              {sent === "copied" && blankIssue && (
                <Button asChild size="sm">
                  <a href={blankIssue} target="_blank" rel="noopener noreferrer">{t("translate.openBlank")}</a>
                </Button>
              )}
              {list.length > 1 && (
                <Button variant="outline" size="sm" onClick={() => fallbackStore.open(fallbackStore.next(open))}>
                  {t("translate.nextAfterSend")}
                </Button>
              )}
              <Button asChild variant="link" size="sm">
                <Link to={localeTo("/contribute?mode=translation", lang)} onClick={() => fallbackStore.open(null)}>
                  {t("translate.everything")}
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="zn-translate__source">
              <span className="zn-kicker">{t("translate.french")}</span>
              <p lang="fr" className="zn-translate__text">{show(entry.fr)}</p>
            </div>
            {entry.en !== undefined && (
              <div className="zn-translate__source">
                <span className="zn-kicker">{t(entry.from === DEFAULT_LANGUAGE ? "translate.englishPlain" : "translate.englishShown")}</span>
                <p lang="en" className="zn-translate__text zn-translate__text--shown">{show(entry.en)}</p>
              </div>
            )}
            <div className="zn-translate__field">
              <label htmlFor="zn-translate-input" className="zn-label" lang={lang}>{label}</label>
              <textarea
                ref={input}
                id="zn-translate-input"
                lang={lang}
                className="zn-translate__input"
                rows={Math.min(10, Math.max(2, Math.ceil(show(entry.fr).length / 60)))}
                value={draft}
                placeholder={t("translate.placeholder")}
                aria-describedby="zn-translate-hint"
                onChange={(event) => setDrafts({ ...drafts, [draftKey]: event.target.value })}
              />
              <span id="zn-translate-hint" className="zn-caption zn-muted">
                {t(Array.isArray(entry.fr) ? "translate.hintList" : "translate.hint")}
              </span>
            </div>
            <p className="zn-caption zn-muted zn-translate__legal">{t("translate.legal")}</p>
            <div className="zn-translate__actions">
              <Button onClick={send} disabled={!draft.trim()}>
                {t("translate.send")}<ArrowRight size={16} />
              </Button>
              {list.length > 1 && (
                <Button variant="ghost" onClick={() => fallbackStore.open(fallbackStore.next(open))}>
                  {t("translate.next")}
                </Button>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
