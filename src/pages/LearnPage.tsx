import { PageLine } from "@/components/layout/PageLine";
import { useTranslation } from "react-i18next";
import { SEOHead } from "@/components/seo";
import { HubNav, navSection } from "@/components/layout";
import { SheetList, SheetRow } from "@/components/domain/article/SheetList";
import { articleCategories, getArticleMetaByCategory } from "@/data/articles";

/** The sheets, by theme. The answer is already in the row. */
export function LearnPage() {
  const { t } = useTranslation(["content", "common", "guides"]);

  return (
    <>
      <SEOHead
        title={t("content:learn.title")}
        description={t("content:learn.description")}
        canonical="/learn"
        jsonLd={[
          {
            "@type": "CollectionPage",
            name: t("content:learn.title"),
            description: t("content:learn.description"),
            url: "https://zoned.run/learn",
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: t("content:article.home"),
                item: "https://zoned.run/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: t("content:learn.title"),
              },
            ],
          },
        ]}
      />

      <div className="zn-sheetpage">
        <header className="zn-sheetpage__head">
          <PageLine />
          <h1 className="zn-display" data-level="2">
            {t("common:nav.understand")}
          </h1>
          {/* Les pages de Comprendre, sous 1024px. */}
          <HubNav section={navSection("understand")} />
          <p className="zn-body zn-body--lead">{t("content:learn.lede")}</p>
        </header>

        {articleCategories.filter((category) => category !== "nutrition").map((category) => (
          <section key={category} className="zn-sheetpage__block" aria-labelledby={`learn-${category}`}>
            <h2 id={`learn-${category}`} className="zn-title" data-level="2">
              {t(`content:learn.categories.${category}`)}
            </h2>
            <SheetList articles={getArticleMetaByCategory(category)} />
          </section>
        ))}

        {/* Its sheets are on its own page, under the calculator. */}
        <section className="zn-sheetpage__block" aria-labelledby="learn-nutrition">
          <h2 id="learn-nutrition" className="zn-title" data-level="2">
            {t("content:learn.categories.nutrition")}
          </h2>
          <ul className="zn-sheetlist">
            <SheetRow to="/nutrition" title={t("guides:nutrition.pageTitle")}>
              {t("guides:nutrition.description")}
            </SheetRow>
          </ul>
        </section>
      </div>
    </>
  );
}
