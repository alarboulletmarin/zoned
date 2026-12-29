import { PageLine } from "@/components/layout/PageLine";
import { useEffect, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { SEOHead } from "@/components/seo";
import { Button } from "@/components/ui/button";
import { changelogVersions } from "@/data/changelog";
import { useWhatsNew } from "@/hooks/useWhatsNew";
import { groupChanges, installUpdate, usePendingUpdate } from "@/lib/pendingUpdate";
import { usePickLang } from "@/lib/i18n-utils";
import { LocalText } from "@/components/domain/translate";

/** How many releases the page opens with. The rest is one click away. */
const VISIBLE_RELEASES = 5;

export function ChangelogPage() {
  const { t, i18n } = useTranslation(["common", "content"]);
  const pickLang = usePickLang();
  const { markAsSeen, latestVersion } = useWhatsNew();
  const pending = usePendingUpdate();
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    markAsSeen();
  }, [markAsSeen]);

  const formatDate = (dateStr: string) =>
    new Intl.DateTimeFormat(i18n.language, {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(dateStr + "T00:00:00"));

  // 37 releases is a long page and most of it is history. The recent ones are
  // what a returning user came for; the rest is named and counted, not hidden.
  const installed = showAll
    ? changelogVersions
    : changelogVersions.slice(0, VISIBLE_RELEASES);
  const hidden = changelogVersions.length - installed.length;
  // A waiting version leads the list, read from the deployment (lib/pendingUpdate.ts).
  const waiting = pending.ready ? pending.releases : [];
  const releases = [...waiting, ...installed];
  const status = (version: string, date: string) =>
    waiting.some((r) => r.version === version)
      ? t("content:changelogPage.readyToInstall")
      : version === latestVersion
        ? t("content:changelogPage.installedOn", { date: formatDate(date) })
        : formatDate(date);

  return (
    <>
      <SEOHead
        title={t("content:changelog.title")}
        description={t("content:changelog.subtitle")}
        canonical="/changelog"
        jsonLd={{
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("content:article.home"), item: "https://zoned.run/" },
            { "@type": "ListItem", position: 2, name: t("content:changelog.title") },
          ],
        }}
      />

      <div className="zn-log">
        <section className="zn-section">
          <div
            className="zn-stack"
            style={{ "--gap": "var(--sp-6)" } as CSSProperties}
          >
            <PageLine>
              <span className="zn-kicker">
                {t("content:changelogPage.releases", {
                  n: changelogVersions.length,
                })}
              </span>
            </PageLine>
            <h1 className="zn-display" data-level="2">
              {t("content:changelog.title")}
            </h1>
            <p className="zn-body zn-body--lead zn-measure">
              {t("content:changelog.subtitle")}
            </p>
          </div>
        </section>

        {pending.ready ? (
          <section className="zn-section">
            <div className="zn-log__ready" role="status">
              <div className="zn-stack" style={{ "--gap": "var(--sp-3)" } as CSSProperties}>
                <p className="zn-log__ready-title">
                  {waiting[0]
                    ? t("content:changelogPage.readyTitle", { version: waiting[0].version })
                    : t("common:pwa.updateTitle")}
                </p>
                <p className="zn-body zn-body--sm zn-muted">{t("content:changelogPage.readyText")}</p>
              </div>
              <Button onClick={installUpdate} disabled={pending.installing} aria-busy={pending.installing}>
                {pending.installing ? t("common:pwa.updating") : t("common:pwa.update")}
              </Button>
            </div>
          </section>
        ) : null}

        {releases.map((version) => {
          const groups = groupChanges(version.changes);

          return (
            <section
              key={version.version}
              className="zn-section zn-split"
              style={
                {
                  "--split": "200px 1fr",
                  "--gap": "var(--sp-15)",
                } as CSSProperties
              }
              aria-labelledby={`release-${version.version}`}
            >
              <div
                className="zn-stack"
                style={{ "--gap": "var(--sp-3)" } as CSSProperties}
              >
                <h2 id={`release-${version.version}`} className="zn-log__version">
                  v{version.version}
                </h2>
                <span className="zn-caption zn-faint">
                  {status(version.version, version.date)}
                </span>
              </div>

              <div
                className="zn-stack"
                style={{ "--gap": "var(--sp-11)" } as CSSProperties}
              >
                {groups.map(([type, items]) => (
                  <div
                    key={type}
                    className="zn-stack"
                    style={{ "--gap": "var(--sp-5)" } as CSSProperties}
                  >
                    <span className="zn-kicker">
                      {t(`content:changelog.${type}`)}
                    </span>
                    <ul className="zn-log__group">
                      {items.map((item, idx) => (
                        <li key={idx} className="zn-log__entry">
                          {pickLang(item, "category") ? (
                            <span className="zn-kicker zn-kicker--xs">
                              {pickLang(item, "category")}
                            </span>
                          ) : null}
                          <span className="zn-body zn-body--sm zn-muted">
                            <LocalText of={item} field="text" code />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        {hidden > 0 ? (
          <section className="zn-section">
            <Button variant="outline" onClick={() => setShowAll(true)}>
              {t("content:changelogPage.showOlder", { n: hidden })}
            </Button>
          </section>
        ) : null}
      </div>
    </>
  );
}
