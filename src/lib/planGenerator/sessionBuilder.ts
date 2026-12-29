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
  SessionType,
  Difficulty,
} from "@/types";
import type { AssistedPlanConfig, RaceDistance, PlanSession, PlanWeek, PaceNote, TrainingPlan } from "@/types/plan";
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
import { isHillyTemplate } from "./selector";
import { MAX_LONG_RUN_MINUTES } from "./longRunProgression";
import { getPlanMonday, getSessionCalendarDate, isoDateOnly } from "@/lib/planDates";
import { shownRepetitions, withRepetitions } from "@/lib/planSessionWorkout";
import { getStructuredWorkoutDurationSeconds } from "@/lib/workoutStructure";
import { sessionDiscipline } from "@/lib/planStats";

// ── Types ──────────────────────────────────────────────────────

export interface SessionBuildContext {
  slot: WeekSlot;
  raceDistance: RaceDistance;
  allWorkouts: WorkoutTemplate[];
  paces: TrainingPaces;
  /** Pace of the race sessions, see goalCalibration.ts */
  racePace?: RacePace;
  elevationGain?: number;
  targetLongRunKm?: number;   // From longRunProgression
  targetLongRunMin?: number;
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

const INTENSITY_TO_ZONE: Record<DanielsIntensity, number> = {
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
  reminder: {
    paceNotes: undefined,
    notes: "Au rythme de tes dernières séances, sans forcer : c'est un simple rappel avant la course",
    notesEn: "At the pace of your last sessions, without pushing: a simple reminder before the race",
    notesIt: "Al ritmo delle ultime sedute, senza forzare: è un semplice richiamo prima della gara",
    notesEs: "Al ritmo de tus últimas sesiones, sin forzar: es un simple recordatorio antes de la carrera",
    notesDe: "Im Tempo deiner letzten Einheiten, ohne zu forcieren: nur eine Erinnerung vor dem Wettkampf",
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

/** An easy run whose descents are the point: no pace to hold on either */
export const DOWNHILL = {
  paceNotes: undefined,
  notes: "En descente : petits pas rapides, en souplesse, sans freiner. Le reste en footing facile",
  notesEn: "Downhill: short quick steps, relaxed, no braking. The rest at an easy pace",
  notesIt: "In discesa: passi brevi e rapidi, sciolti, senza frenare. Il resto in corsa facile",
  notesEs: "En bajada: pasos cortos y rápidos, con soltura, sin frenar. El resto, a ritmo suave",
  notesDe: "Bergab: kurze schnelle Schritte, locker, ohne zu bremsen. Der Rest im lockeren Tempo",
};

/** Six minutes to find the VMA: no pace to hold either */
export const TEST_NOTES = {
  notes: "Cours 6 min aussi loin que tu peux, à effort régulier, et note la distance : divisée par 100, elle donne ta VMA en km/h. Entre-la dans l'application pour avoir tes allures",
  notesEn: "Run as far as you can in 6 min, at an even effort, and note the distance: divided by 100, it gives your VMA in km/h. Enter it in the app to get your paces",
  notesIt: "Corri il più lontano possibile in 6 min, a sforzo regolare, e annota la distanza: divisa per 100 dà la tua VAM in km/h. Inseriscila nell'app per avere i tuoi ritmi",
  notesEs: "Corre lo más lejos que puedas en 6 min, con esfuerzo regular, y anota la distancia: dividida entre 100 da tu VAM en km/h. Introdúcela en la app para tener tus ritmos",
  notesDe: "Lauf 6 min lang so weit du kannst, gleichmäßig, und notiere die Distanz: Geteilt durch 100 ergibt sie deine vVO2max in km/h. Trag sie in der App ein, um deine Tempos zu erhalten",
};

/** One or two minutes, and half minutes. An elite runner races 5 km at 95 to 97 % of VMA: for a 5K these go a little faster than the race */
const MINUTE_REPS = ["VMA-006", "VMA-001", "VMA-013"];
const minutePaces = (workoutId: string, paces: TrainingPaces, raceDistance?: RaceDistance): TrainingPaces =>
  (raceDistance === "5K" && MINUTE_REPS.includes(workoutId) ? { ...paces, I: { min: paces.I.min / 1.05, max: paces.I.min } } : paces);

/** How the notes of a session run by effort start: a new VMA gives it no pace. */
const BY_EFFORT = ["Effort en montée :", BY_FEEL.notes, DOWNHILL.notes, TEST_NOTES.notes];

/** Met à jour les allures prescrites sans déplacer les séances ni refaire le plan. */
export function applyPlanVma(plan: TrainingPlan, vma: number, today: string, registry: LanguageRegistry = LANGUAGES): TrainingPlan {
  const planned = planPaces({ ...plan.config, vma });
  const { raceDistance, runnerLevel, targetPaceMinKm } = plan.config;
  const racePace = raceDistance && racePaceFor(planned, raceDistance, runnerLevel, targetPaceMinKm);
  const monday = getPlanMonday(plan);
  const weeks = plan.weeks.map((week) => ({
    ...week,
    sessions: week.sessions.map((session) => {
      if (session.workoutId === "__race_day__" && session.notes?.startsWith("Jour de course - ") && (session.status ?? "planned") === "planned") {
        return withRaceDayAdvice(session, { ...plan.config, vma }, session.notes.includes(RACE_DAY.walkBreaks.notes));
      }
      if (
        (session.status && session.status !== "planned") ||
        session.workoutId.startsWith("__") ||
        sessionDiscipline(session) !== "running" ||
        (plan.config.startDate && isoDateOnly(getSessionCalendarDate(monday, week.weekNumber, session.dayOfWeek)) < today)
      ) return session;

      if (BY_EFFORT.some((start) => session.notes?.startsWith(start))) return session;

      const paces = minutePaces(session.workoutId, planned, raceDistance);
      // Run by effort for want of a VMA: here it is
      const effort = (Object.keys(BY_EFFORT_ALONE) as (keyof typeof BY_EFFORT_ALONE)[]).find((key) => session.notes?.startsWith(BY_EFFORT_ALONE[key].notes));
      if (effort) {
        const race = effort !== "hour" && effort !== "fast" && !!racePace;
        // A marathon without a target time is run in the marathon zone
        const zone: DanielsIntensity = effort === "hour" ? "T" : effort === "fast" ? "I" : racePace?.intensity ?? "M";
        const range = race ? racePace : paces[zone];
        const label = race ? RACE_PACE_LABEL : INTENSITY_LABELS[zone];
        const paced = (text: string | undefined, name: string, colon = ": ") =>
          text && [`${name}${colon}${formatPaceRange(range)}/km`, ...text.split("\n").slice(1)].join("\n");
        return {
          ...session,
          paceNotes: [{
            ...(race && { race }), zone, paceMinKm: range.min, paceMaxKm: range.max,
            description: label.fr, descriptionEn: label.en, descriptionIt: label.it, descriptionEs: label.es, descriptionDe: label.de,
          }],
          notes: paced(session.notes, label.fr, " : "), notesEn: paced(session.notesEn, label.en),
          notesIt: paced(session.notesIt, label.it), notesEs: paced(session.notesEs, label.es), notesDe: paced(session.notesDe, label.de),
        };
      }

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
 * Build a complete plan session: annotate paces, compute duration and load.
 * Null when the catalogue no longer holds the session of the slot.
 */
export function buildSession(ctx: SessionBuildContext): PlanSession | null {
  const template = ctx.allWorkouts.find((w) => w.id === ctx.slot.workoutId);
  if (!template) return null;
  const { sessionType } = template;
  const workout = withRepetitions(template, ctx.slot.repetitions);

  // Race sessions, and the marathon blocks of a marathon plan's long runs,
  // are run at the runner's race pace, not at the zone the
  // catalogue wrote them in.
  const racePace = sessionType === "race_specific"
    || (ctx.raceDistance === "marathon" && ctx.slot.slotType === "long_run")
    ? ctx.racePace
    : undefined;
  const paces = racePace ? { ...ctx.paces, [racePace.intensity]: racePace } : minutePaces(template.id, ctx.paces, ctx.raceDistance);

  // The session is run whole, with the breaks the block estimate leaves out
  const dur = estimatePaceAwareEffort(workout, paces);
  const breaksMin = Math.max(0, getStructuredWorkoutDurationSeconds(workout) / 60 - dur.totalMin);
  const scaledTotal = Math.round(dur.warmupMin + dur.mainMin + dur.cooldownMin + breaksMin);
  const scaledKm = dur.warmupKm + dur.mainKm + dur.cooldownKm
    + breaksMin / ((ctx.paces.E.min + ctx.paces.E.max) / 2);

  const paceNotes = buildPaceNotes(workout, paces, racePace?.intensity);

  const intensity = sessionTypeToIntensity(sessionType, ctx.raceDistance);
  const zone = INTENSITY_TO_ZONE[intensity];
  const loadScore = computeBlockLoad(dur.totalMin, zone);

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
    targetDurationMin: Math.max(20, scaledTotal),
    loadScore: Math.round(loadScore * 10) / 10,
    // Uphill the note says to go by effort: no pace next to it
    paceNotes: isHillyTemplate(workout) ? undefined : paceNotes,
    scaledRepetitions: ctx.slot.repetitions,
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

  return session;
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
): EffortBreakdown {
  const warmup = estimateBlocksEffort(workout.warmupTemplate || [], paces);
  const cooldown = estimateBlocksEffort(workout.cooldownTemplate || [], paces);

  const mainBlocks = workout.mainSetTemplate || [];
  const main = mainBlocks.length > 0
    ? estimateBlocksEffort(mainBlocks, paces)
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
): BlockEffort {
  let totalMin = 0;
  let totalKm = 0;
  let hasData = false;

  for (const block of blocks) {
    const effort = estimateSingleBlockEffort(block, paces);
    if (effort.min > 0) {
      totalMin += effort.min;
      totalKm += effort.km;
      hasData = true;
    }
  }

  return hasData ? { min: totalMin, km: totalKm } : NO_DATA;
}

/**
 * The same effort uphill, for each percent of the slope: about one and a half
 * times the pace of the flat at 8 % (Minetti 2002). Without it an hour of hills
 * said more kilometres than an hour of easy running.
 */
const SLOWER_PER_PERCENT = 0.055;

/**
 * Estimate duration and distance of a single block using pace-aware calculations.
 */
function estimateSingleBlockEffort(
  block: WorkoutBlock,
  paces: TrainingPaces,
): BlockEffort {
  const reps = block.repetitions ?? 1;
  const sets = block.sets ?? 1;
  const easyPace = (paces.E.min + paces.E.max) / 2;

  // Duration-based blocks (steady-state efforts)
  if (block.durationMin) {
    const min = block.durationMin * reps * sets;
    return { min, km: min / (getPaceForBlock(block, paces) * (1 + SLOWER_PER_PERCENT * Math.max(0, block.gradientPercent ?? 0))) };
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
    parts.push(`Course avec ${elevationGain}m D+, intègre du dénivelé`);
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

/** The biggest climb of a long run, as a share of the race's, two to three weeks before it */
const CLIMB_SHARE = 0.8;
/** The least such a run keeps of its distance: a slope is not learnt on half a long run */
const LEAST_OF_DISTANCE = 0.8;
/** Metres of climb per km it may ask for, unless the race itself is steeper */
const MAX_CLIMB_PER_KM: Record<Difficulty, number> = { beginner: 60, intermediate: 80, advanced: 100, elite: 100 };

/**
 * The long runs of a trail plan get steeper from one full week to the next, for
 * the same time: the distance gives way. The first one, the light weeks and the
 * taper keep the slope of the race. Returns the climb of each week it changed.
 */
export function steepenLongRuns(
  weeks: PlanWeek[],
  { raceDistance, elevationGain = 0, runnerLevel }: Pick<AssistedPlanConfig, "raceDistance" | "elevationGain" | "runnerLevel">,
  easyPace: number,
): Map<number, number> {
  const climbs = new Map<number, number>();
  if (!isTrailDistance(raceDistance) || elevationGain <= 0) return climbs;
  const raceRate = elevationGain / RACE_DISTANCE_META[raceDistance].distanceKm;
  const full = weeks.flatMap((week) => {
    const run = week.sessions.find((s) => s.sessionType === "long_run" && s.targetDistanceKm);
    return run && !week.isRecoveryWeek && !week.intermediateRace && week.phase !== "taper" && week.phase !== "recovery" ? [{ week, run }] : [];
  });
  const lastTwo = full.slice(-2);
  const peak = full.lastIndexOf(lastTwo.reduce((a, b) => (b.run.estimatedDurationMin >= a.run.estimatedDurationMin ? b : a), lastTwo[0]));
  if (peak < 1) return climbs;
  const kmIn = (minutes: number, rate: number) => minutes / (easyPace + (rate * MINUTES_PER_100M_CLIMB) / 100);
  const wantedM = elevationGain * CLIMB_SHARE;
  const flatMin = full[peak].run.estimatedDurationMin - (wantedM * MINUTES_PER_100M_CLIMB) / 100;
  const wantedRate = flatMin > 0 ? wantedM / (flatMin / easyPace) : Infinity;
  const peakRate = Math.max(raceRate, Math.min(wantedRate, MAX_CLIMB_PER_KM[runnerLevel]));
  full.forEach(({ week, run }, i) => {
    const rate = raceRate + (peakRate - raceRate) * Math.min(1, i / peak);
    if (rate === raceRate) return;
    const wasKm = run.targetDistanceKm!;
    const km = Math.max(wasKm * LEAST_OF_DISTANCE, Math.min(wasKm, kmIn(run.estimatedDurationMin, rate)));
    run.targetDistanceKm = Math.round(km * 2) / 2;
    // The same time, whatever the slope: what the distance gives up goes into the climb
    const climbM = Math.min(km * rate, ((run.estimatedDurationMin - km * easyPace) / MINUTES_PER_100M_CLIMB) * 100);
    climbs.set(week.weekNumber, Math.max(Math.round((wasKm * raceRate) / 50), Math.round(climbM / 50)) * 50);
    week.targetKm = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
    week.targetLongRunKm = run.targetDistanceKm;
  });
  return climbs;
}

/** From this long, in minutes, a long run is also where drinking and eating are practised: one try is not enough to know what the stomach takes */
const FUELLED_LONG_RUN_MIN = 90;
const FUEL_ADVICE = {
  notes: "Emporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
  notesEn: "Take a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
  notesIt: "Porta da bere e da mangiare: una piccola porzione (20-25 g di carboidrati, bevanda compresa) ogni 30-40 min, dalla prima mezz'ora, la stessa del giorno della gara",
  notesEs: "Lleva bebida y comida: una pequeña porción (20 a 25 g de carbohidratos, bebida incluida) cada 30 a 40 min, desde la primera media hora, la misma que el día de la carrera",
  notesDe: "Nimm etwas zu trinken und zu essen mit: alle 30 bis 40 min eine kleine Portion (20 bis 25 g Kohlenhydrate, Getränk mitgezählt), ab der ersten halben Stunde, dieselbe wie am Wettkampftag",
};
/** Three hours and more at marathon pace burn more than a small portion brings back: about 60 g an hour, the same dose on every fuelled long run as on race day */
const FUEL_ADVICE_FOR_A_TIME: typeof FUEL_ADVICE = {
  notes: "Emporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
  notesEn: "Take a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
  notesIt: "Porta da bere e da mangiare: 25-30 g di carboidrati, bevanda compresa, ogni 25-30 min, dalla prima mezz'ora, come il giorno della gara",
  notesEs: "Lleva bebida y comida: 25 a 30 g de carbohidratos, bebida incluida, cada 25 a 30 min, desde la primera media hora, como el día de la carrera",
  notesDe: "Nimm etwas zu trinken und zu essen mit: 25 bis 30 g Kohlenhydrate, Getränk mitgezählt, alle 25 bis 30 min, ab der ersten halben Stunde, wie am Wettkampftag",
};
/** Two long runs of a trail plan for a time hold the effort of the race, on tired legs: twice this many minutes */
const climbsAtRaceEffort = (min: number): typeof FUEL_ADVICE => ({
  notes: `Dans la deuxième moitié, cours ${min} min de montée à l'effort de ta course, deux fois : tu dois pouvoir dire une phrase. Le reste est facile`,
  notesEn: `In the second half, take ${min} min of climbing at the effort of your race, twice: you can still say a sentence. The rest is easy`,
  notesIt: `Nella seconda metà, corri ${min} min di salita allo sforzo della tua gara, due volte: riesci ancora a dire una frase. Il resto è facile`,
  notesEs: `En la segunda mitad, haz ${min} min de subida al esfuerzo de tu carrera, dos veces: debes poder decir una frase. El resto es suave`,
  notesDe: `Lauf in der zweiten Hälfte zweimal ${min} min bergauf mit der Anstrengung deines Wettkampfs: Ein Satz muss noch gehen. Der Rest ist locker`,
});
/** Blocks livelier than the pace a beginner will finish at: named after the race, they said how to start it too fast */
const START_LIKE_A_LONG_RUN: typeof FUEL_ADVICE = {
  notes: "Ces blocs t'entraînent. Le jour de la course, pars à l'allure de tes sorties longues",
  notesEn: "These blocks are training. On race day, start at the pace of your long runs",
  notesIt: "Questi blocchi servono ad allenarti. Il giorno della gara, parti al ritmo dei tuoi lunghi",
  notesEs: "Estos bloques son para entrenar. El día de la carrera, sal al ritmo de tus tiradas largas",
  notesDe: "Diese Blöcke sind Training. Lauf am Wettkampftag im Tempo deiner langen Läufe los",
};
/** Nobody eats during a 10K, and a base has no race: the advice stops before that */
const FUEL_ADVICE_SHORT_RACE = Object.fromEntries(Object.entries(FUEL_ADVICE).map(([key, text]) => [key, text.slice(0, text.lastIndexOf(", "))])) as typeof FUEL_ADVICE;
const TRAIL_LONG_RUN_ADVICE = {
  notes: "Marche les montées raides, descends à petits pas et en souplesse",
  notesEn: "Walk the steep climbs, take short, relaxed steps downhill",
  notesIt: "Cammina nelle salite ripide, scendi a piccoli passi sciolti",
  notesEs: "Camina en las subidas fuertes, baja con pasos cortos y sueltos",
  notesDe: "Geh die steilen Anstiege, lauf bergab mit kurzen, lockeren Schritten",
};

type Notes = Record<"notes" | "notesEn" | "notesIt" | "notesEs" | "notesDe", string>;
const NOTE_KEYS = ["notes", "notesEn", "notesIt", "notesEs", "notesDe"] as const;

/** On the road, the kilometre from which there is something left to give, or not */
const SPEED_UP_AFTER_KM: Partial<Record<RaceDistance, number>> = { "5K": 3, "10K": 7, semi: 16, marathon: 35 };
const RACE_DAY = {
  toFinish: (km: number): Notes => ({
    notes: `Pars plus lentement que tu n'en as envie. Accélère seulement après le ${km}e km, si tu te sens bien.`,
    notesEn: `Start slower than you feel like. Speed up only after km ${km}, if you feel good.`,
    notesIt: `Parti più piano di quanto vorresti. Accelera solo dopo il km ${km}, se ti senti bene.`,
    notesEs: `Sal más despacio de lo que te apetece. Acelera solo después del km ${km}, si te sientes bien.`,
    notesDe: `Lauf langsamer los, als du möchtest. Werde erst nach Kilometer ${km} schneller, wenn du dich gut fühlst.`,
  }),
  forATime: (km: number): Notes => ({
    notes: `Pars à l'allure préparée à l'entraînement, pas plus vite, même si le début semble facile. Après le ${km}e km, accélère si tu te sens bien.`,
    notesEn: `Start at the pace you trained for, no faster, even if it feels easy at first. After km ${km}, speed up if you feel good.`,
    notesIt: `Parti al ritmo preparato in allenamento, non più forte, anche se all'inizio sembra facile. Dopo il km ${km}, accelera se ti senti bene.`,
    notesEs: `Sal al ritmo que has preparado, no más rápido, aunque al principio parezca fácil. Después del km ${km}, acelera si te sientes bien.`,
    notesDe: `Lauf im trainierten Tempo los, nicht schneller, auch wenn es sich anfangs leicht anfühlt. Nach Kilometer ${km} kannst du zulegen, wenn du dich gut fühlst.`,
  }),
  toTheEnd: {
    notes: "Pars plus lentement que tu n'en as envie et garde ce rythme jusqu'au bout. Marcher davantage sur la fin est normal.",
    notesEn: "Start slower than you feel like and keep that effort to the end. Walking more towards the finish is normal.",
    notesIt: "Parti più piano di quanto vorresti e mantieni questo sforzo fino alla fine. Camminare di più verso il finale è normale.",
    notesEs: "Sal más despacio de lo que te apetece y mantén ese esfuerzo hasta el final. Caminar más hacia el final es normal.",
    notesDe: "Lauf langsamer los, als du möchtest, und halte diese Anstrengung bis zum Schluss. Gegen Ende mehr zu gehen ist normal.",
  },
  trailToFinish: {
    notes: "Pars plus lentement que tu n'en as envie et n'accélère que dans le dernier tiers, si tu te sens bien.",
    notesEn: "Start slower than you feel like and speed up only in the last third, if you feel good.",
    notesIt: "Parti più piano di quanto vorresti e accelera solo nell'ultimo terzo, se ti senti bene.",
    notesEs: "Sal más despacio de lo que te apetece y acelera solo en el último tercio, si te sientes bien.",
    notesDe: "Lauf langsamer los, als du möchtest, und werde erst im letzten Drittel schneller, wenn du dich gut fühlst.",
  },
  trailForATime: {
    notes: "Pars en retenue, surtout dans la première montée, et n'accélère que dans le dernier tiers, si tu te sens bien.",
    notesEn: "Hold back at the start, above all on the first climb, and speed up only in the last third, if you feel good.",
    notesIt: "Parti con prudenza, soprattutto nella prima salita, e accelera solo nell'ultimo terzo, se ti senti bene.",
    notesEs: "Sal con prudencia, sobre todo en la primera subida, y acelera solo en el último tercio, si te sientes bien.",
    notesDe: "Halte dich am Start zurück, vor allem am ersten Anstieg, und werde erst im letzten Drittel schneller, wenn du dich gut fühlst.",
  },
  hills: {
    notes: "Marche les montées raides et descends à petits pas, sans freiner fort.",
    notesEn: "Walk the steep climbs and take short steps downhill, without braking hard.",
    notesIt: "Cammina nelle salite ripide e scendi a piccoli passi, senza frenare forte.",
    notesEs: "Camina en las subidas fuertes y baja con pasos cortos, sin frenar fuerte.",
    notesDe: "Geh die steilen Anstiege und lauf bergab mit kurzen Schritten, ohne stark zu bremsen.",
  },
  walkBreaks: {
    notes: "Marche une minute toutes les dix minutes dès les premiers kilomètres, comme dans tes sorties longues, et profites-en pour boire et manger comme à l'entraînement.",
    notesEn: "Walk for a minute every ten minutes from the first kilometres, as in your long runs, and use it to drink and eat as in training.",
    notesIt: "Cammina un minuto ogni dieci fin dai primi chilometri, come nei tuoi lunghi, e approfittane per bere e mangiare come in allenamento.",
    notesEs: "Camina un minuto cada diez desde los primeros kilómetros, como en tus tiradas largas, y aprovecha para beber y comer como en los entrenamientos.",
    notesDe: "Geh von den ersten Kilometern an alle zehn Minuten eine Minute, wie in deinen langen Läufen, und nutze sie, um wie im Training zu trinken und zu essen.",
  },
  fuel: {
    notes: "Bois et mange comme à l'entraînement, dès la première demi-heure, sans rien essayer de nouveau.",
    notesEn: "Drink and eat as in training, from the first half hour, and try nothing new.",
    notesIt: "Bevi e mangia come in allenamento, dalla prima mezz'ora, senza provare nulla di nuovo.",
    notesEs: "Bebe y come como en los entrenamientos, desde la primera media hora, sin probar nada nuevo.",
    notesDe: "Trink und iss wie im Training, ab der ersten halben Stunde, und probiere nichts Neues aus.",
  },
};

/** Race day says how to run it, under its first line: the pace when it is known, the start, the walking, the food. */
export function withRaceDayAdvice(session: PlanSession, config: Partial<AssistedPlanConfig>, trainedWithWalks: boolean): PlanSession {
  const { raceDistance = "10K", runnerLevel, trainingGoal, targetPaceMinKm, vma } = config;
  const isBeginner = runnerLevel === "beginner";
  // As in the program: "a time" is the default of the form, a beginner without one runs to finish
  const forATime = trainingGoal !== "finish" && (!isBeginner || !!targetPaceMinKm);
  const lines: Notes[] = [];
  if (isTrailDistance(raceDistance)) {
    lines.push(forATime ? RACE_DAY.trailForATime : RACE_DAY.trailToFinish, RACE_DAY.hills, RACE_DAY.fuel);
  } else {
    const walks = isBeginner && trainedWithWalks && (raceDistance === "semi" || raceDistance === "marathon");
    // A first marathon to finish is run at the pace of the long runs, not at the one a VMA predicts
    if ((vma || targetPaceMinKm) && (forATime || !walks)) {
      const paces = planPaces(config);
      const pace = `${formatPaceRange(racePaceFor(paces, raceDistance, runnerLevel, targetPaceMinKm) ?? paces.M)}/km`;
      const { fr, en, it, es, de } = RACE_PACE_LABEL;
      lines.push({ notes: `${fr} : ${pace}`, notesEn: `${en}: ${pace}`, notesIt: `${it}: ${pace}`, notesEs: `${es}: ${pace}`, notesDe: `${de}: ${pace}` });
    }
    lines.push(walks && raceDistance === "marathon" ? RACE_DAY.toTheEnd : (forATime ? RACE_DAY.forATime : RACE_DAY.toFinish)(SPEED_UP_AFTER_KM[raceDistance]!));
    if (walks) lines.push(RACE_DAY.walkBreaks);
    else if (raceDistance === "semi" || raceDistance === "marathon") lines.push(RACE_DAY.fuel);
  }
  return { ...session, ...Object.fromEntries(NOTE_KEYS.map((key) => [key, [session[key]?.split("\n")[0], ...lines.map((line) => line[key])].filter(Boolean).join("\n")])) };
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
  /** Climb of the long run, when it is not the one of the race for that distance */
  climbM = trailLongRunClimb(raceDistance, elevationGain, session.targetDistanceKm ?? 0)?.gainM,
  { isForATime = false, raceEffortMin = 0, isToFinish = false } = {},
): PlanSession {
  const lines: Notes[] = [];
  let scaledRepetitions = session.scaledRepetitions;
  if (workout && scaledRepetitions) {
    const shown = shownRepetitions(workout, session);
    scaledRepetitions = shown?.count;
    if (shown) {
      const { fr, en, it, es, de } = shown.text;
      lines.push({ notes: fr, notesEn: en, notesIt: it, notesEs: es, notesDe: de });
    }
  }
  if (isToFinish && raceDistance === "semi" && session.workoutId.startsWith("RP-")) lines.push(START_LIKE_A_LONG_RUN);
  const km = session.targetDistanceKm;
  if (session.sessionType === "long_run" && km) {
    const size = `${km} km (~${session.estimatedDurationMin} min)`;
    lines.push({ notes: `Sortie longue : ${size}`, notesEn: `Long run: ${size}`, notesIt: `Lungo: ${size}`, notesEs: `Tirada larga: ${size}`, notesDe: `Langer Lauf: ${size}` });
    if (climbM) {
      const gain = `~${climbM} m D+`;
      lines.push({ notes: `Dénivelé : ${gain}`, notesEn: `Climb: ${gain}`, notesIt: `Dislivello: ${gain}`, notesEs: `Desnivel: ${gain}`, notesDe: `Anstieg: ${gain}` });
    }
    if (raceEffortMin) lines.push(climbsAtRaceEffort(raceEffortMin));
    if (isTrailDistance(raceDistance)) lines.push(TRAIL_LONG_RUN_ADVICE);
    if (session.estimatedDurationMin >= FUELLED_LONG_RUN_MIN) lines.push(raceDistance === "5K" || raceDistance === "10K" ? FUEL_ADVICE_SHORT_RACE
      : (raceDistance === "marathon" || isTrailDistance(raceDistance)) && isForATime ? FUEL_ADVICE_FOR_A_TIME : FUEL_ADVICE);
  }
  const add = (key: keyof (typeof lines)[number]) =>
    [session[key], ...lines.map((line) => line[key])].filter(Boolean).join("\n") || undefined;
  return { ...session, scaledRepetitions, notes: add("notes"), notesEn: add("notesEn"), notesIt: add("notesIt"), notesEs: add("notesEs"), notesDe: add("notesDe") };
}
