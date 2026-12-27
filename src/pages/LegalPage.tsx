import { PageLine } from "@/components/layout/PageLine";
import { Trans, useTranslation } from "react-i18next";
import { SEOHead } from "@/components/seo";
import { CODE_LICENSE, CONTENT_LICENSE } from "@/lib/agentApi/constants";

export function LegalPage() {
  const { t } = useTranslation("content");
  return (
    <div className="zn-legal">
      <SEOHead title={t("legal.title")} description={t("legal.description")} canonical="/legal" />
      <section className="zn-section zn-stack">
        <PageLine />
        <h1 className="zn-display" data-level="2">{t("legal.title")}</h1>
        <p className="zn-body zn-measure">{t("legal.publisher")}</p>
        <h2 className="zn-title" data-level="3">{t("legal.host")}</h2>
        <p className="zn-body zn-measure">
          <a className="zn-inline-link" href="https://vercel.com/legal/dpa">Vercel Inc.</a>
          <br />440 N Barranca Ave #4133<br />Covina, CA 91723, {t("legal.country")}
        </p>
      </section>
      <section className="zn-section zn-stack">
        <h2 className="zn-title" data-level="3">{t("legal.reuse")}</h2>
        <p className="zn-body zn-measure">
          <Trans t={t} i18nKey="legal.code" components={{ terms: <a className="zn-inline-link" href={CODE_LICENSE.url} /> }} />
        </p>
        <p className="zn-body zn-measure">
          <Trans t={t} i18nKey="legal.workouts" values={{ credit: CONTENT_LICENSE.attribution }}
            components={{ terms: <a className="zn-inline-link" href={CONTENT_LICENSE.url} /> }} />
        </p>
        <p className="zn-body zn-measure">
          <Trans t={t} i18nKey="legal.thirdParty" components={{ notices: <a className="zn-inline-link" href="/licenses.txt" /> }} />
        </p>
      </section>
    </div>
  );
}
