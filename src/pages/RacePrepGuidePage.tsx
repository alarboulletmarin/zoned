import { PageLine } from "@/components/layout/PageLine";
import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowLeft, Check } from "@/components/icons";
import { SEOHead } from "@/components/seo";
import { SheetBars } from "@/components/domain/article/SheetBars";
import { SheetRow } from "@/components/domain/article/SheetList";
import { LocalText } from "@/components/domain/translate";
import { getArticleMetaBySlug } from "@/data/articles";
import { racePrepSections, recoveryTimelines } from "@/data/guides/race-prep";
import type { ContentBlock } from "@/data/guides/race-prep";

const STORAGE_KEY = "zoned-racechecklist";

export function RacePrepGuidePage() {
  const { t } = useTranslation("guides");

  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      // Unreadable checklist state: every box starts unchecked, nothing else
      // depends on it.
      return {};
    }
  });

  const toggleCheck = useCallback((key: string) => {
    setChecked((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
  }, []);

  function renderBlock(block: ContentBlock, blockIdx: number) {
    if (block.type === "paragraph") {
      return <p key={blockIdx} className="zn-prose__p"><LocalText of={block} field="text" /></p>;
    }
    if (block.type === "list") {
      return (
        <ul key={blockIdx} className="zn-prose__list">
          {block.items?.map((item, i) => (
            <li key={i}><LocalText of={item} field="text" /></li>
          ))}
        </ul>
      );
    }
    return (
      <figure key={blockIdx} className="zn-prose__figure">
        <figcaption><LocalText of={block} field="text" /></figcaption>
        <div className="zn-guide__checklist">
          {block.items?.map((item, i) => {
            const key = `${blockIdx}-${i}`;
            return (
              <label key={i} className="zn-guide__checkrow">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={!!checked[key]}
                  onClick={() => toggleCheck(key)}
                  className="zn-guide__check"
                >
                  <Check aria-hidden="true" />
                </button>
                <span className="zn-guide__checktext">
                  <LocalText of={item} field="text" />
                </span>
              </label>
            );
          })}
        </div>
      </figure>
    );
  }

  return (
    <>
      <SEOHead
        title={t("racePrep.title")}
        description={t("racePrep.seoDescription")}
        canonical="/guides/race-prep"
        jsonLd={[
          {
            "@type": "Article",
            name: t("racePrep.seoArticleName"),
            description: t("racePrep.seoArticleDescription"),
            url: "https://zoned.run/guides/race-prep",
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("home"), item: "https://zoned.run/" },
              { "@type": "ListItem", position: 2, name: "Guides", item: "https://zoned.run/guides" },
              { "@type": "ListItem", position: 3, name: t("racePrep.title") },
            ],
          },
        ]}
      />

      <div className="zn-sheetpage">
        <header className="zn-sheetpage__head">
          <PageLine>
            <Link to="/guides" className="zn-back">
              <ArrowLeft />
              {t("backToGuides")}
            </Link>
          </PageLine>
          <h1 className="zn-display" data-level="3">
            {t("racePrep.title")}
          </h1>
          <p className="zn-body zn-body--lead">{t("racePrep.subtitle")}</p>
        </header>

        {racePrepSections.map((section) => (
          <section key={section.id} className="zn-sheetpage__block" aria-labelledby={section.id}>
            <h2 id={section.id} className="zn-title" data-level="2">
              <LocalText of={section} field="title" />
            </h2>
            <div className="zn-prose">{section.content.map(renderBlock)}</div>
            {section.sheets && (
              <ul className="zn-sheetlist" aria-label={t("racePrep.more")}>
                {section.sheets.map((slug) => (
                  <SheetRow
                    key={slug}
                    to={`/learn/${slug}`}
                    title={<LocalText of={getArticleMetaBySlug(slug)!} field="title" />}
                  />
                ))}
              </ul>
            )}
          </section>
        ))}

        <div className="zn-sheetpage__block">
          <SheetBars
            title={t("racePrep.recoveryTimelines")}
            caption={t("racePrep.recoveryTimelinesDescription")}
            bars={recoveryTimelines.map((race) => ({
              label: <LocalText of={race} field="distance" />,
              value: race.totalDays,
              to: race.totalDays,
            }))}
          />
        </div>
      </div>
    </>
  );
}
