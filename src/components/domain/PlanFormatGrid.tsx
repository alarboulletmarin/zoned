import { useCallback, useId } from "react";
import { useTranslation } from "react-i18next";
import { Calendar, Download, FileText, Link2 } from "@/components/icons";
import { DropdownMenuItem, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import type { usePlanExport } from "@/components/domain/PlanExportMenu";
import { useShareLink } from "@/hooks/useShareLink";
import { planLink } from "@/lib/share/planLink";
import { usePickLang } from "@/lib/i18n-utils";
import type { TrainingPlan } from "@/types/plan";

/**
 * Exporter et partager en UNE rangée de cases, les mêmes quatre dans tous les
 * menus d'un plan ou d'une semaine, à toutes les largeurs : un format se
 * choisit d'un seul geste, sans sous-menu. Une rangée et pas une colonne :
 * empilés, les formats portaient le menu au-delà de la place sous le bouton
 * sur un iPhone SE.
 *
 * Sans lien possible, la case reste, désactivée, et la raison est écrite
 * dessous : une infobulle ne se lit ni au doigt ni au clavier.
 */
export function PlanFormatGrid({
  plan,
  exports: { isExporting, handleExportPDF, handleExportICS, handleExportJSON },
}: {
  plan: TrainingPlan;
  exports: ReturnType<typeof usePlanExport>;
}) {
  const { t } = useTranslation(["plan", "common"]);
  const pick = usePickLang();
  const noteId = useId();
  const name = plan.config.planName || pick(plan, "name");
  const link = planLink(plan, name);
  const url = "url" in link ? link.url : "";
  const share = useShareLink(useCallback(() => url, [url]), name);
  // Le lien d'une semaine porte ses séances : rien à préciser.
  const note =
    "reason" in link
      ? t(`plansPage.menu.noLink.${link.reason}`)
      : plan.config.isSingleWeek
        ? null
        : t("plansPage.menu.linkNote");
  const label = t("plansPage.menu.exportShare");

  return (
    <>
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      <div className="zn-more__formats" role="group" aria-label={label} aria-describedby={note ? noteId : undefined}>
        <DropdownMenuItem aria-label={t("common:export.pdf")} title={t("common:export.pdf")} onSelect={handleExportPDF} disabled={isExporting}>
          <FileText />
          {t("plansPage.menu.formats.pdf")}
        </DropdownMenuItem>
        <DropdownMenuItem aria-label={t("common:export.calendar")} title={t("common:export.calendar")} onSelect={handleExportICS} disabled={isExporting}>
          <Calendar />
          {t("plansPage.menu.formats.ics")}
        </DropdownMenuItem>
        <DropdownMenuItem aria-label={t("common:export.json")} title={t("common:export.json")} onSelect={handleExportJSON} disabled={isExporting}>
          <Download />
          {t("plansPage.menu.formats.json")}
        </DropdownMenuItem>
        <DropdownMenuItem
          aria-label={t("plansPage.menu.share")}
          aria-describedby={note ? noteId : undefined}
          title={t("plansPage.menu.share")}
          onSelect={share}
          disabled={!url}
        >
          <Link2 />
          {t("plansPage.menu.formats.link")}
        </DropdownMenuItem>
      </div>
      {note && (
        <p id={noteId} className="zn-more__note">
          {note}
        </p>
      )}
    </>
  );
}
