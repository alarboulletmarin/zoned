import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, X } from "@/components/icons";
import { GITHUB_URL } from "@/components/layout/navigation";
import { Button } from "@/components/ui/button";
import { useIdleAfterLoad } from "@/hooks/useIdleAfterLoad";
import { i18nReady } from "@/i18n";

const SEEN_KEY = "zoned-design-feedback-seen";

function seen() {
  try {
    return localStorage.getItem(SEEN_KEY) === "true";
  } catch {
    // Unreadable storage: the answer could not be kept, so never ask.
    return true;
  }
}

/**
 * The new design is open for discussion: a card in the corner says so, once.
 * It stays until it is answered or closed, then never comes back. `children`
 * is the install card, which waits its turn: one question at a time.
 *
 * Temporary: remove it, its `designFeedback` texts and its rule in
 * shell-misc.css when the discussion closes.
 */
export function DesignFeedbackPrompt({ children }: { children?: ReactNode }) {
  const { t } = useTranslation("common");
  const idle = useIdleAfterLoad();
  // null until storage has been read, so neither card flashes before the other.
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    if (idle) void i18nReady.then(() => setOpen(!seen()));
  }, [idle]);

  function close() {
    setOpen(false);
    try {
      localStorage.setItem(SEEN_KEY, "true");
    } catch {
      // Storage full: the card comes back on the next visit, nothing is lost.
    }
  }

  if (open === null) return null;
  if (!open) return children;

  return (
    <div className="zn-prompt zn-prompt--feedback">
      <span aria-hidden="true" className="zn-prompt__glyph">
        <Pencil />
      </span>
      <div className="zn-prompt__body">
        <p className="zn-prompt__title">{t("designFeedback.title")}</p>
        <p className="zn-prompt__text">{t("designFeedback.text")}</p>
        <div className="zn-prompt__actions">
          <Button size="sm" variant="outline" asChild>
            <a href={`${GITHUB_URL}/discussions/372`} target="_blank" rel="noopener noreferrer" onClick={close}>
              {t("designFeedback.action")}
            </a>
          </Button>
        </div>
      </div>
      <button type="button" onClick={close} aria-label={t("actions.close")} className="zn-prompt__dismiss">
        <X size={15} />
      </button>
    </div>
  );
}
