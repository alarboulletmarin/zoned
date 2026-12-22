import { copyLanguages, everyLanguage } from "@/lib/i18n-utils";
import type { TrainingPlan, PlanSession, CrossTrainingSession, PlanUndoableChange, AutoChange, SkipReason } from "@/types/plan";
import type { SessionType, StrengthCategory, WorkoutCategory } from "@/types";
import { getWorkoutById } from "@/data/workouts";
import { parseImportedPlanJson, preparePlanForStorage, normalizeStoredPlan } from "@/lib/planSchema";
import { withoutRaceDebrief } from "@/lib/planGenerator/raceRecovery";
import { OK, failed, type Outcome } from "@/lib/failure";

const STORAGE_KEY = "zoned-plans";

/**
 * Strength categories are accepted because `addSessionToPlan` takes any
 * catalogue id, `STR-` ones included; they are absent from the map and fall
 * through to "endurance".
 */
function mapCategoryToSessionType(category: WorkoutCategory | StrengthCategory): SessionType {
  const map: Record<string, SessionType> = {
    recovery: "recovery",
    endurance: "endurance",
    tempo: "tempo",
    threshold: "threshold",
    vma_intervals: "vo2max",
    long_run: "long_run",
    hills: "hills",
    fartlek: "fartlek",
    race_pace: "race_specific",
    mixed: "endurance",
    assessment: "endurance",
  };
  return map[category] || "endurance";
}

export function getAllPlans(): TrainingPlan[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    const normalizedPlans = parsed
      .map(normalizeStoredPlan)
      .filter((plan): plan is TrainingPlan => plan !== null);

    if (normalizedPlans.length !== parsed.length || JSON.stringify(parsed) !== JSON.stringify(normalizedPlans)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizedPlans));
    }

    return normalizedPlans;
  } catch {
    return [];
  }
}

export function getPlan(id: string): TrainingPlan | undefined {
  return getAllPlans().find(p => p.id === id);
}

export function getPlanCount(): number {
  return getAllPlans().length;
}

/**
 * Import a plan from JSON. Generates a new ID to avoid conflicts.
 * Returns the new plan ID on success, null on failure (invalid JSON or storage quota).
 */
export function importPlan(json: string): string | null {
  const importedPlan = parseImportedPlanJson(json);
  if (!importedPlan) return null;

  if (!savePlan(importedPlan).ok) return null;
  return importedPlan.id;
}

/**
 * Persist a plan to localStorage.
 *
 * Answers an `Outcome` rather than a boolean so the caller can say WHY when
 * it fails: a plan the schema refuses is `invalid`, a write the browser
 * refuses is read from the error (`quota`, most often). Nothing is written
 * on either path.
 */
export function savePlan(plan: TrainingPlan): Outcome {
  let normalizedPlan: TrainingPlan;
  try {
    normalizedPlan = preparePlanForStorage(plan);
  } catch (err) {
    console.error("Invalid plan, cannot save", err);
    return failed("invalid");
  }
  const plans = getAllPlans();
  const existing = plans.findIndex(p => p.id === normalizedPlan.id);
  if (existing >= 0) {
    plans[existing] = normalizedPlan;
  } else {
    plans.push(normalizedPlan);
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
    return OK;
  } catch (err) {
    console.error("Failed to persist plan", err);
    return failed(err);
  }
}

/**
 * Duplicate a plan/week under a new id with a fresh createdAt. Completion
 * tracking is reset, the copy is a clean template, not a training log.
 * Returns the new id, or null on failure (unknown id or storage quota).
 */
export function duplicatePlan(id: string, newName?: string): string | null {
  const source = getPlan(id);
  if (!source) return null;

  const clone = structuredClone(source);
  const newId = crypto.randomUUID();
  clone.id = newId;
  clone.config.id = newId;
  clone.config.createdAt = new Date().toISOString();
  clone._lastUndoableChange = undefined;
  if (newName) {
    Object.assign(clone, everyLanguage("name", newName));
    if (clone.config.planName) clone.config.planName = newName;
  }
  for (const week of clone.weeks) {
    for (const session of week.sessions) {
      delete session.status;
      delete session.completedAt;
      delete session.actualDurationMin;
      delete session.actualDistanceKm;
      delete session.rpe;
      delete session.userNote;
      delete session.skipReason;
    }
  }

  return savePlan(withoutRaceDebrief(clone)).ok ? newId : null;
}

export function deletePlan(id: string): boolean {
  const plans = getAllPlans().filter(p => p.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
    return true;
  } catch (err) {
    console.error("Failed to delete plan", err);
    return false;
  }
}

/**
 * Moves a session to `toDay`, and says WHERE in that day.
 *
 * The order of the sessions inside a day is the order of the array, and it is
 * what the board prints top to bottom: it is the athlete's order for the day
 * (the morning ride before the evening swim). `beforeSessionIndex` is the
 * index, in the target week AS IT IS BEFORE THE MOVE, of the session to land
 * in front of; left out, the session closes the day. Landing in front of a
 * session of another day is not a position, it is a mistake, and the session
 * closes `toDay` instead of jumping the queue of a day it was not sent to.
 */
export function moveSession(
  planId: string,
  fromWeekNumber: number,
  fromSessionIndex: number,
  toWeekNumber: number,
  toDay: number,
  beforeSessionIndex?: number,
): boolean {
  const plans = getAllPlans();
  const plan = plans.find(p => p.id === planId);
  if (!plan) return false;

  const fromWeek = plan.weeks.find(w => w.weekNumber === fromWeekNumber);
  if (!fromWeek) return false;

  const session = fromWeek.sessions[fromSessionIndex];
  if (!session) return false;

  const toWeek =
    toWeekNumber === fromWeekNumber
      ? fromWeek
      : plan.weeks.find(w => w.weekNumber === toWeekNumber);
  if (!toWeek) return false;

  // In front of itself is where it already is.
  if (beforeSessionIndex === fromSessionIndex && toWeek === fromWeek) return true;

  // The session to land in front of is named by its place in the week as the
  // caller saw it, so it is read before anything is spliced out.
  const anchor =
    beforeSessionIndex !== undefined ? toWeek.sessions[beforeSessionIndex] : undefined;

  // Remove from source week
  fromWeek.sessions.splice(fromSessionIndex, 1);

  // Update day
  session.dayOfWeek = toDay;

  // Add to target week: in front of the anchor when it is a session of that
  // day, else at the end. The sort below is stable, so it only groups the
  // days and leaves the order inside each one as it was placed.
  const at = anchor && anchor.dayOfWeek === toDay ? toWeek.sessions.indexOf(anchor) : -1;
  if (at >= 0) toWeek.sessions.splice(at, 0, session);
  else toWeek.sessions.push(session);
  toWeek.sessions.sort((a, b) => a.dayOfWeek - b.dayOfWeek);

  return savePlan(plan).ok;
}

/**
 * Copies a session onto its own day, right after the original, and returns
 * the copy's index in the week (or null). The copy is a PLANNED session
 * whatever the original had lived: what was done, felt or noted belongs to
 * that one day and does not travel. Everything that describes the session,
 * the workout, its duration, its precision, its effort, does. A lock does
 * not: the copy is the one meant to be dragged to another day, and the
 * generator must be free to take it back.
 */
export function duplicateSession(
  planId: string,
  weekNumber: number,
  sessionIndex: number,
): number | null {
  const plans = getAllPlans();
  const plan = plans.find(p => p.id === planId);
  if (!plan) return null;

  const week = plan.weeks.find(w => w.weekNumber === weekNumber);
  const session = week?.sessions[sessionIndex];
  if (!week || !session) return null;

  const {
    status: _status,
    completedAt: _completedAt,
    actualDurationMin: _actualDurationMin,
    actualDistanceKm: _actualDistanceKm,
    rpe: _rpe,
    userNote: _userNote,
    skipReason: _skipReason,
    locked: _locked,
        recoverySlot: _recoverySlot,
    ...kept
  } = session;
  const copy: PlanSession = {
    ...kept,
    paceNotes: session.paceNotes?.map(n => ({ ...n })),
  };
  if (!copy.paceNotes) delete copy.paceNotes;

  week.sessions.splice(sessionIndex + 1, 0, copy);
  return savePlan(plan).ok ? sessionIndex + 1 : null;
}

export function deleteSessionFromPlan(
  planId: string,
  weekNumber: number,
  sessionIndex: number,
): boolean {
  const plans = getAllPlans();
  const plan = plans.find(p => p.id === planId);
  if (!plan) return false;

  const week = plan.weeks.find(w => w.weekNumber === weekNumber);
  if (!week) return false;

  if (sessionIndex < 0 || sessionIndex >= week.sessions.length) return false;

  week.sessions.splice(sessionIndex, 1);
  return savePlan(plan).ok;
}

/**
 * Fields a caller may overwrite alongside the workoutId when swapping a
 * session. Used by cross-discipline substitution to carry over the new
 * session's discipline + sessionType so the rest of the UI (icons,
 * filtering, audit) sees the correct sport.
 */
export type PlanSessionSwapOverrides = Partial<
  Pick<PlanSession, "sessionType" | "discipline" | "isKeySession" | "estimatedDurationMin">
>;

export function updatePlanSession(
  planId: string,
  weekNumber: number,
  sessionIndex: number,
  newWorkoutId: string,
  overrides?: PlanSessionSwapOverrides,
): boolean {
  const plans = getAllPlans();
  const planIdx = plans.findIndex(p => p.id === planId);
  if (planIdx === -1) return false;

  const plan = plans[planIdx];
  const week = plan.weeks.find(w => w.weekNumber === weekNumber);
  if (!week || sessionIndex >= week.sessions.length) return false;

  const session = week.sessions[sessionIndex];
  delete session.recoverySlot;
  session.workoutId = newWorkoutId;
  // The fields below were computed from the previous workout (and possibly a
  // different discipline). Reset them so any downstream reader recomputes from
  // the new workout's structure and the substituted discipline's pace engine.
  session.loadScore = undefined;
  session.scaledRepetitions = undefined;
  session.paceNotes = undefined;
  session.targetDistanceKm = undefined;
  session.targetDurationMin = undefined;
  if (overrides) {
    if (overrides.sessionType !== undefined) session.sessionType = overrides.sessionType;
    if (overrides.discipline !== undefined) session.discipline = overrides.discipline;
    if (overrides.isKeySession !== undefined) session.isKeySession = overrides.isKeySession;
    if (overrides.estimatedDurationMin !== undefined) {
      session.estimatedDurationMin = overrides.estimatedDurationMin;
    }
  }
  plans[planIdx] = plan;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
    return true;
  } catch {
    return false;
  }
}

// ── Session completion tracking ───────────────────────────────────

export interface SessionCompletionData {
  status: "planned" | "completed" | "skipped" | "modified";
  completedAt?: string;
  actualDurationMin?: number;
  actualDistanceKm?: number;
  rpe?: number; // 1-10
  userNote?: string;
  /** Kept only on a skipped session; any other status clears it. */
  skipReason?: SkipReason;
}

export function updateSessionCompletion(
  planId: string,
  weekNumber: number,
  sessionIndex: number,
  completion: SessionCompletionData,
): Outcome {
  const plans = getAllPlans();
  const planIdx = plans.findIndex(p => p.id === planId);
  if (planIdx === -1) return failed("notFound");

  const plan = plans[planIdx];
  const week = plan.weeks.find(w => w.weekNumber === weekNumber);
  if (!week || sessionIndex < 0 || sessionIndex >= week.sessions.length) return failed("notFound");

  const session = week.sessions[sessionIndex];
  session.status = completion.status;
  session.completedAt = completion.completedAt;
  session.actualDurationMin = completion.actualDurationMin;
  session.actualDistanceKm = completion.actualDistanceKm;
  session.skipReason = completion.status === "skipped" ? completion.skipReason : undefined;
  // Preserve existing RPE when cycling status (only overwrite if explicitly provided)
  if (completion.rpe !== undefined) {
    session.rpe = completion.rpe;
  }
  // User note: write whenever caller passes the key (even as empty string clears it)
  if (Object.prototype.hasOwnProperty.call(completion, "userNote")) {
    session.userNote = completion.userNote && completion.userNote.trim().length > 0
      ? completion.userNote.trim()
      : undefined;
  }

  plans[planIdx] = plan;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
    return OK;
  } catch (err) {
    return failed(err);
  }
}

export async function addSessionToPlan(
  planId: string,
  weekNumber: number,
  workoutId: string,
  dayOfWeek: number,
): Promise<boolean> {
  const plans = getAllPlans();
  const plan = plans.find(p => p.id === planId);
  if (!plan) return false;

  const week = plan.weeks.find(w => w.weekNumber === weekNumber);
  if (!week) return false;

  const newSession: PlanSession = {
    dayOfWeek,
    workoutId,
    sessionType: "endurance",
    isKeySession: false,
    estimatedDurationMin: 45,
  };

  const workout = await getWorkoutById(workoutId);
  if (workout) {
    newSession.sessionType = mapCategoryToSessionType(workout.category);
    newSession.estimatedDurationMin = workout.typicalDuration?.min || 45;
    newSession.isKeySession = ["threshold", "vma_intervals", "tempo"].includes(workout.category);
  }

  week.sessions.push(newSession);
  week.sessions.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  return savePlan(plan).ok;
}

/**
 * Poser une séance déjà composée dans la semaine `weekNumber` d'un plan, à sa
 * place dans l'ordre des jours. `addSessionToPlan` ne connaît qu'un id et
 * refabrique la séance depuis le gabarit de course ; ici la séance arrive
 * entière (discipline, précision, durée), telle que `sessionFromWorkout` ou
 * `makeActivitySession` l'ont écrite. Rend l'index de la séance posée, ou
 * `null`.
 */
export function pushSessionToPlan(
  planId: string,
  weekNumber: number,
  session: PlanSession,
): number | null {
  const plans = getAllPlans();
  const plan = plans.find(p => p.id === planId);
  if (!plan) return null;
  const week = plan.weeks.find(w => w.weekNumber === weekNumber);
  if (!week) return null;
  week.sessions.push(session);
  week.sessions.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  return savePlan(plan).ok ? week.sessions.indexOf(session) : null;
}

// ── Cross-training ──────────────────────────────────────────────────

export function addCrossTraining(
  planId: string,
  weekNumber: number,
  session: CrossTrainingSession
): boolean {
  const plan = getPlan(planId);
  if (!plan) return false;
  const week = plan.weeks.find((w) => w.weekNumber === weekNumber);
  if (!week) return false;
  if (!week.crossTraining) week.crossTraining = [];
  week.crossTraining.push(session);
  week.crossTraining.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  return savePlan(plan).ok;
}

export function deleteCrossTraining(
  planId: string,
  weekNumber: number,
  sessionId: string
): boolean {
  const plan = getPlan(planId);
  if (!plan) return false;
  const week = plan.weeks.find((w) => w.weekNumber === weekNumber);
  if (!week?.crossTraining) return false;
  week.crossTraining = week.crossTraining.filter((s) => s.id !== sessionId);
  return savePlan(plan).ok;
}

// ── Unavailabilities ───────────────────────────────────────────────

export function updateUnavailabilities(
  planId: string,
  unavailabilities: import("@/types/plan").Unavailability[],
): boolean {
  const plans = getAllPlans();
  const plan = plans.find(p => p.id === planId);
  if (!plan) return false;
  plan.config.unavailabilities = unavailabilities;
  return savePlan(plan).ok;
}

// ── Fusionner une semaine seule dans un plan ───────────────────────

export type MergeWeekMode = "add" | "replace";

/**
 * Copier les séances d'une semaine seule dans la semaine `weekNumber` d'un
 * plan. La semaine seule n'est pas touchée : c'est un gabarit, on le REJOUE
 * dans le plan, on ne le déplace pas.
 *
 * Deux modes, et le second est explicite parce qu'il efface :
 * - `add`, le plan garde ses séances et reçoit celles de la semaine à côté,
 *   c'est le renforcement posé sur une semaine de course ;
 * - `replace`, les séances du plan cette semaine-là partent, et la semaine
 *   seule prend leur place, c'est la décharge qu'on substitue.
 *
 * Ce qui traverse : tout ce qui DÉCRIT la séance (gabarit, durée, précision,
 * discipline, effort prévu). Ce qui ne traverse pas : ce qui a été VÉCU
 * (statut, clôture, ressenti, note) et le verrou du générateur, qui n'ont de
 * sens que dans la semaine où ils ont été écrits. Le tout sous un instantané
 * d'annulation : `replace` est le seul geste de ce module qui retire des
 * séances non closes en nombre, il doit se défaire d'un tap.
 */
export function mergeWeekIntoPlan(
  planId: string,
  weekNumber: number,
  weekId: string,
  mode: MergeWeekMode,
  labels: { label: string; labelEn: string } & Partial<Record<`label${string}`, string>>,
): boolean {
  const week = getPlan(weekId);
  if (!week || week.config.isSingleWeek !== true) return false;
  return mergeSessionsIntoPlanWeek(planId, weekNumber, week.weeks[0]?.sessions ?? [], mode, labels);
}

/**
 * Ajoute des séances à une semaine du plan, en les ajoutant aux siennes ou en
 * les remplaçant. C'est le geste de `mergeWeekIntoPlan`, ouvert aux semaines
 * qui ne sont pas enregistrées : une semaine du catalogue s'ajoute au plan
 * sans passer par Mes semaines. Ce qui décrit la séance est copié ; ce qui a
 * été vécu (statut, durée réelle, RPE, note) et le verrou ne le sont pas.
 * Écrit sous `withUndoSnapshot`, donc annulable depuis la page du plan.
 */
export function mergeSessionsIntoPlanWeek(
  planId: string,
  weekNumber: number,
  source: readonly PlanSession[],
  mode: MergeWeekMode,
  labels: { label: string; labelEn: string } & Partial<Record<`label${string}`, string>>,
): boolean {
  return withUndoSnapshot(planId, "merge_week", labels.label, labels.labelEn, (plan) => {
    const target = plan.weeks.find(w => w.weekNumber === weekNumber);
    if (!target) throw new Error("week not in plan");
    const copies: PlanSession[] = source.map(session => {
      const {
        status: _status,
        completedAt: _completedAt,
        actualDurationMin: _actualDurationMin,
        actualDistanceKm: _actualDistanceKm,
        rpe: _rpe,
        userNote: _userNote,
        skipReason: _skipReason,
        locked: _locked,
        recoverySlot: _recoverySlot,
        ...kept
      } = session;
      const copy: PlanSession = { ...kept, paceNotes: session.paceNotes?.map(n => ({ ...n })) };
      if (!copy.paceNotes) delete copy.paceNotes;
      return copy;
    });
    target.sessions = (mode === "replace" ? copies : [...target.sessions, ...copies]).sort(
      (a, b) => a.dayOfWeek - b.dayOfWeek,
    );
    return [];
  }, labels);
}

// ── Undo last change ───────────────────────────────────────────────

export function undoLastChange(planId: string): boolean {
  const plans = getAllPlans();
  const planIdx = plans.findIndex(p => p.id === planId);
  if (planIdx === -1) return false;
  const plan = plans[planIdx];
  if (!plan._lastUndoableChange?.before) return false;
  // Restore the snapshot but keep the same ID
  const restored = plan._lastUndoableChange.before;
  restored._lastUndoableChange = undefined;
  plans[planIdx] = restored;
  try {
    localStorage.setItem("zoned-plans", JSON.stringify(plans));
    return true;
  } catch {
    return false;
  }
}

/**
 * Execute a plan mutation wrapped in an undo snapshot.
 * Clones the plan before mutation, runs the mutator, stores the snapshot, and saves.
 */
export function withUndoSnapshot(
  planId: string,
  kind: PlanUndoableChange["kind"],
  label: string,
  labelEn: string,
  mutator: (plan: TrainingPlan) => AutoChange[],
  localizedLabels?: Partial<Record<`label${string}`, string>>,
): boolean {
  const plans = getAllPlans();
  const planIdx = plans.findIndex(p => p.id === planId);
  if (planIdx === -1) return false;

  const plan = plans[planIdx];
  const before = structuredClone(plan);

  let changes: AutoChange[];
  try {
    changes = mutator(plan);
  } catch {
    // Le mutateur a refusé : rien n'est écrit, et le plan lu reste intact
    // pour l'appelant puisque `getAllPlans` relit le stockage.
    return false;
  }

  plan._lastUndoableChange = {
    at: new Date().toISOString(),
    kind,
    label,
    labelEn,
    ...copyLanguages(localizedLabels, "label"),
    before,
    changes,
  };

  plans[planIdx] = plan;
  try {
    localStorage.setItem("zoned-plans", JSON.stringify(plans));
    return true;
  } catch {
    return false;
  }
}
