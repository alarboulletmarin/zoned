import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "@/components/icons";
import { useFallbackLang } from "@/components/domain/translate";
import type { ArticleMeta } from "@/data/articles";
import { useLanguage, usePickLang } from "@/lib/i18n-utils";
import { localeTo } from "@/lib/seo/locale-to";

/** One page to open: its title, and the answer it gives. Lives in a .zn-sheetlist. */
export function SheetRow({ to, title, children }: { to: string; title: ReactNode; children?: ReactNode }) {
  const lang = useLanguage();
  return (
    <li>
      <Link to={localeTo(to, lang)} className="zn-sheetlist__row">
        <span className="zn-sheetlist__title">{title}</span>
        {children && <span className="zn-sheetlist__answer">{children}</span>}
        <ChevronRight size={16} />
      </Link>
    </li>
  );
}

export function SheetList({ articles }: { articles: ArticleMeta[] }) {
  const pick = usePickLang();
  const fallbackLang = useFallbackLang();
  return (
    <ul className="zn-sheetlist">
      {articles.map((article) => (
        <SheetRow
          key={article.id}
          to={`/learn/${article.slug}`}
          title={<span lang={fallbackLang(article, "title")}>{pick(article, "title")}</span>}
        >
          <span lang={fallbackLang(article, "description")}>{pick(article, "description")}</span>
        </SheetRow>
      ))}
    </ul>
  );
}
