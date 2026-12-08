import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Pencil, Trash2 } from "@/components/icons";
import { ActionsMenu } from "@/components/ui/actions-menu";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { usePlanExport } from "@/components/domain/PlanExportMenu";
import { PlanFormatGrid } from "@/components/domain/PlanFormatGrid";
import type { TrainingPlan } from "@/types/plan";

/**
 * Le bouton ··· d'un plan ou d'une semaine enregistrée (/plans, /weeks) :
 * exporter et partager, dupliquer, renommer, et, sous un
 * séparateur, supprimer. Le bouton et ses règles sont ceux d'`ActionsMenu`.
 *
 * Supprimer n'agit pas ici : il ouvre la boîte de confirmation de la page.
 */
interface PlanActionsMenuProps {
  plan: TrainingPlan;
  /** L'étiquette du bouton, qui nomme l'objet (Actions du plan X). */
  label: string;
  /** Les noms qu'a déjà la page, ceux des activités compris, pour l'export. */
  workoutNames?: Record<string, string>;
  onDuplicate: () => void;
  onRename: () => void;
  onDelete: () => void;
  className?: string;
}

export function PlanActionsMenu({
  plan,
  label,
  workoutNames,
  onDuplicate,
  onRename,
  onDelete,
  className,
}: PlanActionsMenuProps) {
  const { t } = useTranslation("plan");
  const exports = usePlanExport(plan, workoutNames);
  // Renommer met le focus dans le champ du nom : le menu ne doit pas le
  // reprendre en se fermant, comme il le fait pour tout autre choix.
  const keepFocus = useRef(false);

  return (
    <ActionsMenu
      label={label}
      busy={exports.isExporting}
      className={className}
      onCloseAutoFocus={(e) => {
        if (keepFocus.current) {
          e.preventDefault();
          keepFocus.current = false;
        }
      }}
    >
      <PlanFormatGrid plan={plan} exports={exports} />
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={onDuplicate}>
        <Copy />
        {t("plansPage.menu.duplicate")}
      </DropdownMenuItem>
      <DropdownMenuItem
        onSelect={() => {
          keepFocus.current = true;
          onRename();
        }}
      >
        <Pencil />
        {t("plansPage.menu.rename")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" className="zn-more__danger" onSelect={onDelete}>
        <Trash2 />
        {t("plansPage.menu.delete")}
      </DropdownMenuItem>
    </ActionsMenu>
  );
}
