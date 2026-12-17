import { Link } from "react-router-dom";
import { HOME_LINK_STATE } from "@/components/layout/navigation";
import { useTranslation } from "react-i18next";
import { SEOHead } from "@/components/seo";
import { Button } from "@/components/ui/button";
import lostRaw from "@/assets/doodles/lost.svg?raw";
import { pointScene } from "@/components/domain/PointScene";

const Lost = pointScene("lost", lostRaw);

/**
 * The one screen the design kit deliberately leaves unmocked: it says a 404
 * is an `Alert kind="error"` on an otherwise empty page, and nothing more.
 *
 * The copy follows the system's rule for an error, what happened, what is
 * still intact, and the way out, because an error with no way forward is a
 * dead end.
 *
 * The drawing is the sentence: a figure walks toward the status code, a mono
 * dimension, with no ground drawn under it. That is what the alert and its
 * pictogram used to say, with a figure competing against a glyph in a pink
 * fill, so both are gone. The figure is `lost`, the Point whose colour has
 * come off entirely (docs/doodles.md), drawn as delivered, not mirrored.
 */
export function NotFoundPage() {
  const { t } = useTranslation("common");

  return (
    <>
      <SEOHead
        title="404"
        description={t("errors.notFound.description")}
        noindex
      />
      <div className="zn-void">
        <div className="zn-void__scene" aria-hidden="true">
          <Lost className="zn-figure zn-void__art" focusable="false" />
          <span className="zn-void__code">404</span>
        </div>
        <h1 className="zn-display" data-level="3">
          {t("errors.notFound.title")}
        </h1>
        <p className="zn-body zn-void__body">{t("errors.notFound.body")}</p>
        <Button asChild>
          <Link to="/" state={HOME_LINK_STATE}>
            {t("errors.notFound.backHome")}
          </Link>
        </Button>
      </div>
    </>
  );
}
