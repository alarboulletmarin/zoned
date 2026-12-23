import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PlanChangeList } from "@/components/domain/plan/PlanChangeList";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import { withSport } from "@/data/race-recovery";
import { formatWeekday } from "@/lib/i18n-utils";
import type { AutoChange, TrainingPlan } from "@/types/plan";

interface AdaptationPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  changes: AutoChange[];
  /** The end of week adaptation: its sessions, and the plan that dates them. */
  sessionChanges?: AutoChange[];
  plan?: TrainingPlan;
  summary: string;
  /** Names of the sessions a change puts in or takes out. */
  workoutNames?: Record<string, string>;
  onApply: () => void;
}

export function AdaptationPreviewDialog({
  open,
  onOpenChange,
  changes,
  sessionChanges = [],
  plan,
  summary,
  workoutNames = {},
  onApply,
}: AdaptationPreviewDialogProps) {
  const { t } = useTranslation("plan");

  const noChanges = changes.length === 0 && sessionChanges.length === 0;
  // The weekly figures are in the summary and their sessions below: only the debrief has rows.
  const debrief = changes.filter((c) => c.reason === "race_debrief");

  function changeLabel(change: AutoChange): string {
    // "Recovery ride" alone does not say it is a bike: the sport comes first.
    const name = (id = "") => {
      const sport = id.startsWith("CYC-") ? "cycling" : id.startsWith("SWM-") ? "swimming" : undefined;
      return withSport(workoutNames[id] ?? id, sport, t);
    };
    return t(`raceRecovery.preview.${change.kind}`, {
      from: name(change.workoutId),
      to: name(change.toWorkoutId),
      duration: formatDurationMinutes(change.toDurationMin ?? 0),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="zn-pdialog">
        <DialogHeader>
          <DialogTitle>{t("adaptation.title")}</DialogTitle>
          <DialogDescription>{t("adaptation.description")}</DialogDescription>
        </DialogHeader>

        {noChanges ? (
          <p className="zn-ppreview__empty">{t("adaptation.noChanges")}</p>
        ) : (
          <div className="zn-ppreview">
            <p className="zn-ppreview__summary">{summary}</p>

            {debrief.length > 0 && (
              <ul className="zn-ppreview__list">
                {debrief.map((change, i) => (
                  <li key={`change-${i}`} className="zn-ppreview__item" data-stacked>
                    <span className="zn-ppreview__week">
                      {t("raceRecovery.preview.when", { week: change.weekNumber, day: formatWeekday(new Date(2024, 0, 1 + (change.toDay ?? 0))) })}
                    </span>
                    <span className="zn-ppreview__label">{changeLabel(change)}</span>
                  </li>
                ))}
              </ul>
            )}

            {plan && sessionChanges.length > 0 && (
              <div className="zn-ppreview__sessions">
                <PlanChangeList plan={plan} changes={sessionChanges} />
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t("adaptation.keep")}</Button>
          </DialogClose>
          {!noChanges && (
            <Button onClick={onApply}>{t("adaptation.apply")}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
