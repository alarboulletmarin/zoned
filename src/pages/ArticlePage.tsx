import { localePath, type SupportedLanguage } from "@/i18n/languages";
import { localeTo } from "@/lib/seo/locale-to";
import { LANGUAGES } from "@/i18n/languages";
import type { CSSProperties } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { HOME_LINK_STATE } from "@/components/layout/navigation";
import { useTranslation } from "react-i18next";
import { BookOpen, ChevronLeft, ChevronRight, Home } from "@/components/icons";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { SEOHead } from "@/components/seo";
import { useArticle, useAdjacentArticles } from "@/hooks/useArticles";
import { GlossaryLinkedText } from "@/components/domain/GlossaryLinkedText";
import { useLanguage, usePickLang, getLanguage } from "@/lib/i18n-utils";
import { useLocalize, FallbackRow } from "@/components/domain/translate";
import { ARTICLE_FIGURES } from "@/components/domain/article/figures";
import { articleQuestions } from "@/data/articles/questions";

/**
 * The article renderer.
 *
 * Handles the markdown-ish subset the sheets use: headings, bold, links and
 * bullet lists. Everything it emits carries a `.zn-prose__*` class, the reading
 * treatment lives in `src/styles/components/learn.css` and is shared with the
 * guides.
 */
function renderMarkdown(
  content: string,
  lang: SupportedLanguage,
): React.ReactNode {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    elements.push(
      <ul key={key++} className="zn-prose__list">
        {listItems.map((item, i) => (
          <li key={i}>{parseInline(item)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  const parseInline = (text: string): React.ReactNode => {
    // Split on bold markers and links, producing React elements
    const parts: React.ReactNode[] = [];
    let partKey = 0;

    // Combined regex to find **bold** or [link text](url)
    const inlineRegex = /(\*\*(.*?)\*\*)|(\[(.*?)\]\((.*?)\))/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = inlineRegex.exec(text)) !== null) {
      // Add plain text before this match
      if (match.index > lastIndex) {
        const plainText = text.slice(lastIndex, match.index);
        parts.push(<GlossaryLinkedText key={partKey++} text={plainText} />);
      }

      if (match[2] !== undefined) {
        // Bold: **text**
        parts.push(<strong key={partKey++}>{match[2]}</strong>);
      } else if (match[4] !== undefined && match[5] !== undefined) {
        // Link: [text](url)
        parts.push(
          <a key={partKey++} href={/^\/(?:workout|glossary|learn|nutrition|collections|calculators|library|guides|plans\/methodology|plan\/(?:prebuilt|new\/prebuilt)|weeks\/(?:prebuilt|new\/prebuilt))(?:[/?#]|$)/.test(match[5]) ? localePath(match[5], lang) : match[5]} className="zn-prose__link">
            {match[4]}
          </a>,
        );
      }

      lastIndex = match.index + match[0].length;
    }

    // Add remaining plain text
    if (lastIndex < text.length) {
      const plainText = text.slice(lastIndex);
      parts.push(<GlossaryLinkedText key={partKey++} text={plainText} />);
    }

    // If no inline formatting found, just use GlossaryLinkedText for the whole thing
    if (parts.length === 0) {
      return <GlossaryLinkedText text={text} />;
    }

    return <>{parts}</>;
  };

  for (const line of lines) {
    // Headers
    if (line.startsWith("## ")) {
      flushList();
      const headerText = line.slice(3).trim();
      const headerId = headerText
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-");
      elements.push(
        <h2 key={key++} id={headerId} className="zn-prose__h2">
          {headerText}
        </h2>,
      );
      continue;
    }

    if (line.startsWith("### ")) {
      flushList();
      elements.push(
        <h3 key={key++} className="zn-prose__h3">
          {line.slice(4)}
        </h3>,
      );
      continue;
    }

    if (line.startsWith("- ")) {
      listItems.push(line.slice(2));
      continue;
    }

    if (line.trim() === "") {
      flushList();
      continue;
    }

    // Regular paragraph
    flushList();
    elements.push(
      <p key={key++} className="zn-prose__p">
        {parseInline(line)}
      </p>,
    );
  }

  flushList();

  return elements;
}

export function ArticlePage() {
  const lang = useLanguage();
  const { slug } = useParams<{ slug: string }>();
  const { t } = useTranslation(["content", "common"]);
  const pick = usePickLang();
  const localize = useLocalize();

  const { article, isLoading, error } = useArticle(slug);
  const { prev, next } = useAdjacentArticles(slug);

  // Loading state
  if (isLoading) {
    return (
      <div className="zn-article">
        <div className="zn-article__loading">
          <Spinner size={22} label={t("content:article.loading")} />
        </div>
      </div>
    );
  }

  // The text did not arrive. Say so, say what is still reachable, and give the
  // way back, a redirect here would look like the article never existed.
  if (error) {
    return (
      <div className="zn-article">
        <div className="zn-article__head">
          <Alert
            kind="error"
            title={t("content:article.error.title")}
            action={
              <Button variant="outline" asChild>
                <Link to={localeTo("/learn", lang)}>{t("content:learn.backToHub")}</Link>
              </Button>
            }
          >
            {t("content:article.error.text")}
          </Alert>
        </div>
      </div>
    );
  }

  if (!article) {
    return <Navigate to={localeTo("/learn", lang)} replace />;
  }

  const body = localize.text(article, "content", { kind: "article", badge: true });
  const heading = localize.text(article, "title", { badge: true });
  const lede = localize.text(article, "description");
  const content = body.value;
  const Figure = ARTICLE_FIGURES[article.slug];
  const title = heading.value;
  const description = lede.value;
  const truncatedDescription = description.length > 155 ? description.slice(0, 152) + "..." : description;

  // Build an ISO datetime from the article's YYYY-MM-DD metadata. We avoid
  // hardcoding dates so each article gets its own published_time / modified_time
  // in both OG meta and Article schema.
  const publishedAt = `${article.publishedAt}T08:00:00+01:00`;
  const updatedAt = `${article.updatedAt || article.publishedAt}T08:00:00+01:00`;

  const updatedLabel = new Date(updatedAt).toLocaleDateString(
    LANGUAGES[getLanguage()].hreflang,
    { year: "numeric", month: "long", day: "numeric" },
  );

  // Word count drives Article richness for Google. Strip markdown noise first.
  const wordCount = content
    .replace(/[#>*_`\-|]/g, " ")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .split(/\s+/)
    .filter((w) => w.length > 0).length;

  return (
    <>
      <SEOHead
        title={title}
        description={truncatedDescription}
        canonical={`/learn/${slug}`}
        ogType="article"
        article={{
          publishedTime: publishedAt,
          modifiedTime: updatedAt,
          author: "Andrea Larboullet-Marin",
          section: t(`content:learn.categories.${article.category}`),
          tags: [
            t(`content:learn.categories.${article.category}`),
            "course à pied",
            "running",
          ],
        }}
        jsonLd={[
          {
            "@type": "Article",
            headline: title,
            description: truncatedDescription,
            image: "https://zoned.run/og-image.png",
            author: {
              "@type": "Person",
              name: "Andrea Larboullet-Marin",
              url: "https://zoned.run/about",
            },
            publisher: {
              "@type": "Organization",
              name: "Zoned",
              url: "https://zoned.run",
              logo: {
                "@type": "ImageObject",
                url: "https://zoned.run/pwa-512x512.png",
                width: 512,
                height: 512,
              },
            },
            datePublished: publishedAt,
            dateModified: updatedAt,
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": `https://zoned.run/learn/${slug}`,
            },
            wordCount,
            timeRequired: `PT${article.readTime}M`,
            articleSection: t(`content:learn.categories.${article.category}`),
            inLanguage: LANGUAGES[getLanguage()].hreflang,
            isAccessibleForFree: true,
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("content:article.home"), item: "https://zoned.run/" },
              { "@type": "ListItem", position: 2, name: t("content:article.learn"), item: "https://zoned.run/learn" },
              { "@type": "ListItem", position: 3, name: title },
            ],
          },
          ...(slug === "faq"
            ? [
                {
                  "@type": "FAQPage" as const,
                  mainEntity: articleQuestions(content).map(({ question, answer }) => ({
                    "@type": "Question",
                    name: question,
                    acceptedAnswer: { "@type": "Answer", text: answer },
                  })),
                },
              ]
            : []),
        ]}
      />

      <div className="zn-article">
        {/* 1, where you are, what this is, and what it is called */}
        <section
          className="zn-stack zn-article__head"
          style={{ "--gap": "var(--sp-10)" } as CSSProperties}
        >
          <nav
            aria-label={t("content:article.breadcrumb")}
            className="zn-row zn-article__crumbs"
            style={{ "--gap": "var(--sp-4)" } as CSSProperties}
          >
            <Link
              to="/"
              state={HOME_LINK_STATE}
              aria-label={t("content:article.home")}
              className="zn-article__crumb"
            >
              <Home size={15} />
            </Link>
            <ChevronRight size={13} />
            <Link to={localeTo("/learn", lang)} className="zn-body zn-body--sm zn-article__crumb">
              {t("content:learn.title")}
            </Link>
            <ChevronRight size={13} />
            <span
              className="zn-body zn-body--sm zn-fill zn-truncate"
              aria-current="page"
            >
              {title}
            </span>
          </nav>

          <div
            className="zn-cluster"
            style={{ "--gap": "var(--sp-6)" } as CSSProperties}
          >
            <Badge variant="outline">
              {t(`content:learn.categories.${article.category}`)}
            </Badge>
            <span className="zn-mono zn-article__meta">
              {t("content:article.updatedOn", { date: updatedLabel })}
            </span>
          </div>

          <FallbackRow mark={heading.mark} below>
            <h1 className="zn-display zn-article__title" data-level="2" lang={heading.lang}>
              {title}
            </h1>
          </FallbackRow>

          <p className="zn-body zn-body--lead zn-article__lede">
            <GlossaryLinkedText text={description} lang={lede.lang} after={lede.mark} />
          </p>
        </section>

        {/* 2, one centred column: the chart, the points, the sources */}
        <div className="zn-article__body">
          <article className="zn-prose zn-measure" lang={body.lang}>
            {body.mark && <div className="zn-fallback-row__mark zn-fallback-row__mark--lead">{body.mark}</div>}
            {Figure && <Figure />}
            {renderMarkdown(content, lang)}
          </article>
        </div>

        {/* 3, the two neighbours and the way back */}
        <section
          className="zn-section zn-stack"
          style={{ "--gap": "var(--sp-15)" } as CSSProperties}
        >
          {(prev || next) && (
            <nav
              className="zn-grid"
              aria-label={t("content:article.pager")}
              style={{ "--cols": 2 } as CSSProperties}
            >
              {prev && (
                <Link
                  to={localeTo(`/learn/${prev.slug}`, lang)}
                  className="zn-article__navcard"
                  data-dir="prev"
                >
                  <span
                    className="zn-kicker zn-row zn-article__navdir"
                    style={{ "--gap": "var(--sp-3)" } as CSSProperties}
                  >
                    <ChevronLeft size={12} />
                    {t("content:learn.prevArticle")}
                  </span>
                  <span className="zn-article__navname">
                    {pick(prev, "title")}
                  </span>
                </Link>
              )}

              {next && (
                <Link
                  to={localeTo(`/learn/${next.slug}`, lang)}
                  className="zn-article__navcard"
                  data-dir="next"
                >
                  <span
                    className="zn-kicker zn-row zn-article__navdir"
                    style={{ "--gap": "var(--sp-3)" } as CSSProperties}
                  >
                    {t("content:learn.nextArticle")}
                    <ChevronRight size={12} />
                  </span>
                  <span className="zn-article__navname">
                    {pick(next, "title")}
                  </span>
                </Link>
              )}
            </nav>
          )}

          <Button variant="outline" asChild className="zn-article__cta">
            <Link to={localeTo("/learn", lang)}>
              <BookOpen size={16} />
              {t("content:learn.backToHub")}
            </Link>
          </Button>
        </section>
      </div>
    </>
  );
}
