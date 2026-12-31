/**
 * ShareDialog, the workout's share sheet: the 40 workout templates in the
 * generic `ShareSheet`, with the workout's public link under "Copier le
 * lien". The sheet itself, carousel, actions and capture, lives in
 * ShareSheet.tsx.
 *
 * A workout that imposes a pace in min/km asks first: what goes out is that
 * pace, or the same effort at the reader's level. Asked here so that every
 * button that shares a workout asks it. The runner's own copy never changes.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { WorkoutTemplate } from "@/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import { write } from "@/lib/compose/phrase";
import { FALLBACK_VMA, fromTemplate, toTemplate } from "@/lib/compose/template";
import { hasPace, paceToVma } from "@/lib/compose/tree";
import { isCustomWorkoutId } from "@/lib/customWorkoutStorage";
import { useLanguage, usePickLang } from "@/lib/i18n-utils";
import { getStructuredWorkoutDurationMinutes } from "@/lib/workoutStructure";
import { getWorkoutDiscipline } from "@/types";
import { loadUserZonePrefs } from "@/lib/zones";
import { ShareSheet } from "./ShareSheet";
import { SHARE_TEMPLATES } from "./shareTemplates";
import { workoutShareUrl } from "./templates/_shared";

interface ShareDialogProps {
  workout: WorkoutTemplate;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ShareDialog({ workout, open, onOpenChange }: ShareDialogProps) {
  const { t } = useTranslation("common");
  const lang = useLanguage();
  const pickLang = usePickLang();
  const [answered, setAnswered] = useState<WorkoutTemplate | null>(null);

  const ownRun = isCustomWorkoutId(workout.id) && getWorkoutDiscipline(workout) === "running";
  const asks = open && !answered && ownRun && hasPace(fromTemplate(workout));
  const shared = answered ?? workout;
  const change = (next: boolean) => {
    if (!next) setAnswered(null);
    onOpenChange(next);
  };
  const adapt = () => {
    const vma = loadUserZonePrefs()?.vma ?? FALLBACK_VMA;
    setAnswered(toTemplate(paceToVma(fromTemplate(workout), vma), { base: workout, vma }));
  };

  if (asks) {
    return (
      <Dialog open onOpenChange={change}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("share.pace.title")}</DialogTitle>
            <DialogDescription>{t("share.pace.body")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAnswered(workout)}>{t("share.pace.keep")}</Button>
            <Button onClick={adapt}>{t("share.pace.adapt")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  const url = workoutShareUrl(shared);
  return (
    <ShareSheet
      open={open}
      onOpenChange={change}
      templates={SHARE_TEMPLATES}
      subject={{ workout: shared }}
      subjectId={workout.id}
      shareUrl={url}
      message={[
        pickLang(shared, "name"),
        ownRun ? write(fromTemplate(shared), lang) : pickLang(shared, "description"),
        formatDurationMinutes(Math.round(getStructuredWorkoutDurationMinutes(shared))),
        url,
      ].filter(Boolean).join("\n")}
      title={t("share.title")}
      subtitle={t("share.subtitle")}
    />
  );
}
