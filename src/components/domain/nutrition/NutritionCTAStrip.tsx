import { useLanguage } from "@/lib/i18n-utils";
import { localeTo } from "@/lib/seo/locale-to";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
} from "@/components/icons";
import { CalculatorIcon, GlossaryIcon, ArticleIcon, FinishIcon } from "@/components/domain/ConceptIcon";
import type { IconProps } from "@/components/icons";

interface CtaItem {
  to: string;
  Icon: React.ComponentType<IconProps>;
  titleKey: string;
  subtitleKey: string;
}

const CTAS: CtaItem[] = [
  { to: "/guides/nutrition", Icon: CalculatorIcon, titleKey: "hub.ctaStrip.guide.title", subtitleKey: "hub.ctaStrip.guide.subtitle" },
  { to: "/glossary", Icon: GlossaryIcon, titleKey: "hub.ctaStrip.glossary.title", subtitleKey: "hub.ctaStrip.glossary.subtitle" },
  { to: "/learn/nutrition", Icon: ArticleIcon, titleKey: "hub.ctaStrip.article.title", subtitleKey: "hub.ctaStrip.article.subtitle" },
  { to: "/race-simulator", Icon: FinishIcon, titleKey: "hub.ctaStrip.simulator.title", subtitleKey: "hub.ctaStrip.simulator.subtitle" },
];

export function NutritionCTAStrip() {
  const lang = useLanguage();
  const { t } = useTranslation("nutrition");

  return (
    <section
      aria-labelledby="cta-strip-heading"
      className="zn-stack"
      style={{ "--gap": "var(--sp-11)" } as React.CSSProperties}
    >
      <h2 id="cta-strip-heading" className="zn-title" data-level="2">
        {t("hub.ctaStrip.heading")}
      </h2>
      <div
        className="zn-grid"
        style={{ "--cols": 4, "--cols-md": 2 } as React.CSSProperties}
      >
        {CTAS.map(({ to, Icon, titleKey, subtitleKey }) => (
          <Link key={to} to={/^\/(?:glossary|learn)(?:[/?#]|$)/.test(to) ? localeTo(to, lang) : to} className="zn-nut-cta">
            <div className="zn-nut-cta__head">
              <Icon aria-hidden="true" />
              <ArrowRight className="zn-nut-cta__arrow" aria-hidden="true" />
            </div>
            <div>
              <p className="zn-nut-cta__title">{t(titleKey)}</p>
              <p className="zn-nut-cta__sub">{t(subtitleKey)}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
