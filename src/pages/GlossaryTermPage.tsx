import { PageLine } from "@/components/layout/PageLine";
import { localeTo } from "@/lib/seo/locale-to";
import { useLanguage, usePickLang } from "@/lib/i18n-utils";
// src/pages/GlossaryTermPage.tsx
// Detail page for a single glossary term

import { useEffect, useState } from "react";
import { useParams, Link, Navigate, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Book, Search, ArrowLeft } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { SEOHead } from "@/components/seo";
import { GlossaryDetail } from "@/components/domain/GlossaryDetail";
import { useGlossaryTerm } from "@/hooks/useGlossary";
import { RelatedContent } from "@/components/domain/RelatedContent";

export function GlossaryTermPage() {
  const lang = useLanguage();
  const pickLang = usePickLang();
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation("glossary");
  const navigate = useNavigate();

  // history.length n'existe pas au prerendu. Le bouton arrive apres.
  const [canGoBack, setCanGoBack] = useState(false);
  useEffect(() => {
    setCanGoBack(window.history.length > 1);
  }, []);

  const { term, isLoading } = useGlossaryTerm(id);

  if (id === "lactate-threshold") {
    return <Navigate to={localeTo("/glossary/seuil-lactique", lang)} replace />;
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="zn-ref__head">
        <Spinner size={22} label={t("status.loading", { ns: "common" })} />
      </div>
    );
  }

  if (!term) {
    return (
      <div className="zn-ref__head">
        <EmptyState
          variant="no-results"
          icon={Search}
          title={t("termNotFound")}
          description={t("termNotFoundDescription")}
          action={
            <Button variant="outline" asChild>
              <Link to={localeTo("/glossary", lang)}>{t("backToGlossary")}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const acronym = pickLang(term, "acronym");
  const termName = acronym || pickLang(term, "term") || term.term;
  const fullDefinition = (pickLang(term, "fullDefinition") || term.fullDefinition);
  // The full definition, cut at 155: the short one is a tooltip line of a
  // dozen words, too thin for a search snippet. Same rule as generate-route-meta.
  const flatDefinition = fullDefinition.replace(/\s+/g, " ").trim();
  const truncatedDefinition =
    flatDefinition.length > 155 ? `${flatDefinition.slice(0, 154).trimEnd()}…` : flatDefinition;

  return (
    <>
      <SEOHead
        title={t("seoTermTitle", { term: termName })}
        description={truncatedDefinition}
        canonical={`/glossary/${id}`}
        jsonLd={[
          {
            "@type": "DefinedTerm",
            name: termName,
            description: fullDefinition,
            url: `https://zoned.run/glossary/${id}`,
            ...(acronym && { termCode: acronym }),
            inDefinedTermSet: {
              "@type": "DefinedTermSet",
              name: t("seoDefinedTermSetName"),
              url: "https://zoned.run/glossary",
            },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("nav.home", { ns: "common" }), item: "https://zoned.run/" },
              { "@type": "ListItem", position: 2, name: t("title"), item: "https://zoned.run/glossary" },
              { "@type": "ListItem", position: 3, name: termName },
            ],
          },
        ]}
      />
      <div className="zn-ref zn-ref--term">
        {/* 1, the way out. GlossaryDetail prints the term's own title, so
            this band carries nothing else. */}
        <PageLine>
          {canGoBack && (
            <button
              type="button"
              className="zn-back"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft />
              {t("back")}
            </button>
          )}
          <Link to={localeTo("/glossary", lang)} className="zn-back">
            <Book />
            {t("backToGlossary")}
          </Link>
        </PageLine>

        {/* 2, the term itself, in a reading column */}
        <div className="zn-ref__column">
          <GlossaryDetail term={term} />
        </div>

        {/* 3, where to go next, on its own rule */}
        <section className="zn-ref__section">
          <div className="zn-ref__column">
            <RelatedContent source={{ type: "glossary", id: term.id }} />
          </div>
        </section>
      </div>
    </>
  );
}

export default GlossaryTermPage;
