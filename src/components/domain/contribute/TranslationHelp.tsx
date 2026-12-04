import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, ExternalLink } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  COVERAGE_AREAS, DEFAULT_LANGUAGE, LANGUAGE_CODES, LANGUAGES, formatCoverage, isOptional, languageCoverage,
  type Coverage, type LanguageRegistry,
} from "@/i18n/languages";
import { GITHUB_REPO_URL, buildGithubIssueUrl } from "@/lib/issueBuilder";
import { useLanguage } from "@/lib/i18n-utils";

const REGISTRY = LANGUAGES as LanguageRegistry;
const REVIEW_URL = `${GITHUB_REPO_URL}/issues?q=is%3Aissue+is%3Aopen+label%3Ai18n`;
// The translation pull request template (.github/PULL_REQUEST_TEMPLATE/translation.md).
const PULL_URL = `${GITHUB_REPO_URL}/compare/develop...?template=translation.md`;

/** /contribute, A translation: where each language stands, what is missing,
 *  the rules, the three ways to help and who already did. */
export function TranslationHelp() {
  const { t } = useTranslation(["contribute", "common"]);
  const lang = useLanguage();
  const languages = LANGUAGE_CODES.map((code) => ({ code, label: REGISTRY[code]?.label ?? code, coverage: languageCoverage(code) }));
  const optional = languages.filter(({ code }) => isOptional(code));
  // A complete language has nothing left to download or list area by area.
  const missingAreas = (coverage: Coverage | undefined) => COVERAGE_AREAS.filter((area) => coverage && coverage[area] < 100);
  const partial = optional.filter(({ coverage }) => missingAreas(coverage).length);
  // The batch link points at the reader's language when it is partial, else the first partial one,
  // and at its first area with something missing.
  const [selection, setSelection] = useState<{ code: string; language: string }>();
  const batch = partial.find(({ code }) => selection?.language === lang && code === selection.code)
    ?? partial.find(({ code }) => code === lang) ?? partial[0];
  const batchArea = batch && missingAreas(batch.coverage)[0];
  const proposeUrl = buildGithubIssueUrl("new_language", "[i18n] New language: ", "");
  const thanks = optional.filter(({ code }) => REGISTRY[code]?.translators?.length);

  return (
    <div className="zn-contrib-tr">
      <section className="zn-contrib-tr__block" aria-labelledby="tr-progress">
        <h2 id="tr-progress" className="zn-title" data-level="3">{t("translation.progressTitle")}</h2>
        <p className="zn-caption zn-muted">{t("translation.progressHint")}</p>
        <ul className="zn-contrib-tr__langs">
          {languages.map(({ code, label, coverage }) => {
            const overall = coverage?.overall ?? 0;
            return (
              <li key={code} className="zn-contrib-tr__lang">
                <span className="zn-contrib-tr__identity">
                  <span className="zn-contrib-tr__name" lang={code}>{label}</span>
                  <span className="zn-contrib-tr__caption">
                    {t(code === DEFAULT_LANGUAGE ? "common:language.source" : overall >= 100 ? "common:language.complete" : "common:language.partial")}
                  </span>
                </span>
                <span className="zn-contrib-tr__bar" aria-hidden style={{ "--coverage": `${overall}%` } as CSSProperties} />
                <span className="zn-contrib-tr__pct">{formatCoverage(overall, lang)}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {batch?.coverage && (
        <section className="zn-contrib-tr__block" aria-labelledby="tr-areas">
          <h2 id="tr-areas" className="zn-title" data-level="3">
            {t("translation.areasTitle", { language: batch.label })}
          </h2>
          {partial.length > 1 && (
            <div className="zn-contrib-field">
              <label className="zn-contrib-field__label" htmlFor="tr-language">{t("translation.areaLanguage")}</label>
              <select id="tr-language" className="zn-contrib-input" value={batch.code}
                onChange={(event) => setSelection({ code: event.target.value, language: lang })}>
                {partial.map(({ code, label }) => <option key={code} value={code} lang={code}>{label}</option>)}
              </select>
            </div>
          )}
          <ul className="zn-contrib-tr__areas">
            {COVERAGE_AREAS.map((area) => (
              <li key={area} className="zn-contrib-tr__area">
                <span>{t(`common:settingsPage.languageAreas.${area}`)}</span>
                <span className="zn-contrib-tr__pct">{formatCoverage(batch.coverage![area], lang)}</span>
                {batch.coverage![area] >= 100 ? (
                  <span className="zn-caption zn-muted">{t("translation.complete")}</span>
                ) : (
                  <a className="zn-contrib-tr__link" href={`/i18n/missing/${batch.code}/${area}.json`} download>
                    {t("translation.missing")}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="zn-contrib-tr__block" aria-labelledby="tr-ways">
        <h2 id="tr-ways" className="zn-title" data-level="3">{t("translation.waysTitle")}</h2>
        <ol className="zn-contrib-tr__ways">
          <li className="zn-contrib-tr__way">
            <span className="zn-mono zn-faint">01</span>
            <span className="zn-label">{t("translation.ways.passage.title")}</span>
            <span className="zn-caption zn-muted">{t("translation.ways.passage.text")}</span>
            <Button asChild variant="link" size="sm">
              <Link to="/library">{t("translation.ways.passage.link")}<ArrowRight size={14} /></Link>
            </Button>
          </li>
          <li className="zn-contrib-tr__way">
            <span className="zn-mono zn-faint">02</span>
            <span className="zn-label">{t("translation.ways.batch.title")}</span>
            <span className="zn-caption zn-muted">
              {t("translation.ways.batch.text")}{" "}
              <a className="zn-contrib-tr__link" href={PULL_URL} target="_blank" rel="noopener noreferrer">{t("translation.ways.batch.pull")}</a>
            </span>
            {batch && (
              <Button asChild variant="link" size="sm">
                <a href={`/i18n/missing/${batch.code}/${batchArea}.json`} download>{t("translation.ways.batch.link", { language: batch.label })}</a>
              </Button>
            )}
          </li>
          <li className="zn-contrib-tr__way">
            <span className="zn-mono zn-faint">03</span>
            <span className="zn-label">{t("translation.ways.review.title")}</span>
            <span className="zn-caption zn-muted">{t("translation.ways.review.text")}</span>
            <Button asChild variant="link" size="sm">
              <a href={REVIEW_URL} target="_blank" rel="noopener noreferrer">{t("translation.ways.review.link")}<ExternalLink size={14} /></a>
            </Button>
          </li>
        </ol>
      </section>

      <section className="zn-contrib-tr__block zn-contrib-tr__propose" aria-labelledby="tr-propose">
        <div className="zn-contrib-tr__propose-copy">
          <h2 id="tr-propose" className="zn-title" data-level="4">{t("translation.proposeTitle")}</h2>
          <p className="zn-caption zn-muted">{t("translation.proposeText")}</p>
        </div>
        {proposeUrl && (
          <Button asChild variant="outline" size="sm">
            <a href={proposeUrl} target="_blank" rel="noopener noreferrer">
              {t("translation.proposeButton")}<ExternalLink size={14} />
            </a>
          </Button>
        )}
      </section>

      <section className="zn-contrib-tr__block" aria-labelledby="tr-rules">
        <h2 id="tr-rules" className="zn-title" data-level="3">{t("translation.rulesTitle")}</h2>
        <ul className="zn-prose__list">
          {(["source", "variables", "complete", "license"] as const).map((rule) => (
            <li key={rule} className="zn-body zn-body--sm">{t(`translation.rules.${rule}`)}</li>
          ))}
        </ul>
      </section>

      {optional.filter(({ code }) => REGISTRY[code]?.review?.length).map(({ code, label }) => (
        <section key={code} className="zn-contrib-tr__block" aria-labelledby={`tr-review-${code}`}>
          <h2 id={`tr-review-${code}`} className="zn-title" data-level="3">
            {t("translation.nativeReview.title", { language: label })}
          </h2>
          <p className="zn-caption zn-muted">{t("translation.nativeReview.hint")}</p>
          <ul className="zn-prose__list">
            {REGISTRY[code]!.review!.map((point) => (
              <li key={point} className="zn-body zn-body--sm">{t(`translation.nativeReview.${code}.${point}`)}</li>
            ))}
          </ul>
        </section>
      ))}

      {thanks.length > 0 && (
        <section className="zn-contrib-tr__block" aria-labelledby="tr-thanks">
          <h2 id="tr-thanks" className="zn-title" data-level="4">{t("translation.thanksTitle")}</h2>
          <ul className="zn-contrib-tr__thanks">
            {thanks.map(({ code, label }) => (
              <li key={code} className="zn-body zn-body--sm">
                <span lang={code}>{label}</span>{t("translation.thanksBy")}
                {REGISTRY[code]!.translators!.map((login, index) => (
                  <span key={login}>
                    {index > 0 && ", "}
                    <a className="zn-contrib-tr__link" href={`https://github.com/${login}`} target="_blank" rel="noopener noreferrer">{login}</a>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
