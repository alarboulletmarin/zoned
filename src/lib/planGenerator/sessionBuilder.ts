import { LANGUAGES, isOptional, type LanguageRegistry } from "@/i18n/languages";
import { extraLanguages, pickLocaleValue } from "@/lib/i18n-utils";
/**
 * Session Builder, Workout selection + scaling + pace annotation
 *
 * Replaces the simple "select a template and estimate duration" approach
 * with a multi-step builder that:
 * 1. Selects the best workout template (reuses selector filtering)
 * 2. Scales the workout based on intra-phase progression
 * 3. Annotates every block with personalized paces from paceEngine
 * 4. Computes accurate duration from user-specific paces
 * 5. Calculates load score for 80/20 validation
 *
 * References:
 * - Daniels, J. (2014). VDOT-based training intensities
 * - Billat, V. (2001). Optimal interval protocols for VO2max
 * - Pfitzinger, P. (2009). Progressive session design
 */

import type {
  WorkoutTemplate,
  WorkoutBlock,
  Difficulty,
  TrainingPhase,
  SessionType,
} from "@/types";
import type { RaceDistance, PlanSession, PaceNote, TrainingPlan } from "@/types/plan";
import { RACE_DISTANCE_META } from "@/types/plan";
import { practiceFromRaceDistance } from "@/types/practice";
import { parseZoneSpan } from "@/types";
import type { WeekSlot } from "./weekTemplate";
import type { TrainingPaces } from "./paceEngine";
import {
  sessionTypeToIntensity,
  computeBlockLoad,
  formatPaceRange,
  type DanielsIntensity,
} from "./paceEngine";
import { planPaces, racePaceFor, type RacePace } from "./goalCalibration";
import { isHillyTemplate, selectWorkout } from "./selector";
import { MAX_LONG_RUN_MINUTES } from "./longRunProgression";
import { getPlanMonday, getSessionCalendarDate, isoDateOnly } from "@/lib/planDates";
import { shownRepetitions, withRepetitions } from "@/lib/planSessionWorkout";
import { getStructuredWorkoutDurationSeconds } from "@/lib/workoutStructure";
import { sessionDiscipline } from "@/lib/planStats";

// ── Types ──────────────────────────────────────────────────────

export interface SessionBuildResult {
  session: PlanSession;
  workout: WorkoutTemplate;
}

export interface SessionBuildContext {
  slot: WeekSlot;
  phase: TrainingPhase;
  weekInPhase: number;        // 0-based index within phase
  totalPhaseWeeks: number;    // total weeks in this phase
  volumePercent: number;
  difficulty: Difficulty;
  raceDistance: RaceDistance;
  allWorkouts: WorkoutTemplate[];
  usedWorkoutIds: string[];
  /** Workouts already placed in the current week, never reuse them */
  excludeWorkoutIds?: string[];
  paces: TrainingPaces;
  /** Pace of the race sessions, see goalCalibration.ts */
  racePace?: RacePace;
  elevationGain?: number;
  targetLongRunKm?: number;   // From longRunProgression
  targetLongRunMin?: number;
  daysPerWeek?: number;
  /**
   * Rough duration an easy/recovery session should land on this week.
   * Lets low-volume weeks pick short templates instead of picking a 90-minute
   * one and relying on the volume fit to cut it in half afterwards.
   */
  targetEasyMin?: number;
}

// ── Zone mapping ────────────────────────────────────────────────

/**
 * Highest zone referenced by a zone string.
 *
 * Zone strings are free-form in the catalogue ("Z4", "Z1-Z2", "Z5+", "Z4→Z5+"),
 * so a lookup table silently missed the extended forms and fell back to Z2,
 * which annotated VO2max sets with easy pace and costed them at easy pace too.
 *
 * Delegates to the shared parser rather than mirroring it: this was the last
 * of three private copies, and they disagreed on the same input.
 */
function parseZoneNumber(zone: string | undefined): number | null {
  return parseZoneSpan(zone)?.max ?? null;
}

export const INTENSITY_TO_ZONE: Record<DanielsIntensity, number> = {
  E: 2, M: 3, T: 4, I: 5, R: 6,
};

const INTENSITY_LABELS: Record<DanielsIntensity, { fr: string; en: string; it: string; es: string; de: string }> = {
  E: { fr: "Allure endurance", en: "Easy pace", it: "Ritmo facile", es: "Ritmo suave", de: "Lockeres Tempo" },
  M: { fr: "Allure marathon", en: "Marathon pace", it: "Ritmo maratona", es: "Ritmo de maratón", de: "Marathontempo" },
  T: { fr: "Allure seuil", en: "Threshold pace", it: "Ritmo soglia", es: "Ritmo umbral", de: "Schwellentempo" },
  I: { fr: "Allure VMA", en: "VO2max pace", it: "Ritmo VO2max", es: "Ritmo VO2máx", de: "VO2max-Tempo" },
  R: { fr: "Allure vitesse", en: "Repetition pace", it: "Ritmo ripetute", es: "Ritmo de repeticiones", de: "Wiederholungstempo" },
};

const RACE_PACE_LABEL = { fr: "Allure course", en: "Race pace", it: "Ritmo gara", es: "Ritmo de carrera", de: "Wettkampftempo" };

function noteIntensity(zone: string): DanielsIntensity | undefined {
  if (Object.hasOwn(INTENSITY_LABELS, zone)) return zone as DanielsIntensity;
  const number = parseZoneNumber(zone);
  return number === null ? undefined : zoneToIntensity(number);
}

/** Nobody holds a pace on a watch for thirty seconds: a beginner's pick-ups go by feel. */
export const BY_FEEL = {
  paceNotes: undefined,
  notes: "Plus vif que ton footing, sans sprinter",
  notesEn: "Livelier than your easy run, not a sprint",
  notesIt: "Più vivace della tua corsa facile, senza sprintare",
  notesEs: "Más vivo que tu rodaje, sin esprintar",
  notesDe: "Lebhafter als dein lockerer Lauf, kein Sprint",
};

/** The same for the other harder sessions of a runner who told us neither a time nor a VMA. */
export const BY_EFFORT_ALONE = {
  steady: {
    paceNotes: undefined,
    notes: "Un peu plus vite que ton footing : tu peux encore dire une phrase courte",
    notesEn: "A little faster than your easy run: you can still say a short sentence",
    notesIt: "Un po' più veloce della tua corsa facile: riesci ancora a dire una frase breve",
    notesEs: "Un poco más rápido que tu rodaje: todavía puedes decir una frase corta",
    notesDe: "Etwas schneller als dein lockerer Lauf: Ein kurzer Satz geht noch",
  },
  steadyBlocks: {
    paceNotes: undefined,
    notes: "Les blocs un peu plus vite que ton footing : tu peux encore dire une phrase courte",
    notesEn: "The blocks a little faster than your easy run: you can still say a short sentence",
    notesIt: "I blocchi un po' più veloci della tua corsa facile: riesci ancora a dire una frase breve",
    notesEs: "Los bloques un poco más rápidos que tu rodaje: todavía puedes decir una frase corta",
    notesDe: "Die Blöcke etwas schneller als dein lockerer Lauf: Ein kurzer Satz geht noch",
  },
  hour: {
    paceNotes: undefined,
    notes: "Soutenu et régulier : l'allure que tu pourrais tenir une heure",
    notesEn: "Hard but even: the pace you could hold for an hour",
    notesIt: "Sostenuto e regolare: il ritmo che potresti tenere per un'ora",
    notesEs: "Sostenido y regular: el ritmo que podrías mantener una hora",
    notesDe: "Zügig und gleichmäßig: das Tempo, das du eine Stunde halten könntest",
  },
  race: {
    paceNotes: undefined,
    notes: "Dur mais régulier, du premier au dernier bloc. Note ton allure : c'est ton repère pour la fois suivante",
    notesEn: "Hard but even, from the first block to the last. Write your pace down: it is your guide for next time",
    notesIt: "Duro ma regolare, dal primo all'ultimo blocco. Annota il tuo ritmo: è il tuo riferimento per la prossima volta",
    notesEs: "Duro pero regular, del primer bloque al último. Anota tu ritmo: es tu referencia para la próxima vez",
    notesDe: "Hart, aber gleichmäßig, vom ersten bis zum letzten Block. Notiere dein Tempo: Es ist dein Anhaltspunkt fürs nächste Mal",
  },
  fast: {
    paceNotes: undefined,
    notes: "Vite, mais au même rythme de la première à la dernière",
    notesEn: "Fast, but at the same pace from the first one to the last",
    notesIt: "Veloce, ma allo stesso ritmo dalla prima all'ultima",
    notesEs: "Rápido, pero al mismo ritmo de la primera a la última",
    notesDe: "Schnell, aber von der ersten bis zur letzten im gleichen Tempo",
  },
};

/** How the notes of a session run by effort start: a new VMA gives it no pace. */
const BY_EFFORT = ["Effort en montée :", BY_FEEL.notes, ...Object.values(BY_EFFORT_ALONE).map((e) => e.notes)];

/** Met à jour les allures prescrites sans déplacer les séances ni refaire le plan. */
export function applyPlanVma(plan: TrainingPlan, vma: number, today: string, registry: LanguageRegistry = LANGUAGES): TrainingPlan {
  const paces = planPaces({ ...plan.config, vma });
  const { raceDistance, runnerLevel, targetPaceMinKm } = plan.config;
  const racePace = raceDistance && racePaceFor(paces, raceDistance, runnerLevel, targetPaceMinKm);
  const monday = getPlanMonday(plan);
  const weeks = plan.weeks.map((week) => ({
    ...week,
    sessions: week.sessions.map((session) => {
      if (
        (session.status && session.status !== "planned") ||
        session.workoutId.startsWith("__") ||
        sessionDiscipline(session) !== "running" ||
        (plan.config.startDate && isoDateOnly(getSessionCalendarDate(monday, week.weekNumber, session.dayOfWeek)) < today)
      ) return session;

      if (BY_EFFORT.some((start) => session.notes?.startsWith(start))) return session;

      const paceNotes = session.paceNotes?.map((note) => {
        const intensity = noteIntensity(note.zone);
        if (!intensity) return note;
        const { min, max } = (note.race && racePace) || paces[intensity];
        return { ...note, paceMinKm: min, paceMaxKm: max };
      });
      const fallback = sessionTypeToIntensity(session.sessionType, plan.config.raceDistance);
      const rewrite = (notes: string | undefined, language: "fr" | "en") => {
        const lines = notes?.split("\n").filter(Boolean) ?? [];
        const colon = pickLocaleValue({ fr: " : ", en: ": " }, language);
        const racePrefix = RACE_PACE_LABEL[language] + colon;
        const isRacePace = lines[0]?.startsWith(racePrefix);
        if (isRacePace) lines.shift();
        if (racePace && isRacePace) return [`${racePrefix}${formatPaceRange(racePace)}/km`, ...lines].join("\n");
        const identified = (Object.keys(INTENSITY_LABELS) as DanielsIntensity[]).find((key) => {
          const prefix = INTENSITY_LABELS[key][language] + colon;
          const line = lines[0];
          return line?.startsWith(prefix) && /^\d+:\d{2} - \d+:\d{2}\/km$/.test(line.slice(prefix.length));
        });
        if (identified) lines.shift();
        const intensity = identified ?? fallback;
        const label = INTENSITY_LABELS[intensity][language];
        return [`${label}${colon}${formatPaceRange(paces[intensity])}/km`, ...lines].join("\n");
      };
      const notes = rewrite(session.notes, "fr");
      // An optional language has no label table: its pace follows the French one,
      // its words stay. A pace that is not the plan's is dropped for the fallback.
      const pace = /\d+:\d{2} - \d+:\d{2}\/km$/;
      const before = session.notes?.split("\n")[0].match(pace)?.[0];
      const now = notes.split("\n")[0].match(pace)?.[0] ?? "";
      const racePrefix = `${RACE_PACE_LABEL.fr} : `;
      const lostRacePace = !!session.notes?.startsWith(racePrefix) && !notes.startsWith(racePrefix);
      const follow = (text: string | undefined) => {
        if (!text || lostRacePace) return undefined;
        const [first, ...rest] = text.split("\n");
        const own = first.match(pace)?.[0];
        if (own !== before) return undefined;
        return (own ? [first.replace(pace, now), ...rest] : [now, text]).join("\n");
      };
      const optional = Object.fromEntries(Object.entries(registry).filter(([code]) => isOptional(code)).map(([, { suffix }]) =>
        [`notes${suffix}`, follow((session as unknown as Record<string, string | undefined>)[`notes${suffix}`])]));
      return { ...session, ...optional, paceNotes, notes, notesEn: rewrite(session.notesEn, "en") };
    }),
  }));
  return { ...plan, config: { ...plan.config, vma }, weeks };
}

// ── Main builder ────────────────────────────────────────────────

/**
 * Build a complete plan session: select workout, scale it, annotate paces,
 * compute load.
 */
export function buildSession(ctx: SessionBuildContext): SessionBuildResult | null {
  // Step 1: Select the best workout template, unless the slot already names it
  const written = ctx.allWorkouts.find((w) => w.id === ctx.slot.workoutId);
  const selection = written ? { workoutId: written.id, sessionType: written.sessionType } : selectWorkout(
    ctx.slot,
    ctx.phase,
    ctx.difficulty,
    ctx.raceDistance,
    ctx.allWorkouts,
    ctx.usedWorkoutIds,
    ctx.volumePercent,
    ctx.elevationGain,
    ctx.daysPerWeek ?? 5,
    ctx.excludeWorkoutIds ?? [],
    ctx.slot.slotType === "long_run"
      ? ctx.targetLongRunMin
      : (ctx.slot.slotType === "easy" || ctx.slot.slotType === "recovery")
        ? ctx.targetEasyMin
        : undefined,
  );

  if (!selection) return null;

  // Find the full workout object
  const template = ctx.allWorkouts.find(w => w.id === selection.workoutId);
  if (!template) return null;
  const workout = withRepetitions(template, ctx.slot.repetitions);

  // Race sessions, and the marathon blocks of a marathon plan's long runs,
  // are run at the runner's race pace, not at the zone the
  // catalogue wrote them in.
  const racePace = selection.sessionType === "race_specific"
    || (ctx.raceDistance === "marathon" && ctx.slot.slotType === "long_run")
    ? ctx.racePace
    : undefined;
  const paces = racePace ? { ...ctx.paces, [racePace.intensity]: racePace } : ctx.paces;

  // Step 2: Calculate intra-phase progression (0.0 → 1.0)
  const progression = ctx.totalPhaseWeeks > 1
    ? ctx.weekInPhase / (ctx.totalPhaseWeeks - 1)
    : 0.5;

  // Step 3: Scale the workout (reps, duration, distance), a written one already is
  const scaledReps = written ? null : scaleWorkout(workout, progression);

  // Step 4: Compute pace-aware duration AND distance (breakdown for volume scaling)
  const dur = estimatePaceAwareEffort(workout, paces, scaledReps);

  // Apply volume scaling to main set only (warmup/cooldown unchanged). A written
  // session is run whole, with the breaks the block estimate leaves out.
  const volumeScale = written ? 1 : ctx.volumePercent / 100;
  const breaksMin = written ? Math.max(0, getStructuredWorkoutDurationSeconds(workout) / 60 - dur.totalMin) : 0;
  const scaledTotal = Math.round(dur.warmupMin + dur.mainMin * volumeScale + dur.cooldownMin + breaksMin);
  const scaledKm = dur.warmupKm + dur.mainKm * volumeScale + dur.cooldownKm
    + breaksMin / ((ctx.paces.E.min + ctx.paces.E.max) / 2);

  // Step 5: Build pace notes
  const paceNotes = buildPaceNotes(workout, paces, racePace?.intensity);

  // Step 6: Compute load score (based on full duration, not volume-scaled).
  // Use the type that actually matched, which may be a fallback of the slot.
  const sessionType = selection.sessionType;
  const intensity = sessionTypeToIntensity(sessionType, ctx.raceDistance);
  const zone = INTENSITY_TO_ZONE[intensity];
  const loadScore = computeBlockLoad(dur.totalMin, zone);

  // Step 7: Build session notes.
  // Quote the hardest pace the main set actually calls for, not the one implied
  // by the session type: fartlek maps to I, yet most fartlek templates top out
  // at Z4, so the note read "Allure VMA" above threshold-pace blocks.
  // An easy day quotes its easy pace, and a long run nothing above marathon or
  // race pace: "14.5 km, repetition pace" was an easy run with seven strides.
  const INTENSITY_RANK: DanielsIntensity[] = ["E", "M", "T", "I", "R"];
  const isEasyDay = sessionType === "endurance" || sessionType === "recovery";
  const quotable = paceNotes.filter((n) =>
    isEasyDay ? n.zone === "E" : sessionType !== "long_run" || n.race || n.zone === "E" || n.zone === "M");
  const hardestFromBlocks = quotable.reduce<DanielsIntensity | null>((hardest, n) => {
    const candidate = n.zone as DanielsIntensity;
    if (!INTENSITY_RANK.includes(candidate)) return hardest;
    if (!hardest) return candidate;
    return INTENSITY_RANK.indexOf(candidate) > INTENSITY_RANK.indexOf(hardest) ? candidate : hardest;
  }, null);

  const notesParts = buildSessionNotes(
    sessionType,
    paces,
    ctx.elevationGain,
    hardestFromBlocks,
    ctx.raceDistance,
    racePace?.intensity,
    isHillyTemplate(workout),
  );

  // Assemble the session.
  // A key_quality slot filled with an easy-run fallback is not a key session,
  // labelling it as one misrepresents the week's hard/easy balance.
  const QUALITY_TYPES = new Set([
    "vo2max", "threshold", "tempo", "hills", "fartlek", "race_specific", "speed", "intervals",
  ]);
  const session: PlanSession = {
    dayOfWeek: ctx.slot.dayOfWeek,
    workoutId: workout.id,
    sessionType,
    isKeySession: ctx.slot.slotType === "key_quality" && QUALITY_TYPES.has(sessionType),
    estimatedDurationMin: Math.max(20, scaledTotal),
    notes: notesParts.notes,
    notesEn: notesParts.notesEn,
    notesIt: notesParts.notesIt,
    notesEs: notesParts.notesEs,
    notesDe: notesParts.notesDe,
    // v2 fields
    targetDurationMin: Math.max(20, written ? scaledTotal : dur.totalMin),
    loadScore: Math.round(loadScore * 10) / 10,
    // Uphill the note says to go by effort: no pace next to it
    paceNotes: isHillyTemplate(workout) ? undefined : paceNotes,
    scaledRepetitions: ctx.slot.repetitions ?? scaledReps ?? undefined,
  };

  // Long run: override duration with targetLongRunKm-based estimate
  // The workout template duration is often too short for the actual target distance
  if (ctx.slot.slotType === "long_run" && ctx.targetLongRunKm && ctx.targetLongRunKm > 0) {
    session.targetDistanceKm = ctx.targetLongRunKm;
    let longRunDurationFromTarget = ctx.targetLongRunMin
      ?? Math.round(ctx.targetLongRunKm * ((ctx.paces.E.min + ctx.paces.E.max) / 2));
    // Trail: the long run is prescribed in time and climb, not just km. The
    // climb target follows the race's own gain per km, and the duration
    // accounts for it (about 6 min per 100 m of climb).
    const climb = trailLongRunClimb(ctx.raceDistance, ctx.elevationGain, ctx.targetLongRunKm);
    if (climb) {
      // The climb counts against the same duration cap as the km: a 40 km
      // mountain long run with 1000 m of climb is shortened, not lengthened
      // to five hours.
      const cap = MAX_LONG_RUN_MINUTES[ctx.raceDistance];
      if (longRunDurationFromTarget + climb.extraMinutes > cap) {
        const ratio = Math.max(0.5, (cap - climb.extraMinutes) / longRunDurationFromTarget);
        const km = Math.round(ctx.targetLongRunKm * ratio * 2) / 2;
        session.targetDistanceKm = km;
        longRunDurationFromTarget = Math.round(longRunDurationFromTarget * ratio);
        longRunDurationFromTarget += trailLongRunClimb(ctx.raceDistance, ctx.elevationGain, km)?.extraMinutes ?? 0;
      } else {
        longRunDurationFromTarget += climb.extraMinutes;
      }
    }
    // The distance sets the duration. Keeping the template's length when it was
    // longer prescribed 97 minutes for 9 km (#219).
    session.targetDurationMin = longRunDurationFromTarget;
    session.estimatedDurationMin = Math.max(20, longRunDurationFromTarget);
    // Recompute the load on the duration actually prescribed. Keeping the
    // template's score made a 174-minute long run cost the same as a 79-minute
    // one, which reported week 1 as harder than the peak week.
    session.loadScore = Math.round(
      computeBlockLoad(session.estimatedDurationMin, zone) * 10,
    ) / 10;
  }

  // Estimate distance for all running sessions that don't already have it.
  // The distance comes from the block-level breakdown (warmup/cooldown and
  // interval recoveries run at easy pace), never from applying the session's
  // peak intensity to its whole duration.
  const NON_RUNNING_TYPES = new Set(["strength", "cycling", "swimming", "yoga", "cross_training"]);
  if (!session.targetDistanceKm && !NON_RUNNING_TYPES.has(session.sessionType)) {
    // If the duration was clamped up to the 20min floor, scale distance with it
    const km = scaledTotal > 0
      ? scaledKm * (session.estimatedDurationMin / scaledTotal)
      : session.estimatedDurationMin / ((ctx.paces.E.min + ctx.paces.E.max) / 2);
    session.targetDistanceKm = Math.round(km * 2) / 2; // round to 0.5km
  }

  return { session, workout };
}

// ── Trail climb ─────────────────────────────────────────────────

export const isTrailDistance = (raceDistance: RaceDistance): boolean => practiceFromRaceDistance(raceDistance) !== "road";
/** Extra minutes per 100 m of climb at easy effort */
const MINUTES_PER_100M_CLIMB = 6;

/** Minutes each km of the long run takes on top of the easy pace, for its climb */
export const climbMinutesPerKm = (raceDistance: RaceDistance, elevationGain = 0): number =>
  isTrailDistance(raceDistance)
    ? ((elevationGain / RACE_DISTANCE_META[raceDistance].distanceKm) * MINUTES_PER_100M_CLIMB) / 100 : 0;

function trailLongRunClimb(
  raceDistance: RaceDistance,
  elevationGain: number | undefined,
  longRunKm: number,
): { gainM: number; extraMinutes: number } | null {
  if (!isTrailDistance(raceDistance) || !elevationGain || elevationGain <= 0) return null;
  const raceKm = RACE_DISTANCE_META[raceDistance]?.distanceKm ?? 0;
  if (raceKm <= 0) return null;
  const gainM = Math.round((longRunKm * (elevationGain / raceKm)) / 50) * 50;
  if (gainM <= 0) return null;
  return { gainM, extraMinutes: Math.round(longRunKm * climbMinutesPerKm(raceDistance, elevationGain)) };
}

// ── Scaling ─────────────────────────────────────────────────────

/**
 * Scale a workout's main set based on intra-phase progression.
 * Returns the scaled repetition count, or null if no scaling rules.
 *
 * Example: VMA-001 has scaling { progressionType: "reps", minValue: 8, maxValue: 14, stepSize: 2 }
 * At progression 0.5 → 8 + (14-8) * 0.5 = 11, rounded to step → 10 or 12
 */
function scaleWorkout(workout: WorkoutTemplate, progression: number): number | null {
  const scaling = workout.scaling;
  // The other kinds count minutes: 20 minutes of threshold read "20 repetitions".
  if (scaling?.progressionType !== "reps") return null;

  const range = scaling.maxValue - scaling.minValue;
  const rawValue = scaling.minValue + range * progression;

  // Round to step size if specified
  if (scaling.stepSize && scaling.stepSize > 0) {
    const steps = Math.round((rawValue - scaling.minValue) / scaling.stepSize);
    return scaling.minValue + steps * scaling.stepSize;
  }

  return Math.round(rawValue);
}

// ── Pace-aware duration estimation ──────────────────────────────

/**
 * Estimate workout duration and distance using actual user paces instead of a
 * hardcoded 5min/km. Distance is accumulated block by block: efforts run at
 * their own zone pace, recoveries and rests at easy pace. Applying the peak
 * intensity to the whole session would badly overstate weekly km.
 * Falls back to typicalDuration for workouts without block data.
 */
interface EffortBreakdown {
  warmupMin: number;
  warmupKm: number;
  mainMin: number;
  mainKm: number;
  cooldownMin: number;
  cooldownKm: number;
  totalMin: number;
}

interface BlockEffort {
  min: number;
  km: number;
}

const NO_DATA: BlockEffort = { min: -1, km: 0 };

function estimatePaceAwareEffort(
  workout: WorkoutTemplate,
  paces: TrainingPaces,
  scaledReps: number | null,
): EffortBreakdown {
  const warmup = estimateBlocksEffort(workout.warmupTemplate || [], paces, null);
  const cooldown = estimateBlocksEffort(workout.cooldownTemplate || [], paces, null);

  const mainBlocks = workout.mainSetTemplate || [];
  const main = mainBlocks.length > 0
    ? estimateBlocksEffort(mainBlocks, paces, scaledReps)
    : NO_DATA;

  const wMin = warmup.min >= 0 ? warmup.min : 0;
  const cMin = cooldown.min >= 0 ? cooldown.min : 0;

  if (main.min >= 0) {
    return {
      warmupMin: wMin,
      warmupKm: warmup.min >= 0 ? warmup.km : 0,
      mainMin: main.min,
      mainKm: main.km,
      cooldownMin: cMin,
      cooldownKm: cooldown.min >= 0 ? cooldown.km : 0,
      totalMin: Math.round(wMin + main.min + cMin),
    };
  }

  // Fallback to typicalDuration, assume easy pace for the whole session
  const avg = (workout.typicalDuration.min + workout.typicalDuration.max) / 2;
  const easyPace = (paces.E.min + paces.E.max) / 2;
  return {
    warmupMin: 0,
    warmupKm: 0,
    mainMin: avg,
    mainKm: avg / easyPace,
    cooldownMin: 0,
    cooldownKm: 0,
    totalMin: Math.round(avg),
  };
}

/**
 * Sum duration and distance over a group of blocks.
 */
function estimateBlocksEffort(
  blocks: WorkoutBlock[],
  paces: TrainingPaces,
  scaledReps: number | null,
): BlockEffort {
  let totalMin = 0;
  let totalKm = 0;
  let hasData = false;

  for (const block of blocks) {
    const effort = estimateSingleBlockEffort(block, paces, scaledReps);
    if (effort.min > 0) {
      totalMin += effort.min;
      totalKm += effort.km;
      hasData = true;
    }
  }

  return hasData ? { min: totalMin, km: totalKm } : NO_DATA;
}

/**
 * Estimate duration and distance of a single block using pace-aware calculations.
 */
function estimateSingleBlockEffort(
  block: WorkoutBlock,
  paces: TrainingPaces,
  scaledReps: number | null,
): BlockEffort {
  // Only apply scaledReps to blocks that already have repetitions defined
  // (scaledReps overrides the rep count for the scaled block, not all blocks)
  const reps = (block.repetitions && scaledReps) ? scaledReps : (block.repetitions ?? 1);
  const sets = block.sets ?? 1;
  const easyPace = (paces.E.min + paces.E.max) / 2;

  // Duration-based blocks (steady-state efforts)
  if (block.durationMin) {
    const min = block.durationMin * reps * sets;
    return { min, km: min / getPaceForBlock(block, paces) };
  }

  // Distance-based blocks (intervals), use pace-aware estimation
  if (block.distanceM || block.distanceKm) {
    const distanceKm = block.distanceKm ?? ((block.distanceM ?? 0) / 1000);
    if (distanceKm <= 0) return { min: 0, km: 0 };

    // Determine pace from zone or intensityType
    const paceMinKm = getPaceForBlock(block, paces);
    const runTimeMin = distanceKm * paceMinKm;

    // Recovery time between reps, covered at easy pace
    let recoveryMin = 0;
    if (block.recovery || block.rest) {
      recoveryMin = estimateRecoveryTime(block, runTimeMin);
    }

    // Rest between sets
    let setBetweenRest = 0;
    if (sets > 1 && block.restBetweenSets) {
      setBetweenRest = parseRestDuration(block.restBetweenSets) * (sets - 1);
    }

    return {
      min: (runTimeMin + recoveryMin) * reps * sets + setBetweenRest,
      km: (distanceKm + recoveryMin / easyPace) * reps * sets + setBetweenRest / easyPace,
    };
  }

  // Rep-only blocks (no distance/duration), parse rep duration from description
  if (reps > 1) {
    const repDurationMin = parseRepDuration(block);
    const recoveryMin = block.recovery || block.rest
      ? estimateRecoveryTime(block, repDurationMin)
      : 0;

    // Rest between sets
    let setBetweenRest = 0;
    if (sets > 1 && block.restBetweenSets) {
      setBetweenRest = parseRestDuration(block.restBetweenSets) * (sets - 1);
    } else if (sets > 1) {
      setBetweenRest = 3 * (sets - 1); // default 3min between sets
    }

    const effortPace = getPaceForBlock(block, paces);
    return {
      min: (repDurationMin + recoveryMin) * reps * sets + setBetweenRest,
      km: (repDurationMin / effortPace + recoveryMin / easyPace) * reps * sets
        + setBetweenRest / easyPace,
    };
  }

  return { min: 0, km: 0 };
}

/**
 * Parse rep duration from block description (e.g., "20s VMA / 20s récup" → 0.33min)
 */
function parseRepDuration(block: WorkoutBlock): number {
  const desc = [(block.description || ""), (block.descriptionEn || ""), ...extraLanguages(block, "description")].join(" ");

  // Match patterns like "20s", "30s", "45s", "1min", "2min", "3min"
  const secMatch = desc.match(/(\d+)\s*s(?:ec)?\s+(?:VMA|VO2|vite|fast|effort|sprint)/i);
  if (secMatch) return parseInt(secMatch[1]) / 60;

  // Match "Xs/Xs" pattern (e.g., "20/20", "30/30", "45/15")
  const ratioMatch = desc.match(/(\d+)\s*\/\s*(\d+)/);
  if (ratioMatch) {
    const effortSec = parseInt(ratioMatch[1]);
    if (effortSec <= 120) return effortSec / 60; // Only for short intervals
  }

  // Match "Xmin" effort blocks
  const minMatch = desc.match(/(\d+)\s*min\s+(?:VMA|VO2|vite|fast|effort|at)/i);
  if (minMatch) return parseInt(minMatch[1]);

  // Fallback based on whether it has recovery
  return (block.recovery || block.rest) ? 1 : 0.5;
}

/**
 * Get pace (min/km) for a workout block based on its zone or intensity type.
 */
function getPaceForBlock(block: WorkoutBlock, paces: TrainingPaces): number {
  // Direct Daniels intensity reference (v2 blocks)
  if (block.intensityType) {
    const range = paces[block.intensityType];
    return (range.min + range.max) / 2;
  }

  // VMA percentage (v2 blocks)
  if (block.vmaPercent && paces.vma > 0) {
    const speedKmh = paces.vma * (block.vmaPercent / 100);
    return speedKmh > 0 ? 60 / speedKmh : 5;
  }

  // Zone-based (existing blocks)
  const zoneNum = parseZoneNumber(block.zone);
  if (zoneNum) {
    const intensity = zoneToIntensity(zoneNum);
    const range = paces[intensity];
    return (range.min + range.max) / 2;
  }

  // Default: easy pace
  return (paces.E.min + paces.E.max) / 2;
}

/**
 * Map zone number to Daniels intensity.
 */
function zoneToIntensity(zone: number): DanielsIntensity {
  if (zone <= 2) return "E";
  if (zone === 3) return "M";
  if (zone === 4) return "T";
  if (zone === 5) return "I";
  return "R";
}

/**
 * Estimate recovery time from block metadata.
 * Tries to parse recovery duration from strings like "200m footing", "90s", "2min".
 */
function estimateRecoveryTime(block: WorkoutBlock, runTimeMin: number): number {
  const recStr = block.recovery || block.rest || "";

  // Try parsing "Xs" or "Xsec" patterns
  const secMatch = recStr.match(/(\d+)\s*s(?:ec)?/i);
  if (secMatch) return parseInt(secMatch[1]) / 60;

  // Try parsing "Xmin" patterns
  const minMatch = recStr.match(/(\d+)\s*min/i);
  if (minMatch) return parseInt(minMatch[1]);

  // Try parsing "Xm" distance patterns (e.g., "200m footing")
  const distMatch = recStr.match(/(\d+)\s*m\b/i);
  if (distMatch) {
    const distKm = parseInt(distMatch[1]) / 1000;
    return distKm * 6; // ~6 min/km for recovery jog
  }

  // Default: ~60% of run time (old behavior)
  return runTimeMin * 0.6;
}

/**
 * Parse a rest duration string to minutes.
 */
function parseRestDuration(restStr: string): number {
  const minMatch = restStr.match(/(\d+)\s*min/i);
  if (minMatch) return parseInt(minMatch[1]);

  const secMatch = restStr.match(/(\d+)\s*s(?:ec)?/i);
  if (secMatch) return parseInt(secMatch[1]) / 60;

  return 3; // default 3 min between sets
}

// ── Pace notes builder ──────────────────────────────────────────

/**
 * Build structured pace notes for a workout.
 * Extracts unique zones from the main set and maps them to paces.
 */
function buildPaceNotes(workout: WorkoutTemplate, paces: TrainingPaces, raceIntensity?: DanielsIntensity): PaceNote[] {
  const seenIntensities = new Set<DanielsIntensity>();
  const notes: PaceNote[] = [];

  for (const block of workout.mainSetTemplate || []) {
    let intensity: DanielsIntensity;

    if (block.intensityType) {
      intensity = block.intensityType;
    } else {
      const zoneNum = parseZoneNumber(block.zone);
      if (zoneNum === null) continue; // Skip blocks without intensity info
      intensity = zoneToIntensity(zoneNum);
    }

    if (seenIntensities.has(intensity)) continue;
    seenIntensities.add(intensity);

    const range = paces[intensity];
    const race = intensity === raceIntensity;
    const label = race ? RACE_PACE_LABEL : INTENSITY_LABELS[intensity];

    notes.push({
      ...(race && { race }),
      zone: intensity,
      paceMinKm: range.min,
      paceMaxKm: range.max,
      description: label.fr,
      descriptionEn: label.en,
      descriptionIt: label.it,
      descriptionEs: label.es,
      descriptionDe: label.de,
    });
  }

  return notes;
}

// ── Session notes builder ───────────────────────────────────────

function buildSessionNotes(
  sessionType: SessionType,
  paces: TrainingPaces,
  elevationGain?: number,
  blockIntensity?: DanielsIntensity | null,
  raceDistance?: RaceDistance,
  raceIntensity?: DanielsIntensity,
  hilly = false,
): { notes: string; notesEn: string; notesIt: string; notesEs: string; notesDe: string } {
  const parts: string[] = [];
  const partsEn: string[] = [];
  const partsIt: string[] = [];
  const partsEs: string[] = [];
  const partsDe: string[] = [];

  // Pace note, prefer what the blocks actually prescribe
  const intensity = blockIntensity ?? sessionTypeToIntensity(sessionType, raceDistance);
  const range = paces[intensity];
  const label = intensity === raceIntensity ? RACE_PACE_LABEL : INTENSITY_LABELS[intensity];

  const formatPace = (p: number) => {
    const min = Math.floor(p);
    const sec = Math.round((p - min) * 60);
    return `${min}:${sec.toString().padStart(2, "0")}`;
  };

  if (hilly) {
    parts.push("Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre");
    partsEn.push("Uphill effort: follow the session intensity without targeting a pace per kilometre");
    partsIt.push("Sforzo in salita: segui l'intensità della seduta senza cercare un ritmo al chilometro");
    partsEs.push("Esfuerzo en subida: sigue la intensidad de la sesión sin buscar un ritmo por kilómetro");
    partsDe.push("Belastung bergauf: halte dich an die Intensität der Einheit, ohne eine Kilometerpace anzustreben");
  } else {
    parts.push(`${label.fr} : ${formatPace(range.min)} - ${formatPace(range.max)}/km`);
    partsEn.push(`${label.en}: ${formatPace(range.min)} - ${formatPace(range.max)}/km`);
    partsIt.push(`${label.it}: ${formatPace(range.min)} - ${formatPace(range.max)}/km`);
    partsEs.push(`${label.es}: ${formatPace(range.min)} - ${formatPace(range.max)}/km`);
    partsDe.push(`${label.de}: ${formatPace(range.min)} - ${formatPace(range.max)}/km`);
  }

  // Elevation
  if (elevationGain && elevationGain > 0 && sessionType === "long_run") {
    parts.push(`Course avec ${elevationGain}m D+, intégrez du dénivelé`);
    partsEn.push(`Race has ${elevationGain}m elevation, include hills`);
    partsIt.push(`La gara ha ${elevationGain}m D+, inserisci del dislivello`);
    partsEs.push(`La carrera tiene ${elevationGain} m D+, incluye desnivel`);
    partsDe.push(`Der Wettkampf hat ${elevationGain} m Anstieg, baue Höhenmeter ein`);
  }

  return {
    notes: parts.join("\n"),
    notesEn: partsEn.join("\n"),
    notesIt: partsIt.join("\n"),
    notesEs: partsEs.join("\n"),
    notesDe: partsDe.join("\n"),
  };
}

/**
 * What the session finally asks for: its repetitions, or the length and climb
 * of the long run. Written once the week has its final size, so the note and
 * the session never disagree.
 */
export function withFinalNotes(
  session: PlanSession,
  workout: WorkoutTemplate | undefined,
  raceDistance: RaceDistance,
  elevationGain?: number,
): PlanSession {
  const lines: Record<"notes" | "notesEn" | "notesIt" | "notesEs" | "notesDe", string>[] = [];
  let scaledRepetitions = session.scaledRepetitions;
  if (workout && scaledRepetitions) {
    const shown = shownRepetitions(workout, session);
    scaledRepetitions = shown?.count;
    if (shown && shown.count > 1) {
      const { fr, en, it, es, de } = shown.text;
      lines.push({ notes: fr, notesEn: en, notesIt: it, notesEs: es, notesDe: de });
    }
  }
  const km = session.targetDistanceKm;
  if (session.sessionType === "long_run" && km) {
    const size = `${km} km (~${session.estimatedDurationMin} min)`;
    lines.push({ notes: `Sortie longue : ${size}`, notesEn: `Long run: ${size}`, notesIt: `Lungo: ${size}`, notesEs: `Tirada larga: ${size}`, notesDe: `Langer Lauf: ${size}` });
    const climb = trailLongRunClimb(raceDistance, elevationGain, km);
    if (climb) {
      const gain = `~${climb.gainM} m D+`;
      lines.push({ notes: `Dénivelé : ${gain}`, notesEn: `Climb: ${gain}`, notesIt: `Dislivello: ${gain}`, notesEs: `Desnivel: ${gain}`, notesDe: `Anstieg: ${gain}` });
    }
  }
  const add = (key: keyof (typeof lines)[number]) =>
    [session[key], ...lines.map((line) => line[key])].filter(Boolean).join("\n") || undefined;
  return { ...session, scaledRepetitions, notes: add("notes"), notesEn: add("notesEn"), notesIt: add("notesIt"), notesEs: add("notesEs"), notesDe: add("notesDe") };
}
