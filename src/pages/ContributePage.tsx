import type { CSSProperties } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SEOHead } from "@/components/seo";
import { Segmented } from "@/components/ui/segmented";
import { ContributeForm } from "@/components/domain/contribute/ContributeForm";
import { TranslationHelp } from "@/components/domain/contribute/TranslationHelp";

type Mode = "workout" | "translation";

export function ContributePage() {
  const { t } = useTranslation(["contribute", "common"]);
  // ?mode=translation is where the translate panel and the language menu send.
  const [searchParams, setSearchParams] = useSearchParams();
  const mode: Mode = searchParams.get("mode") === "translation" ? "translation" : "workout";
  const setMode = (next: Mode) => {
    const params = new URLSearchParams(searchParams);
    if (next === "translation") params.set("mode", next);
    else params.delete("mode");
    setSearchParams(params, { replace: true });
  };

  return (
    <>
      <SEOHead
        title={t("common:seo.contribute")}
        description={t("common:seo.contributeDesc")}
        canonical="/contribute"
        jsonLd={{
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("common:nav.home"), item: "https://zoned.run/" },
            { "@type": "ListItem", position: 2, name: t("common:seo.contribute") },
          ],
        }}
      />

      <div className="zn-contrib-page">
        <section className="zn-section">
          <div
            className="zn-stack"
            style={{ "--gap": "var(--sp-10)" } as CSSProperties}
          >
            <span className="zn-kicker">{t("kicker")}</span>
            <h1 className="zn-display" data-level="2">
              {t("title")}
            </h1>
            <p className="zn-body zn-body--lead zn-measure">
              {t(mode === "translation" ? "translation.subtitle" : "subtitle")}
            </p>
            <Segmented<Mode>
              className="zn-contrib-page__mode"
              label={t("translation.modeLabel")}
              value={mode}
              onChange={setMode}
              options={[
                { value: "workout", label: t("translation.modeWorkout") },
                { value: "translation", label: t("translation.modeTranslation") },
              ]}
            />
          </div>
        </section>

        <section className="zn-section">
          <div
            className="zn-measure"
            style={
              {
                "--measure": "var(--page-max-narrow)",
                marginInline: "auto",
              } as CSSProperties
            }
          >
            {mode === "translation" ? <TranslationHelp /> : <ContributeForm />}
          </div>
        </section>
      </div>
    </>
  );
}
