import { useEffect, useReducer, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Copy, Download, Pencil, Share, Trash2, Upload } from "@/components/icons";
import { CategoryIcon } from "@/components/domain/CategoryIcon";
import { RowProfile, WorkoutFacts } from "@/components/domain/WorkoutRow";
import { ShareDialog } from "@/components/share/ShareDialog";
import { ActionsMenu } from "@/components/ui/actions-menu";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { getWorkoutById } from "@/data/workouts";
import { createCustomWorkoutId, deleteCustomWorkout, exportWorkoutsToJSON, getCustomWorkouts, importWorkoutsFromJSON, saveCustomWorkout } from "@/lib/customWorkoutStorage";
import { loadBundle } from "@/i18n";
import { LANGUAGE_CODES } from "@/i18n/languages";
import { readWorkoutDetails, withWorkoutDetails } from "@/lib/customWorkout";
import { usePickLang } from "@/lib/i18n-utils";
import { isRunningWorkout } from "@/lib/workoutTemplate";
import type { WorkoutTemplate } from "@/types";
import { useWords } from "./StepEditor";

const STARTERS = ["VMA-001", "VMA-002", "THR-023", "TMP-004", "HIL-001", "RP-012", "END-036", "END-025"];
const GAP = { "--gap": "var(--sp-8)" } as CSSProperties;

/** Sous le champ : les séances à soi, puis celles de Zoned d'où partir. */
export function Shelf() {
  const { t, c } = useWords();
  const b = (key: string, options?: Record<string, unknown>) => t(`calculators:workoutBuilder.${key}`, options ?? {}) as string;
  const pickLang = usePickLang();
  const navigate = useNavigate();
  // Venu d'une semaine, le jour visé suit jusqu'à la séance choisie.
  const { state } = useLocation();
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const own = getCustomWorkouts();
  const [starters, setStarters] = useState<WorkoutTemplate[]>([]);
  const [sharing, setSharing] = useState<WorkoutTemplate | null>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let gone = false;
    // Une séance qui ne se charge pas manque à la liste, les autres restent.
    void Promise.allSettled(STARTERS.map((id) => getWorkoutById(id))).then((all) => {
      if (!gone) setStarters(all.flatMap((r) => (r.status === "fulfilled" && r.value && isRunningWorkout(r.value) ? [r.value] : [])));
    });
    return () => { gone = true; };
  }, []);

  const store = (w: WorkoutTemplate) => {
    try { saveCustomWorkout(w); } catch (err) { toast.failure(b("saveFailed"), err); }
    refresh();
  };
  const duplicate = async (w: WorkoutTemplate) => {
    const details = readWorkoutDetails(w);
    // Le suffixe de chaque nom vient de sa langue, ou de celle de l'écran hors ligne.
    const codes = LANGUAGE_CODES.filter((code) => details.name[code]);
    const bundles = await Promise.allSettled(codes.map((code) => loadBundle(code, "calculators")));
    codes.forEach((code, i) => {
      const name = details.name[code];
      details.name[code] = c("copyName", { name, lng: bundles[i].status === "fulfilled" ? code : undefined });
    });
    store({ ...withWorkoutDetails(w, details), id: createCustomWorkoutId() });
  };
  const remove = (w: WorkoutTemplate) => {
    deleteCustomWorkout(w.id);
    refresh();
    toast.success(c("sessionDeleted"), { action: { label: c("undo"), onClick: () => store(w) } });
  };
  const read = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const picked = input.files?.[0];
    if (!picked) return;
    try {
      toast.success(b("workoutsImported", { count: await importWorkoutsFromJSON(picked) }));
      refresh();
    } catch (err) {
      toast.failure(b("invalidFile"), err);
    }
    input.value = ""; // le même fichier peut se choisir de nouveau
  };

  return (
    <>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={read} />
      {own.length > 0 && (
        <section className="zn-disc__results zn-stack" style={GAP}>
          <div className="zn-compose-head">
            <h2 className="zn-title" data-level="3">{b("myWorkouts")}</h2>
            <ActionsMenu label={c("listActions")}>
              <DropdownMenuItem onSelect={() => file.current?.click()}><Upload />{b("import")}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => { exportWorkoutsToJSON(own); toast.success(b("workoutsExported", { count: own.length })); }}><Download />{b("exportAll")}</DropdownMenuItem>
            </ActionsMenu>
          </div>
          <div className="zn-build__list">
            {[...own].reverse().map((w) => {
              const name = pickLang(w, "name") || b("untitled");
              return (
                <div key={w.id} className="zn-build__row">
                  <Link to={`/workout/${w.id}`} className="zn-build__rowlink">
                    <span className="zn-stack zn-fill" style={{ "--gap": "var(--sp-4)" } as CSSProperties}>
                      <span className="zn-wrow__head"><CategoryIcon category={w.category} size="sm" /><span className="zn-build__rowname">{name}</span></span>
                      <RowProfile workout={w} />
                      <WorkoutFacts id={`facts-${w.id}`} workout={w} className="zn-wrow__facts" />
                    </span>
                  </Link>
                  <ActionsMenu label={b("actionsLabel", { name })}>
                    <DropdownMenuItem onSelect={() => navigate(`/workout/builder/${w.id}`, { state })}><Pencil />{t("session:actions.edit")}</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => void duplicate(w)}><Copy />{c("duplicate")}</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setSharing(w)}><Share />{t("common:share.trigger")}</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => { exportWorkoutsToJSON([w]); toast.success(b("workoutExported")); }}><Download />{b("exportJson")}</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" className="zn-more__danger" onSelect={() => remove(w)}><Trash2 />{b("delete")}</DropdownMenuItem>
                  </ActionsMenu>
                </div>
              );
            })}
          </div>
        </section>
      )}
      <section className="zn-disc__results zn-stack" style={GAP}>
        <h2 className="zn-title" data-level="3">{c("starters")}</h2>
        <div>
          {starters.map((w) => (
            <Link key={w.id} to={`/workout/builder/${createCustomWorkoutId()}${w.id.replace("-", "")}?from=${w.id}`} state={state} className="zn-wrow">
              <span className="zn-wrow__head"><CategoryIcon category={w.category} size="sm" /><span className="zn-wrow__name">{pickLang(w, "name")}</span></span>
              <RowProfile workout={w} />
              <WorkoutFacts id={`facts-${w.id}`} workout={w} className="zn-wrow__facts" />
            </Link>
          ))}
        </div>
        <div className="zn-cluster">
          <Button variant="outline" asChild><Link to="/library">{c("library")}</Link></Button>
          {own.length === 0 && <Button variant="outline" onClick={() => file.current?.click()}><Upload />{b("import")}</Button>}
        </div>
      </section>
      {sharing && <ShareDialog workout={sharing} open onOpenChange={(open) => { if (!open) setSharing(null); }} />}
    </>
  );
}
