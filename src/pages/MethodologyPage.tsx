import { PageLine } from "@/components/layout/PageLine";
import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { SEOHead } from "@/components/seo";
import { SheetText } from "@/components/domain/article/SheetText";
import { ZoneFigures } from "@/components/domain/ZoneFigures";

/** What the sessions rest on, written as a sheet. */
export function MethodologyPage() {
  const { t } = useTranslation("common");

  return (
    <>
      <SEOHead
        title={t("content:methodology.title")}
        description={t("content:methodology.seoDescription")}
        canonical="/methodology"
        jsonLd={[
          {
            "@type": "WebPage",
            name: t("content:methodology.title"),
            url: "https://zoned.run/methodology",
            description: t("content:methodology.seoDescription"),
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("content:article.home"), item: "https://zoned.run/" },
              { "@type": "ListItem", position: 2, name: t("content:methodology.title") },
            ],
          },
        ]}
      />

      <div className="zn-article">
        <section className="zn-stack zn-article__head" style={{ "--gap": "var(--sp-6)" } as CSSProperties}>
          <PageLine />
          <h1 className="zn-display zn-article__title" data-level="2">
            {t("content:methodology.heading")}
          </h1>
          <p className="zn-body zn-body--lead">{t("content:methodology.intro")}</p>
        </section>
        <div className="zn-article__body">
          <article className="zn-prose">
            <ZoneFigures label={t("content:methodology.figuresLabel")} />
            <SheetText content={t("content:methodology.body")} />
          </article>
        </div>
      </div>
    </>
  );
}
