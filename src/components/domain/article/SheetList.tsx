import { Link } from "react-router-dom";
import { ChevronRight } from "@/components/icons";
import { useFallbackLang } from "@/components/domain/translate";
import type { ArticleMeta } from "@/data/articles";
import { useLanguage, usePickLang } from "@/lib/i18n-utils";
import { localeTo } from "@/lib/seo/locale-to";

/** Sheets to open, one row each: the title, and the answer it gives. */
export function SheetList({ articles }: { articles: ArticleMeta[] }) {
  const pick = usePickLang();
  const lang = useLanguage();
  const fallbackLang = useFallbackLang();
  return (
    <ul className="zn-sheetlist">
      {articles.map((article) => (
        <li key={article.id}>
          <Link to={localeTo(`/learn/${article.slug}`, lang)} className="zn-sheetlist__row">
            <span className="zn-sheetlist__title" lang={fallbackLang(article, "title")}>
              {pick(article, "title")}
            </span>
            <span className="zn-sheetlist__answer" lang={fallbackLang(article, "description")}>
              {pick(article, "description")}
            </span>
            <ChevronRight size={16} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
