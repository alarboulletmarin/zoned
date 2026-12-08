import { useTranslation } from "react-i18next";
import {
  Calendar,
  CalendarOff,
  Copy,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Shuffle,
  Trash2,
  Undo2,
} from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePlanExport } from "@/components/domain/PlanExportMenu";
import { PlanFormatGrid } from "@/components/domain/PlanFormatGrid";
import type { AnyWorkoutTemplate } from "@/types";
import type { TrainingPlan } from "@/types/plan";

interface PlanMenuProps {
  plan: TrainingPlan;
  name: string;
  workoutNames: Record<string, string>;
  workoutTemplates: Record<string, AnyWorkoutTemplate>;
  onEditDates: () => void;
  onUnavailability: () => void;
  onReschedule: () => void;
  onAddWeek: () => void;
  onDuplicate: () => void;
  onRename: () => void;
  onDelete: () => void;
  onUndo?: () => void;
}

/**
 * Le menu ··· de la page d'un plan : les gestes nécessaires, jamais
 * quotidiens. Exporter et partager en une rangée de formats, comme le menu
 * d'une carte de /plans (`PlanActionsMenu`), puis les dates, les
 * indisponibilités et la réorganisation, l'ajout d'une semaine, dupliquer et
 * renommer, et Supprimer en dernier.
 *
 * Exporter n'est plus l'aplat vermillon de l'écran : sur cette page, le seul
 * vermillon est Enregistrer, en mode Modifier.
 */
export function PlanMenu({
  plan,
  name,
  workoutNames,
  workoutTemplates,
  onEditDates,
  onUnavailability,
  onReschedule,
  onAddWeek,
  onDuplicate,
  onRename,
  onDelete,
  onUndo,
}: PlanMenuProps) {
  const { t } = useTranslation(["plan", "common"]);
  const exports = usePlanExport(plan, workoutNames, workoutTemplates);
  const hasUnavailability = (plan.config.unavailabilities ?? []).length > 0;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button type="button" className="zn-iconbtn" aria-label={t("page.tools.more", { name })}>
          {exports.isExporting ? <Loader2 className="zn-spin" size={20} /> : <MoreHorizontal size={20} />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={16} className="zn-more__list">
        <PlanFormatGrid plan={plan} exports={exports} />
        <DropdownMenuSeparator />
        {onUndo && (
          <DropdownMenuItem onSelect={onUndo}>
            <Undo2 />
            {t("page.edit.undoSaved")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={onEditDates}>
          <Calendar />
          {plan.config.startDate ? t("page.menu.editDates") : t("page.menu.addDates")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onUnavailability}>
          <CalendarOff />
          {t("unavailability.title")}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!hasUnavailability} onSelect={onReschedule}>
          <Shuffle />
          {t("reschedule.button")}
        </DropdownMenuItem>
        {!plan.config.isSingleWeek && (
          <DropdownMenuItem onSelect={onAddWeek}>
            <Plus />
            {t("page.menu.addWeek")}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onDuplicate}>
          <Copy />
          {t("plansPage.menu.duplicate")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onRename}>
          <Pencil />
          {t("plansPage.menu.rename")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" className="zn-more__danger" onSelect={onDelete}>
          <Trash2 />
          {t("view.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
