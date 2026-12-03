import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Segmented } from "@/components/ui/segmented";
import { QuickIdeaForm } from "./QuickIdeaForm";
import { FullWorkoutWizard } from "./FullWorkoutWizard";

export function ContributeForm() {
  const { t } = useTranslation("contribute");
  const [mode, setMode] = useState<"quick" | "full">("quick");

  return (
    <div className="zn-contrib__tabs">
      <Segmented
        className="zn-segmented--small zn-contrib__format"
        label={t("workoutFormat")}
        value={mode}
        onChange={setMode}
        options={[
          { value: "quick", label: t("quickIdea.title") },
          { value: "full", label: t("fullWorkout.title") },
        ]}
      />
      {mode === "quick" ? <QuickIdeaForm /> : <FullWorkoutWizard />}
    </div>
  );
}
