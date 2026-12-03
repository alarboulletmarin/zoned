import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, X } from "@/components/icons";
import { NativeDialog } from "@/components/ui/native-dialog";
import { formatCoverage, languageCoverage, type SupportedLanguage } from "@/i18n/languages";
import { languageList } from "@/i18n/language-picker";
import { localeTo } from "@/lib/seo/locale-to";

/** Mounted only while open so each visit starts with an empty search. */
export function LanguageList({ current, onChoose, onClose }: {
  current: SupportedLanguage;
  onChoose: (code: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation("common");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const search = useRef<HTMLInputElement>(null);
  const id = useId();
  const entries = languageList(current, current, query);
  const choose = (code: string) => { onChoose(code); onClose(); };
  // Keyboard moves only: following the pointer would make the list creep under it.
  const move = (step: number) => {
    if (!entries.length) return;
    const next = (active + step + entries.length) % entries.length;
    setActive(next);
    document.getElementById(`${id}-${entries[next].code}`)?.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Enter and the arrows belong to the input method while it composes (Japanese, Chinese).
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      // A search field would spend the first Escape on clearing itself.
      event.preventDefault();
      onClose();
    } else if (["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter" && entries[active]) {
      event.preventDefault();
      choose(entries[active].code);
    }
  };

  return (
    <NativeDialog className="zn-dialog zn-language-list" onDismiss={onClose} initialFocus={search} aria-labelledby={`${id}-title`}>
      <h2 className="zn-dialog__title" id={`${id}-title`}>{t("language.all")}</h2>
      <button type="button" className="zn-dialog__close" onClick={onClose} aria-label={t("actions.close")}><X aria-hidden /></button>
      <input
        ref={search}
        className="zn-language-list__search"
        type="search"
        role="combobox"
        aria-label={t("language.search")}
        placeholder={t("language.search")}
        aria-autocomplete="list"
        aria-expanded="true"
        aria-controls={`${id}-options`}
        aria-activedescendant={entries[active] ? `${id}-${entries[active].code}` : undefined}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          document.getElementById(`${id}-options`)?.scrollTo({ top: 0 });
        }}
        onKeyDown={onKeyDown}
      />
      <div className="zn-language-list__options" id={`${id}-options`} role="listbox" aria-label={t("language.title")}>
        {entries.map(({ code, label, translated }, index) => {
          const coverage = languageCoverage(code)?.overall;
          return (
            <button
              key={code}
              type="button"
              role="option"
              aria-selected={code === current}
              id={`${id}-${code}`}
              tabIndex={-1}
              data-active={index === active || undefined}
              className="zn-language-list__option"
              onClick={() => choose(code)}
              onPointerMove={() => setActive(index)}
            >
              <span className="zn-language-list__names">
                <b><bdi lang={code}>{label}</bdi></b>
                <span>{translated}</span>
              </span>
              {coverage !== undefined && <span className="zn-language-list__pct" data-partial={coverage < 100 || undefined}>{formatCoverage(coverage, current)}</span>}
              {code === current && <Check className="zn-language-list__check" aria-hidden />}
            </button>
          );
        })}
      </div>
      <p className="zn-muted zn-language-list__empty" role="status">{!entries.length && t("language.noResults")}</p>
      <Link to={localeTo("/contribute?mode=translation", current)} onClick={onClose}>{t("language.help")}</Link>
    </NativeDialog>
  );
}
