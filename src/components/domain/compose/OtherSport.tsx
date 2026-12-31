import { useState, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Trash2 } from "@/components/icons";
import { SEOHead } from "@/components/seo";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { deleteCustomWorkout, exportWorkoutsToJSON, saveCustomWorkout } from "@/lib/customWorkoutStorage";
import { everyLanguage, usePickLang } from "@/lib/i18n-utils";
import type { WorkoutTemplate } from "@/types";
import { useWords } from "./StepEditor";

/** Une séance de vélo ou de natation : la phrase ne parle que de course, et la convertir la casserait. */
export function OtherSport({ workout: opened, stored }: { workout: WorkoutTemplate; stored: boolean }) {
  const { t, c } = useWords();
  const navigate = useNavigate();
  const pickLang = usePickLang();
  const [workout, setWorkout] = useState(opened);
  const [name, setName] = useState(() => pickLang(workout, "name"));
  const rename = () => {
    const next = name.trim();
    if (!next || next === pickLang(workout, "name")) return;
    try {
      setWorkout(saveCustomWorkout({ ...workout, ...everyLanguage("name", next) }));
      toast.success(t("calculators:workoutBuilder.workoutSaved"));
    } catch (err) {
      toast.failure(t("calculators:workoutBuilder.saveFailed"), err);
    }
  };
  const remove = () => {
    deleteCustomWorkout(workout.id);
    toast.success(c("sessionDeleted"), { action: { label: c("undo"), onClick: () => { saveCustomWorkout(workout); } } });
    navigate("/workout/builder");
  };
  return (
    <div className="zn-disc zn-compose">
      <SEOHead noindex title={t("calculators:workoutBuilder.builderTitle")} canonical="/workout/builder" />
      <div className="zn-disc__head zn-stack" style={{ "--gap": "var(--sp-8)" } as CSSProperties}>
        <Link to="/workout/builder" className="zn-back"><ArrowLeft />{t("calculators:workoutBuilder.myWorkouts")}</Link>
        {stored
          ? <input className="zn-build__name" aria-label={c("name")} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} onBlur={rename} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
          : <h1 className="zn-display" data-level="3">{name}</h1>}
        <Alert kind="info" title={c("other.title")}>{c(stored ? "other.body" : "other.catalogue")}</Alert>
        <div className="zn-cluster">
          <Button asChild><Link to={`/workout/${stored ? workout.id : workout.sourceWorkoutId}`}>{c("other.open")}</Link></Button>
          {stored && (
            <>
              <Button variant="outline" onClick={() => exportWorkoutsToJSON([workout])}><Download />{t("calculators:workoutBuilder.exportJson")}</Button>
              <Button variant="outline-primary" onClick={remove}><Trash2 />{t("calculators:workoutBuilder.delete")}</Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
