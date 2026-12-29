import { localeTo } from "@/lib/seo/locale-to";
import { useLanguage, usePickLang } from "@/lib/i18n-utils";
import { useLocalize, FallbackRow } from "@/components/domain/translate";
// src/components/domain/GlossaryDetail.tsx
// Full detail view for a glossary term

import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ExternalLink as ExternalLinkIcon, Link2 } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ZoneBadge } from "./ZoneBadge";
import { cn } from "@/lib/utils";
import type { GlossaryTerm } from "@/data/glossary/types";
import { useGlossaryCategoryInfo, useRelatedTerms } from "@/hooks/useGlossary";
import { GlossaryLinkedText } from "@/components/domain/GlossaryLinkedText";

interface GlossaryDetailProps {
  term: GlossaryTerm;
  className?: string;
}

const BLOCK_GAP = { "--gap": "var(--sp-6)" } as React.CSSProperties;

export function GlossaryDetail({ term, className }: GlossaryDetailProps) {
  const lang = useLanguage();
  const pickLang = usePickLang();
  const localize = useLocalize();
  const { t } = useTranslation("glossary");
  const category = useGlossaryCategoryInfo(term.category);
  const { terms: relatedTerms } = useRelatedTerms(term.id);

  // Get localized content
  const title = localize.text(term, "term", { badge: true });
  const definition = localize.text(term, "fullDefinition");
  const exampleText = localize.text(term, "example");
  const acronym = pickLang(term, "acronym");
  const formula = pickLang(term, "formula");
  const displayTerm = title.value || term.term;
  const fullDef = definition.value || term.fullDefinition;
  const example = exampleText.value || term.example;
  const categoryLabel = (pickLang(category, "label") || category?.label);

  return (
    <div
      className={cn("zn-stack", className)}
      style={{ "--gap": "var(--sp-13)" } as React.CSSProperties}
    >
      {/* Header */}
      <div className="zn-stack" style={BLOCK_GAP}>
        <FallbackRow mark={title.mark} below>
          <h1 className="zn-display" data-level="3">
            {acronym && acronym !== displayTerm && <span className="zn-accent">{acronym}</span>}
            {acronym && acronym !== displayTerm && ", "}
            {title.lang ? <span lang={title.lang}>{displayTerm}</span> : displayTerm}
          </h1>
        </FallbackRow>
        <div className="zn-cluster">
          <Badge variant="outline">{categoryLabel}</Badge>
          {term.zone && <ZoneBadge zone={term.zone} size="md" showLabel />}
        </div>
      </div>

      {/* Definition */}
      <p className="zn-body zn-body--lead">
        <GlossaryLinkedText text={fullDef} lang={definition.lang} after={definition.mark} />
      </p>

      {/* Formula */}
      {formula && (
        <div className="zn-gterm__formula zn-stack" style={BLOCK_GAP}>
          <span className="zn-kicker zn-kicker--inline">{t("formula")}</span>
          <code className="zn-gterm__code">{formula}</code>
        </div>
      )}

      {/* Example */}
      {example && (
        <div className="zn-gterm__example zn-stack" style={BLOCK_GAP}>
          <span className="zn-kicker zn-kicker--inline">{t("example")}</span>
          <p className="zn-body zn-body--sm">
            <GlossaryLinkedText text={example} lang={exampleText.lang} after={exampleText.mark} />
          </p>
        </div>
      )}

      {/* Related Terms */}
      {relatedTerms.length > 0 && (
        <div className="zn-stack" style={BLOCK_GAP}>
          <span className="zn-kicker">{t("relatedTerms")}</span>
          <div className="zn-cluster">
            {relatedTerms.map((related) => (
              <Button key={related.id} variant="outline" size="sm" asChild>
                <Link to={localeTo(`/glossary/${related.id}`, lang)}>
                  <Link2 />
                  {pickLang(related, "acronym") || pickLang(related, "term") || related.term}
                </Link>
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* External Links */}
      {term.externalLinks && term.externalLinks.length > 0 && (
        <div className="zn-stack" style={BLOCK_GAP}>
          <span className="zn-kicker">{t("learnMore")}</span>
          <div className="zn-stack" style={{ "--gap": "var(--sp-2)" } as React.CSSProperties}>
            {term.externalLinks.map((link, i) => (
              <a
                key={i}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="zn-gterm__link"
              >
                <ExternalLinkIcon />
                <span>{pickLang(link, "label") || link.label}</span>
                {link.author && <span className="zn-faint">({link.author})</span>}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default GlossaryDetail;
