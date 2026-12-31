import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import i18n from "@/i18n";
import { WorkoutChangedElsewhere, createCustomWorkoutId, deleteCustomWorkout, getCustomWorkout, saveCustomWorkout } from "@/lib/customWorkoutStorage";
import { failureReason, type FailureReason } from "@/lib/failure";
import type { WorkoutTemplate } from "@/types";

export type Trouble = { kind: "failed"; reason: FailureReason } | { kind: "conflict" } | { kind: "gone" };

const text = (w: WorkoutTemplate | null) => JSON.stringify(w);

/**
 * La séance s'enregistre au fil de l'eau : il n'y a pas de brouillon à perdre.
 * `trouble` reste affiché tant que l'écriture échoue, au lieu d'un message par
 * frappe, et l'écran garde tout. Une autre fenêtre sur la même séance n'est
 * jamais écrasée sans qu'on le demande.
 */
export function useAutosave(workout: WorkoutTemplate, { stored, composing, touched }: { stored: WorkoutTemplate | null; composing: boolean; touched: boolean }) {
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  /** Ce que cette fenêtre a lu ou écrit en dernier. */
  const seen = useRef(stored);
  const dirty = useRef(false);
  /** La personne a choisi l'autre version : celle-ci ne s'enregistre plus. */
  const dropped = useRef(false);
  if (touched) dirty.current = true;
  const now = useRef({ workout, composing });
  now.current = { workout, composing };

  const elsewhere = (): Trouble => ({ kind: getCustomWorkout(now.current.workout.id) ? "conflict" : "gone" });

  /** `always` : enregistrer aussi une copie du catalogue à laquelle on n'a rien changé. */
  const save = useCallback(({ always = false, force = false } = {}): boolean => {
    const { workout: w, composing: full } = now.current;
    if (dropped.current || (!always && !force && !dirty.current)) return true;
    try {
      if (!full) {
        // Vidée : une séance née ici disparaît, une séance ouverte garde sa dernière version.
        if (!stored && seen.current) {
          const there = getCustomWorkout(w.id);
          if (!force && there && text(there) !== text(seen.current)) throw new WorkoutChangedElsewhere();
          deleteCustomWorkout(w.id);
          seen.current = null;
        }
      } else if (force || text(w) !== text(seen.current)) {
        seen.current = saveCustomWorkout(w, force ? undefined : seen.current);
      }
      setTrouble(null);
      return true;
    } catch (err) {
      // `trouble` shows an in-page alert until a write goes through.
      setTrouble(err instanceof WorkoutChangedElsewhere ? elsewhere() : { kind: "failed", reason: failureReason(err) });
      return false;
    }
  }, [stored]);

  useEffect(() => {
    if (!dirty.current) return; // annuler jusqu'au premier état compte aussi
    const timer = setTimeout(save, 400);
    return () => clearTimeout(timer);
  }, [workout, touched, save]);

  // Partir, d'où que ce soit : retour du navigateur, onglet fermé, téléphone verrouillé.
  useEffect(() => {
    const leave = () => { save(); };
    const hidden = () => { if (document.visibilityState === "hidden") save(); };
    const other = (e: StorageEvent) => {
      if (e.key !== null && e.key !== "zoned-custom-workouts") return;
      const there = getCustomWorkout(now.current.workout.id) ?? null;
      if (seen.current && text(there) !== text(seen.current)) setTrouble(elsewhere());
    };
    addEventListener("pagehide", leave);
    addEventListener("storage", other);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      removeEventListener("pagehide", leave);
      removeEventListener("storage", other);
      document.removeEventListener("visibilitychange", hidden);
      const { workout: w, composing: full } = now.current;
      if (save() || !full) return;
      try {
        // Deux versions et personne n'a tranché : garder les deux.
        saveCustomWorkout({ ...w, id: createCustomWorkoutId() });
        toast.success(i18n.t("calculators:workoutBuilder.compose.conflict.kept"));
      } catch (err) {
        toast.failure(i18n.t("calculators:workoutBuilder.saveFailed"), err);
      }
    };
  }, [save]);

  return { save, trouble, resolve: () => save({ force: true }), discard: () => { dropped.current = true; } };
}
