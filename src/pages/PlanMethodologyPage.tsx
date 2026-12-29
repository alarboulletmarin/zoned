import { PageLine } from "@/components/layout/PageLine";
import { useLanguage } from "@/lib/i18n-utils";
import { localeTo } from "@/lib/seo/locale-to";
import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { useLocalize, LocalText } from "@/components/domain/translate";
import { Link } from "react-router-dom";
import { ArrowRight } from "@/components/icons";
import { SEOHead } from "@/components/seo";
import { Section } from "@/components/editorial/Section";
import { PLAN_PRINCIPLES } from "@/data/plan-methodology";

export function PlanMethodologyPage() {
  const lang = useLanguage();
  const { t } = useTranslation("common");
  const localize = useLocalize();

  return (
    <>
      <SEOHead
        title={t("content:planMethodology.title")}
        description={t("content:planMethodology.seoDescription")}
        canonical="/plans/methodology"
        jsonLd={{
          "@type": "WebPage",
          name: t("content:planMethodology.title"),
          url: "https://zoned.run/plans/methodology",
          description: t("content:planMethodology.seoDescription"),
        }}
      />

      <div className="zn-sheetpage">
        <header className="zn-sheetpage__head">
          <PageLine />
          <h1 className="zn-display" data-level="2">
            {t("content:planMethodology.heading")}
          </h1>
          <p className="zn-body zn-body--lead">{t("content:planMethodology.intro")}</p>
        </header>

        {/* <details>: the keyboard path and the state for nothing. */}
        <section>
          {PLAN_PRINCIPLES.map((principle) => {
            const title = localize.text(principle, "title");
            const summary = localize.text(principle, "summary");
            // The title and the summary sit in the <summary>, where a second
            // button would nest one control in another: their marks open the body.
            const marks = title.mark || summary.mark
              ? <>{title.mark}{summary.mark}</>
              : null;
            return (
            <Section
              key={principle.id}
              id={principle.id}
              collapsible
              as="h3"
              title={title.lang ? <span lang={title.lang}>{title.value}</span> : title.value}
              // Plain text: the description sits inside the <summary>, and a
              // glossary link there nested a control in a control.
              description={
                summary.lang ? <span lang={summary.lang}>{summary.value}</span> : summary.value
              }
            >
              <div
                className="zn-stack zn-measure"
                style={{ "--gap": "var(--sp-11)" } as CSSProperties}
              >
                {marks}
                <ul className="zn-prose__list">
                  {principle.rules.map((rule, ruleIndex) => (
                    <li key={ruleIndex} className="zn-body zn-body--sm zn-muted">
                      <LocalText of={rule} field="text" />
                    </li>
                  ))}
                </ul>

                {principle.references && principle.references.length > 0 && (
                  <div
                    className="zn-stack"
                    style={{ "--gap": "var(--sp-3)" } as CSSProperties}
                  >
                    <span className="zn-kicker">
                      {t("content:planMethodology.sources")}
                    </span>
                    <ul
                      className="zn-stack"
                      style={
                        {
                          "--gap": "var(--sp-1)",
                          listStyle: "none",
                          margin: 0,
                          padding: 0,
                        } as CSSProperties
                      }
                    >
                      {principle.references.map((ref, refIndex) => (
                        <li key={refIndex} className="zn-source">
                          {ref.author} ({ref.year}).{" "}
                          {ref.doi ? (
                            <a href={`https://doi.org/${ref.doi}`} target="_blank" rel="noopener noreferrer">
                              {ref.title}
                            </a>
                          ) : (
                            ref.title
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {principle.relatedArticle && (
                  <Link
                    to={localeTo(`/learn/${principle.relatedArticle}`, lang)}
                    className="zn-prose__link zn-guide__extlink"
                  >
                    {t("content:planMethodology.learnMore")}
                    <ArrowRight />
                  </Link>
                )}
              </div>
            </Section>
            );
          })}
        </section>

        <p className="zn-body zn-sheetpage__block">
          {t("content:planMethodology.aiText")}{" "}
          <Link to="/agents" className="zn-prose__link">
            {t("content:planMethodology.aiLink")}
          </Link>
        </p>
      </div>
    </>
  );
}
