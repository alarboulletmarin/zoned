import { PageLine } from "@/components/layout/PageLine";
import { useTranslation } from "react-i18next";
import { SEOHead } from "@/components/seo";
import { SheetList } from "@/components/domain/article/SheetList";
import { FuelingCalculator } from "@/components/domain/FuelingCalculator";
import { getArticleMetaByCategory } from "@/data/articles";

/**
 * Eating and drinking, the one entry: the calculator, then the sheets. It
 * replaced a hub, a guide and an article that said the same thing three times.
 */
export function NutritionPage() {
  const { t } = useTranslation("guides");
  const sheets = getArticleMetaByCategory("nutrition");

  return (
    <>
      <SEOHead
        title={t("nutrition.pageTitle")}
        description={t("nutrition.seoDescription")}
        canonical="/nutrition"
        jsonLd={[
          {
            "@type": "CollectionPage",
            name: t("nutrition.pageTitle"),
            description: t("nutrition.seoDescription"),
            url: "https://zoned.run/nutrition",
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("home"), item: "https://zoned.run/" },
              { "@type": "ListItem", position: 2, name: t("nutrition.pageTitle") },
            ],
          },
        ]}
      />

      <div className="zn-sheetpage">
        <header className="zn-sheetpage__head">
          <PageLine />
          <h1 className="zn-display" data-level="2">
            {t("nutrition.pageTitle")}
          </h1>
          <p className="zn-body zn-body--lead">{t("nutrition.subtitle")}</p>
        </header>
        <FuelingCalculator />
        <div className="zn-sheetpage__block">
          <SheetList articles={sheets} />
        </div>
      </div>
    </>
  );
}
