// src/components/domain/GlossaryCard.tsx
// Card component displaying a glossary term in the list

import { memo } from "react";
import { Link } from "react-router-dom";

import { useLanguage, usePickLang } from "@/lib/i18n-utils";
import { useFallbackLang } from "@/components/domain/translate";
import { localeTo } from "@/lib/seo/locale-to";
import { ZoneBadge } from "./ZoneBadge";
import { cn } from "@/lib/utils";
import type { GlossaryTerm } from "@/data/glossary/types";
import { GlossaryLinkedText } from "@/components/domain/GlossaryLinkedText";

interface GlossaryCardProps {
  term: GlossaryTerm;
  className?: string;
}

/**
 * Card component displaying a glossary term
 * Memoized to prevent unnecessary re-renders during scroll
 */
export const GlossaryCard = memo(function GlossaryCard({
  term,
  className,
}: GlossaryCardProps) {
  const pickLang = usePickLang();
  const lang = useLanguage();
  const fallbackLang = useFallbackLang();

  // Get localized content
  const displayTerm = (pickLang(term, "term") || term.term);
  const shortDef = (pickLang(term, "shortDefinition") || term.shortDefinition);

  return (
    <Link
      to={localeTo(`/glossary/${term.id}`, lang)}
      className={cn("zn-ecard", className)}
      data-size="compact"
    >
      <div
        className="zn-row zn-row--start"
        style={{ "--gap": "var(--sp-4)" } as React.CSSProperties}
      >
        <span className="zn-fill">
          {term.acronym && (
            <span className="zn-ecard__acronym">{term.acronym} </span>
          )}
          <span className="zn-ecard__title" lang={fallbackLang(term, "term")}>{displayTerm}</span>
        </span>
        {term.zone && <ZoneBadge zone={term.zone} size="sm" />}
      </div>

      <p className="zn-ecard__desc">
        <GlossaryLinkedText text={shortDef} lang={fallbackLang(term, "shortDefinition")} />
      </p>
    </Link>
  );
});

export default GlossaryCard;
