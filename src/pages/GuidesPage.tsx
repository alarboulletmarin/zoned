import { PageLine } from "@/components/layout/PageLine";
import { useTranslation } from "react-i18next";
import { SEOHead } from "@/components/seo";
import { SheetRow } from "@/components/domain/article/SheetList";

const GUIDES = [
  { key: "racePrep", href: "/guides/race-prep" },
  { key: "nutrition", href: "/nutrition" },
  { key: "warmup", href: "/guides/warmup" },
];

/** Three pages to use, not to read. */
export function GuidesPage() {
  const { t } = useTranslation("guides");

  return (
    <>
      <SEOHead
        title="Guides"
        description={t("guides.seoDescription")}
        canonical="/guides"
        jsonLd={[
          {
            "@type": "CollectionPage",
            name: "Guides",
            description: t("guides.seoCollectionDescription"),
            url: "https://zoned.run/guides",
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("home"), item: "https://zoned.run/" },
              { "@type": "ListItem", position: 2, name: "Guides" },
            ],
          },
        ]}
      />

      <div className="zn-sheetpage">
        <header className="zn-sheetpage__head">
          <PageLine />
          <h1 className="zn-display" data-level="2">
            {t("guides.heading")}
          </h1>
        </header>
        <ul className="zn-sheetlist">
          {GUIDES.map(({ key, href }) => (
            <SheetRow key={key} to={href} title={t(`${key}.title`)}>
              {t(`${key}.description`)}
            </SheetRow>
          ))}
        </ul>
      </div>
    </>
  );
}
