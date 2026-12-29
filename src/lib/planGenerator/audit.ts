import { isoDayOfWeek } from "@/lib/planDates";
import { preparationWeeks } from "@/lib/planUtils";
import type { PlanSession, TrainingPlan, RaceDistance } from "@/types/plan";
import { RACE_DISTANCE_META } from "@/types/plan";
import { getRaceLabel } from "./raceWeek";
import { RECOMMENDED_PLAN_WEEKS, WEEKLY_VOLUME_FLOOR_KM } from "./constants";
import {
  goalOutOfReach,
  planPaces,
} from "./goalCalibration";
import { climbMinutesPerKm } from "./sessionBuilder";

// ── Types ────────────────────────────────────────────────────────────

export type FindingSeverity = "error" | "warning" | "info";

export interface PlanFinding {
  id: string;
  severity: FindingSeverity;
  code: string;
  weekNumber: number;
  sessionIndex?: number;
  message: string;
  messageEn: string;
  messageEs?: string;
  suggestion?: string;
  suggestionEn?: string;
  suggestionEs?: string;
  fixable?: boolean;
}

// ── Constants ────────────────────────────────────────────────────────

const DAY_NAMES_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
/** A taper week above this share of peak is not tapering */
const TAPER_MAX_SHARE_PCT = 85;
const DAY_NAMES_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_NAMES_ES = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];

/**
 * The long runs of a trail plan get steeper for the same time, and give up
 * kilometres for it. Judged on kilometres, their weeks are worth what they
 * would be on the slope of the race. Zero on the road.
 */
function kmGivenUpToClimb(plan: TrainingPlan, sessions: PlanSession[]): number {
  const { raceDistance, elevationGain } = plan.config;
  const climbPace = raceDistance ? climbMinutesPerKm(raceDistance, elevationGain) : 0;
  if (climbPace === 0) return 0;
  const { E } = planPaces(plan.config);
  return sessions.filter((s) => s.sessionType === "long_run" && s.targetDistanceKm)
    .reduce((sum, s) => sum + Math.max(0, s.estimatedDurationMin / ((E.min + E.max) / 2 + climbPace) - s.targetDistanceKm!), 0);
}

// ── Volume metric ────────────────────────────────────────────────────
// Progression checks must run on the km the runner actually covers.
// volumePercent is a model value that stays smooth by construction, so
// auditing it reported a clean progression while the delivered km jumped by
// more than 100% between two weeks. Fall back to it only for legacy weeks
// saved before targetKm existed.

interface VolumeMetric {
  /** Comparable magnitude: km when available, else volumePercent */
  value: number;
  /** Below this, relative jumps are tiny in absolute terms and pose little risk */
  lowThreshold: number;
  format: (v: number) => string;
}

function volumeMetric(week: { targetKm?: number; volumePercent: number }): VolumeMetric {
  if (week.targetKm && week.targetKm > 0) {
    return { value: week.targetKm, lowThreshold: 25, format: (v) => `${Math.round(v)} km` };
  }
  return { value: week.volumePercent, lowThreshold: 55, format: (v) => `${Math.round(v)}%` };
}

/**
 * Distance between two days of the week, wrapping around.
 * Sunday and Monday are 1 day apart, not 6.
 */
function dayDistance(a: number, b: number): number {
  const diff = Math.abs(a - b);
  return Math.min(diff, 7 - diff);
}

/**
 * Une autre séance du même type pour remplacer un doublon de la semaine,
 * prise dans le plan lui-même, au plus près de la semaine : le correctif reste
 * synchrone et ne propose que des séances que ce plan programme déjà à ce
 * niveau. Aucune séance déjà présente dans la semaine. `null` sinon.
 */
export function duplicateReplacement(
  plan: TrainingPlan,
  week: TrainingPlan["weeks"][number],
  sessionIndex: number,
): string | null {
  const session = week.sessions[sessionIndex];
  if (!session) return null;
  const inWeek = new Set(week.sessions.map((s) => s.workoutId));
  const others = [...plan.weeks]
    .filter((w) => w.weekNumber !== week.weekNumber)
    .sort(
      (a, b) =>
        Math.abs(a.weekNumber - week.weekNumber) - Math.abs(b.weekNumber - week.weekNumber),
    );
  for (const other of others) {
    const match = other.sessions.find(
      (s) =>
        s.sessionType === session.sessionType &&
        !s.workoutId.startsWith("__") &&
        !inWeek.has(s.workoutId),
    );
    if (match) return match.workoutId;
  }
  return null;
}

// ── Audit engine ─────────────────────────────────────────────────────

/**
 * The sessions of the written plans (`program-step` tag): the walk-run steps of
 * From Zero to 30 Minutes and what a road beginner runs (progressions.ts). The
 * same one three times a week is the plan.
 */
export const PROGRAM_STEP = /^(END-0(2[5-9]|3[0-6])|THR-02[23]|LR-02[1-5]|FAR-01[7-9]|RP-02[4-9]|RP-03[0-3]|TRL-021)$/;

export function auditPlan(plan: TrainingPlan): PlanFinding[] {
  const findings: PlanFinding[] = [];
  let findingId = 0;
  const nextId = () => `finding-${++findingId}`;

  // Non-race purposes (base building, return from injury, beginner start)
  // have no race day whatever the config carries.
  const isRacePlan = !plan.config.planPurpose || plan.config.planPurpose === "race";

  // The recovery weeks after the race are not part of the preparation.
  const prepWeeks = preparationWeeks(plan);

  // ── Check 1: RACE_DAY_MISSING ──────────────────────────────────────
  if (plan.config.raceDate && isRacePlan) {
    const hasRaceDay = plan.weeks.some((w) =>
      w.sessions.some((s) => s.workoutId === "__race_day__"),
    );
    if (!hasRaceDay) {
      findings.push({
        id: nextId(),
        severity: "error",
        code: "RACE_DAY_MISSING",
        weekNumber: prepWeeks,
        message: "Aucune séance de course trouvée dans le plan. La course est prévue mais n'apparaît pas dans le calendrier.",
        messageEn: "No race day session found in the plan. The race is scheduled but doesn't appear in the calendar.",
        messageEs: "No hay ninguna sesión de carrera en el plan. La carrera está prevista, pero no aparece en el calendario.",
      });
    }
  }

  // ── Check 2: RACE_DAY_NOT_LAST_WEEK ────────────────────────────────
  if (plan.config.raceDate && isRacePlan) {
    for (const week of plan.weeks) {
      const raceSession = week.sessions.find(
        (s) => s.workoutId === "__race_day__",
      );
      if (raceSession && week.weekNumber !== prepWeeks) {
        findings.push({
          id: nextId(),
          severity: "error",
          code: "RACE_DAY_NOT_LAST_WEEK",
          weekNumber: week.weekNumber,
          message: `La course est placée en semaine ${week.weekNumber} au lieu de la dernière semaine (S${prepWeeks}). L'affûtage risque d'être mal calibré.`,
          messageEn: `Race day is in week ${week.weekNumber} instead of the last week (W${prepWeeks}). The taper may not be properly calibrated.`,
          messageEs: `La carrera está en la semana ${week.weekNumber} en lugar de la última (S${prepWeeks}). La puesta a punto puede quedar mal ajustada.`,
        });
      }
    }
  }

  // ── Check 2b: INTERMEDIATE_RACE_ON_RECOVERY ──────────────────────
  for (const week of plan.weeks) {
    if (week.intermediateRace && week._originalIsRecovery) {
      findings.push({
        id: nextId(),
        severity: "warning",
        code: "INTERMEDIATE_RACE_ON_RECOVERY",
        weekNumber: week.weekNumber,
        message: `Semaine ${week.weekNumber} : course intermédiaire placée sur une semaine initialement prévue en récupération. La fatigue accumulée pourrait affecter la performance.`,
        messageEn: `Week ${week.weekNumber}: intermediate race placed on a week originally planned as recovery. Accumulated fatigue may affect performance.`,
        messageEs: `Semana ${week.weekNumber}: carrera intermedia en una semana prevista de recuperación. La fatiga acumulada podría afectar al rendimiento.`,
      });
    }
  }

  // ── Check 2c: PRIORITY_A_NEAR_TAPER ──────────────────────────────
  if (plan.config.raceDate && isRacePlan) {
    const taperPhase = plan.phases.find(p => p.phase === "taper");
    if (taperPhase) {
      for (const week of plan.weeks) {
        if (week.intermediateRace?.priority === "A" && taperPhase.startWeek - week.weekNumber <= 3) {
          findings.push({
            id: nextId(),
            severity: "warning",
            code: "PRIORITY_A_NEAR_TAPER",
            weekNumber: week.weekNumber,
            message: `Semaine ${week.weekNumber} : course priorité A à moins de 3 semaines de l'affûtage (S${taperPhase.startWeek}). La récupération pourrait empiéter sur la période d'affûtage.`,
            messageEn: `Week ${week.weekNumber}: priority-A race within 3 weeks of taper start (W${taperPhase.startWeek}). Recovery may overlap with the taper period.`,
            messageEs: `Semana ${week.weekNumber}: carrera de prioridad A a menos de 3 semanas de la puesta a punto (S${taperPhase.startWeek}). La recuperación podría solaparse con ella.`,
          });
        }
      }
    }
  }

  // ── Check 2d: LONG_RUN_TOO_CLOSE_TO_RACE ─────────────────────────
  // The generator keeps four days clear; a dragged session or an older plan
  // may not.
  const raceWeekIndex = plan.weeks.findIndex((w) => w.sessions.some((s) => s.workoutId === "__race_day__"));
  if (raceWeekIndex >= 0) {
    const race = plan.weeks[raceWeekIndex].sessions.find((s) => s.workoutId === "__race_day__")!;
    for (const week of plan.weeks.slice(Math.max(0, raceWeekIndex - 1), raceWeekIndex + 1)) {
      for (const s of week.sessions) {
        const days = (plan.weeks[raceWeekIndex].weekNumber - week.weekNumber) * 7 + race.dayOfWeek - s.dayOfWeek;
        if (s.sessionType !== "long_run" || days < 1 || days > 3) continue;
        findings.push({
          id: nextId(),
          severity: "warning",
          code: "LONG_RUN_TOO_CLOSE_TO_RACE",
          weekNumber: week.weekNumber,
          message: `Semaine ${week.weekNumber} : sortie longue ${days > 1 ? `${days} jours avant` : "la veille de"} la course. Il faut au moins 4 jours pour arriver frais.`,
          messageEn: `Week ${week.weekNumber}: long run ${days > 1 ? `${days} days before` : "on the eve of"} the race. Allow at least 4 days to arrive fresh.`,
          messageEs: `Semana ${week.weekNumber}: tirada larga ${days > 1 ? `${days} días antes de` : "la víspera de"} la carrera. Deja al menos 4 días para llegar con frescura.`,
          suggestion: "Avancer la sortie longue ou la remplacer par un footing court.",
          suggestionEn: "Move the long run earlier or replace it with a short easy run.",
          suggestionEs: "Adelanta la tirada larga o sustitúyela por un rodaje corto.",
        });
      }
    }
  }

  // ── Per-week checks (3-8) ──────────────────────────────────────────
  // Taper is judged against the plan's own peak, not against a model percentage
  const peakKm = Math.max(0, ...plan.weeks.map((w) => (w.targetKm ?? 0) + kmGivenUpToClimb(plan, w.sessions)));

  for (let i = 0; i < plan.weeks.length; i++) {
    const week = plan.weeks[i];
    const prevWeek = i > 0 ? plan.weeks[i - 1] : null;

    // Exclude race-day markers from key session checks, races are "key" events
    // but should not trigger training-specific warnings (spacing, recovery, etc.)
    const keySessions = week.sessions.filter(
      (s) => s.isKeySession && s.workoutId !== "__race_day__" && s.workoutId !== "__intermediate_race__",
    );
    const longRuns = week.sessions.filter(
      (s) => s.sessionType === "long_run",
    );

    // ── Check 3: KEY_SESSIONS_TOO_CLOSE ──────────────────────────────
    for (let a = 0; a < keySessions.length; a++) {
      for (let b = a + 1; b < keySessions.length; b++) {
        if (dayDistance(keySessions[a].dayOfWeek, keySessions[b].dayOfWeek) <= 1) {
          findings.push({
            id: nextId(),
            severity: "warning",
            code: "KEY_SESSIONS_TOO_CLOSE",
            weekNumber: week.weekNumber,
            message: `Semaine ${week.weekNumber} : 2 séances clés consécutives (${DAY_NAMES_FR[keySessions[a].dayOfWeek]} et ${DAY_NAMES_FR[keySessions[b].dayOfWeek]}). Prévoir au moins 1 jour de récupération entre deux séances intenses.`,
            messageEn: `Week ${week.weekNumber}: 2 key sessions on consecutive days (${DAY_NAMES_EN[keySessions[a].dayOfWeek]} and ${DAY_NAMES_EN[keySessions[b].dayOfWeek]}). Allow at least 1 recovery day between intense sessions.`,
            messageEs: `Semana ${week.weekNumber}: 2 sesiones clave en días seguidos (${DAY_NAMES_ES[keySessions[a].dayOfWeek]} y ${DAY_NAMES_ES[keySessions[b].dayOfWeek]}). Deja al menos 1 día de recuperación entre sesiones intensas.`,
            suggestion: `Déplacer une des deux séances pour avoir au moins 1 jour de repos entre les deux.`,
            suggestionEn: `Move one of the two sessions to have at least 1 rest day between them.`,
            suggestionEs: "Mueve una de las dos sesiones para dejar al menos 1 día de descanso entre ambas.",
            fixable: true,
          });
        }
      }
    }

    // ── Check 4: KEY_SESSION_ADJACENT_LONG_RUN ───────────────────────
    for (const key of keySessions) {
      for (const lr of longRuns) {
        if (key === lr) continue; // a long_run that is also key: skip self
        if (dayDistance(key.dayOfWeek, lr.dayOfWeek) <= 1) {
          findings.push({
            id: nextId(),
            severity: "warning",
            code: "KEY_SESSION_ADJACENT_LONG_RUN",
            weekNumber: week.weekNumber,
            message: `Semaine ${week.weekNumber} : séance clé (${DAY_NAMES_FR[key.dayOfWeek]}) collée à la sortie longue (${DAY_NAMES_FR[lr.dayOfWeek]}). Risque de fatigue accumulée, espacer d'au moins 1 jour.`,
            messageEn: `Week ${week.weekNumber}: key session (${DAY_NAMES_EN[key.dayOfWeek]}) adjacent to long run (${DAY_NAMES_EN[lr.dayOfWeek]}). Risk of accumulated fatigue, space them at least 1 day apart.`,
            messageEs: `Semana ${week.weekNumber}: sesión clave (${DAY_NAMES_ES[key.dayOfWeek]}) pegada a la tirada larga (${DAY_NAMES_ES[lr.dayOfWeek]}). Riesgo de fatiga acumulada, sepáralas al menos 1 día.`,
            suggestion: `Déplacer la séance clé ou la sortie longue pour les séparer d'au moins 1 jour.`,
            suggestionEn: `Move the key session or long run to separate them by at least 1 day.`,
            suggestionEs: "Mueve la sesión clave o la tirada larga para separarlas al menos 1 día.",
            fixable: true,
          });
        }
      }
    }

    // ── Check 5: RECOVERY_WEEK_TOO_HARD ──────────────────────────────
    // The week after a short tune-up race keeps its key session on purpose.
    if (week.isRecoveryWeek && keySessions.length > 0 && !prevWeek?.intermediateRace) {
      findings.push({
        id: nextId(),
        severity: "warning",
        code: "RECOVERY_WEEK_TOO_HARD",
        weekNumber: week.weekNumber,
        message: `Semaine ${week.weekNumber} (récupération) contient ${keySessions.length} ${keySessions.length > 1 ? "séances clés" : "séance clé"}. Une semaine de récup devrait être allégée pour permettre la régénération.`,
        messageEn: `Week ${week.weekNumber} (recovery) contains ${keySessions.length} key ${keySessions.length > 1 ? "sessions" : "session"}. A recovery week should be lighter to allow regeneration.`,
        messageEs: `Semana ${week.weekNumber} (recuperación): contiene ${keySessions.length} ${keySessions.length > 1 ? "sesiones" : "sesión"} clave. Una semana de recuperación debería ser más ligera para poder regenerar.`,
        suggestion: `Remplacer ${keySessions.length > 1 ? "les séances clés" : "la séance clé"} par de l'endurance facile ou du footing léger.`,
        suggestionEn: `Replace the key ${keySessions.length > 1 ? "sessions" : "session"} with easy endurance or light jogging.`,
        suggestionEs: "Sustituye las sesiones clave por resistencia suave o trote ligero.",
        fixable: true,
      });
    }

    // ── Check 6: TAPER_WEEK_HEAVY ────────────────────────────────────
    // Bosquet et al. (2007): a taper works when volume drops well below peak
    // while intensity holds. The published ladders open at 75-80 % of peak
    // (Pfitzinger, Higdon), so the first taper week is judged against 85 %;
    // measured against the plan's real peak km when available.
    const taperShare = peakKm > 0 && week.targetKm
      ? (week.targetKm / peakKm) * 100
      : week.volumePercent;
    if (week.phase === "taper" && taperShare > TAPER_MAX_SHARE_PCT) {
      const shown = Math.round(taperShare);
      findings.push({
        id: nextId(),
        severity: "warning",
        code: "TAPER_WEEK_HEAVY",
        weekNumber: week.weekNumber,
        message: `Semaine ${week.weekNumber} (affûtage) : volume à ${shown}% du pic, trop élevé pour un affûtage efficace. Réduire sous ${TAPER_MAX_SHARE_PCT}% pour arriver frais le jour J.`,
        messageEn: `Week ${week.weekNumber} (taper): volume at ${shown}% of peak, too high for effective tapering. Reduce below ${TAPER_MAX_SHARE_PCT}% to arrive fresh on race day.`,
        messageEs: `Semana ${week.weekNumber} (puesta a punto): volumen al ${shown} % del pico, demasiado alto para que sea eficaz. Baja del ${TAPER_MAX_SHARE_PCT} % para llegar con frescura al día de la carrera.`,
        suggestion: `Supprimer une séance ou réduire les durées pour passer sous ${TAPER_MAX_SHARE_PCT}% du pic.`,
        suggestionEn: `Remove a session or reduce durations to get below ${TAPER_MAX_SHARE_PCT}% of peak.`,
        suggestionEs: `Quita una sesión o acorta las duraciones para bajar del ${TAPER_MAX_SHARE_PCT} % del pico.`,
        fixable: true,
      });
    }

    // ── Check 7: VOLUME_JUMP_TOO_LARGE ───────────────────────────────
    // Skip when previous week is recovery or has an intermediate race (expected volume dip),
    // or is a first week started past its Monday, and the race week itself: its
    // kilometres count the race. Back to the volume of two weeks ago is no jump.
    // Skip when both weeks are at low volume, at such low absolute volumes
    // (e.g., return-from-injury plans), relative jumps of 25% represent tiny absolute
    // km increases and pose negligible injury risk.
    // Threshold: 21% to absorb rounding artifacts.
    const vol = volumeMetric(week);
    const prevVol = prevWeek ? volumeMetric(prevWeek) : null;
    if (
      week.weekNumber <= prepWeeks &&
      prevWeek &&
      prevVol &&
      !(prevWeek.weekNumber === 1 && plan.config.startDate && isoDayOfWeek(plan.config.startDate) > 0) &&
      !prevWeek.isRecoveryWeek &&
      !prevWeek.intermediateRace &&
      !week.intermediateRace &&
      prevVol.value > 0 &&
      !(prevVol.value < prevVol.lowThreshold && vol.value < vol.lowThreshold) &&
      vol.value > Math.max(prevVol.value, i >= 2 && !plan.weeks[i - 2].intermediateRace ? volumeMetric(plan.weeks[i - 2]).value : 0) * 1.21
    ) {
      const pctIncrease = Math.round((vol.value / prevVol.value - 1) * 100);
      const suggested = vol.format(prevVol.value * 1.15);
      findings.push({
        id: nextId(),
        severity: "warning",
        code: "VOLUME_JUMP_TOO_LARGE",
        weekNumber: week.weekNumber,
        fixable: true,
        message: `Semaine ${week.weekNumber} : volume passe de ${prevVol.format(prevVol.value)} à ${vol.format(vol.value)} (+${pctIncrease}%). Une augmentation > 20% par semaine augmente le risque de blessure.`,
        messageEn: `Week ${week.weekNumber}: volume jumps from ${prevVol.format(prevVol.value)} to ${vol.format(vol.value)} (+${pctIncrease}%). Increasing by more than 20% per week raises injury risk.`,
        messageEs: `Semana ${week.weekNumber}: el volumen pasa de ${prevVol.format(prevVol.value)} a ${vol.format(vol.value)} (+${pctIncrease} %). Aumentarlo más de un 20 % por semana eleva el riesgo de lesión.`,
        suggestion: `Réduire le volume de S${week.weekNumber} à ~${suggested} ou ajouter une semaine intermédiaire.`,
        suggestionEn: `Reduce W${week.weekNumber} volume to ~${suggested} or add a transition week.`,
        suggestionEs: `Reduce el volumen de la S${week.weekNumber} a ~${suggested} o añade una semana intermedia.`,
      });
    }

    // ── Check 8: EMPTY_WEEK ──────────────────────────────────────────
    if (week.sessions.length === 0) {
      findings.push({
        id: nextId(),
        severity: "info",
        code: "EMPTY_WEEK",
        weekNumber: week.weekNumber,
        message: `Semaine ${week.weekNumber} : aucune séance programmée.`,
        messageEn: `Week ${week.weekNumber}: no sessions scheduled.`,
        messageEs: `Semana ${week.weekNumber}: no hay sesiones programadas.`,
      });
    }

    // ── Check 9: DUPLICATE_DAY_SESSIONS ─────────────────────────────
    // Detect multiple running sessions on the same day (data corruption / accidental drag)
    const runningSessions = week.sessions.filter(
      (s) => s.workoutId !== "__race_day__" && s.workoutId !== "__intermediate_race__"
        && !s.workoutId.startsWith("STR-") && !s.workoutId.startsWith("__activity_"),
    );
    const dayCount = new Map<number, number>();
    for (const s of runningSessions) {
      dayCount.set(s.dayOfWeek, (dayCount.get(s.dayOfWeek) ?? 0) + 1);
    }
    for (const [day, count] of dayCount) {
      if (count > 1) {
        findings.push({
          id: nextId(),
          severity: "warning",
          code: "DUPLICATE_DAY_SESSIONS",
          weekNumber: week.weekNumber,
          message: `Semaine ${week.weekNumber} : ${count} séances de course le ${DAY_NAMES_FR[day]}. Une seule séance par jour est recommandée.`,
          messageEn: `Week ${week.weekNumber}: ${count} running sessions on ${DAY_NAMES_EN[day]}. One session per day is recommended.`,
          messageEs: `Semana ${week.weekNumber}: ${count} sesiones de carrera el mismo día (${DAY_NAMES_ES[day]}). Se recomienda una sola sesión al día.`,
          suggestion: `Supprimer les doublons ou déplacer les séances en trop sur d'autres jours.`,
          suggestionEn: `Remove duplicates or move extra sessions to other days.`,
          suggestionEs: "Elimina las sesiones duplicadas o pasa las que sobran a otros días.",
        });
      }
    }

    // ── Check 9b: DUPLICATE_WORKOUT_IN_WEEK ─────────────────────────
    // La même séance deux fois dans la semaine (le générateur l'a fait, un
    // glisser ou un Dupliquer le refait). Les jalons et les activités n'ont
    // pas de séance derrière eux, ils ne comptent pas.
    const seenWorkouts = new Set<string>();
    week.sessions.forEach((s, index) => {
      if (s.workoutId.startsWith("__") || PROGRAM_STEP.test(s.workoutId)) return;
      if (!seenWorkouts.has(s.workoutId)) {
        seenWorkouts.add(s.workoutId);
        return;
      }
      findings.push({
        id: nextId(),
        severity: "warning",
        code: "DUPLICATE_WORKOUT_IN_WEEK",
        weekNumber: week.weekNumber,
        sessionIndex: index,
        message: `Semaine ${week.weekNumber} : ${s.workoutId} revient le ${DAY_NAMES_FR[s.dayOfWeek]}, la même séance deux fois dans la semaine.`,
        messageEn: `Week ${week.weekNumber}: ${s.workoutId} comes back on ${DAY_NAMES_EN[s.dayOfWeek]}, the same session twice in the week.`,
        messageEs: `Semana ${week.weekNumber}: ${s.workoutId} se repite (${DAY_NAMES_ES[s.dayOfWeek]}), la misma sesión dos veces en la semana.`,
        suggestion: `Remplacer la seconde par une autre séance du même type.`,
        suggestionEn: `Replace the second one with another session of the same type.`,
        suggestionEs: "Sustituye la segunda por otra sesión del mismo tipo.",
        fixable: duplicateReplacement(plan, week, index) !== null,
      });
    });

    // ── Check 10: VOLUME_JUMP_AFTER_RECOVERY ────────────────────────
    // Check volume jump across recovery weeks: compare to the last NON-recovery week
    // (a tune-up race week is lightened too, it is no reference)
    // to catch cases like S3=40% → S4(recovery) → S5=73% (+82% real jump)
    // The weeks after the race climb back from rest, they are not a jump.
    if (
      prevWeek?.isRecoveryWeek &&
      !week.intermediateRace &&
      week.weekNumber <= prepWeeks &&
      i >= 2
    ) {
      const lastNonRecovery = plan.weeks.slice(0, i).reverse().find(w => !w.isRecoveryWeek && !w.intermediateRace);
      const lastVol = lastNonRecovery ? volumeMetric(lastNonRecovery) : null;
      if (
        lastNonRecovery &&
        lastVol &&
        lastVol.value > 0 &&
        !(lastVol.value < lastVol.lowThreshold && vol.value < vol.lowThreshold) &&
        vol.value > lastVol.value * 1.30
      ) {
        const pctIncrease = Math.round((vol.value / lastVol.value - 1) * 100);
        const suggested = vol.format(lastVol.value * 1.15);
        findings.push({
          id: nextId(),
          severity: "warning",
          code: "VOLUME_JUMP_AFTER_RECOVERY",
          weekNumber: week.weekNumber,
          message: `Semaine ${week.weekNumber} : volume passe de ${lastVol.format(lastVol.value)} (S${lastNonRecovery.weekNumber}) à ${vol.format(vol.value)} (+${pctIncrease}% en comptant la récupération). Reprise trop agressive après récupération.`,
          messageEn: `Week ${week.weekNumber}: volume jumps from ${lastVol.format(lastVol.value)} (W${lastNonRecovery.weekNumber}) to ${vol.format(vol.value)} (+${pctIncrease}% across recovery). Too aggressive return after recovery.`,
          messageEs: `Semana ${week.weekNumber}: el volumen pasa de ${lastVol.format(lastVol.value)} (S${lastNonRecovery.weekNumber}) a ${vol.format(vol.value)} (+${pctIncrease} % contando la recuperación). La vuelta después de recuperar es demasiado brusca.`,
          suggestion: `Reprendre à ~${suggested} maximum après la récupération.`,
          suggestionEn: `Resume at ~${suggested} maximum after recovery.`,
          suggestionEs: `Retoma con ~${suggested} como máximo después de la recuperación.`,
          fixable: true,
        });
      }
    }
  }

  findings.push(...auditGoalFeasibility(plan, nextId));

  return findings;
}

// ── Goal feasibility ─────────────────────────────────────────────────
// The generator builds the best plan it can from the runner's declared volume
// and the weeks available. When those inputs cannot support the stated goal it
// used to stay silent, handing over a plan that looks complete but under-
// prepares the runner. These checks say so instead.

/** Long run a runner should reach to face the distance, in km */
const LONG_RUN_TARGET_KM: Record<RaceDistance, number> = {
  "5K": 5,
  "10K": 9,
  semi: 18,
  marathon: 28,
  trail_short: 22,
  trail: 30,
  ultra: 35,
};
/** On trails, hills make the kilometres longer: the published plans go by time, and stop at this for 30 and 50 km */
const LONG_RUN_TARGET_MIN: Partial<Record<RaceDistance, number>> = { trail_short: 135, trail: 180 };

function auditGoalFeasibility(
  plan: TrainingPlan,
  nextId: () => string,
): PlanFinding[] {
  const out: PlanFinding[] = [];
  const distance = plan.config.raceDistance;
  const isRacePlan = !plan.config.planPurpose || plan.config.planPurpose === "race";
  if (!distance || !plan.config.raceDate || !isRacePlan) return out;

  const lastWeek = preparationWeeks(plan);
  const peakWeeklyKm = Math.max(0, ...plan.weeks.map((w) => w.targetKm ?? 0));
  const peakLongRunKm = Math.max(
    0,
    ...plan.weeks.flatMap((w) =>
      w.sessions
        .filter((s) => s.sessionType === "long_run" || PROGRAM_STEP.test(s.workoutId))
        .map((s) => s.targetDistanceKm ?? 0),
    ),
  );

  // ── PLAN_TOO_SHORT_FOR_DISTANCE ────────────────────────────────────
  const recommended = RECOMMENDED_PLAN_WEEKS[distance];
  if (recommended && lastWeek < recommended.min) {
    out.push({
      id: nextId(),
      severity: "warning",
      code: "PLAN_TOO_SHORT_FOR_DISTANCE",
      weekNumber: 1,
      message: `Plan de ${lastWeek} semaines pour un ${RACE_DISTANCE_META[distance].label} : ${recommended.min} semaines minimum sont recommandées. C'est trop court pour s'y préparer sans risque de blessure.`,
      messageEn: `${lastWeek}-week plan for a ${RACE_DISTANCE_META[distance].labelEn}: ${recommended.min} weeks are recommended as a minimum. That is too short to prepare for it without risking an injury.`,
      messageEs: `Plan de ${lastWeek} semanas para ${getRaceLabel(distance).es.toLowerCase()}: se recomiendan al menos ${recommended.min} semanas. Es demasiado poco para prepararla sin riesgo de lesión.`,
      suggestion: `Repousser la course ou viser une distance plus courte pour cette échéance.`,
      suggestionEn: `Push the race back, or target a shorter distance for this date.`,
      suggestionEs: "Aplaza la carrera o elige una distancia más corta para esa fecha.",
    });
  }

  // ── WEEKLY_VOLUME_TOO_LOW_FOR_DISTANCE ─────────────────────────────
  // The volume model aims at this very floor: a rounding kilometre is not a gap.
  const volumeFloor = WEEKLY_VOLUME_FLOOR_KM[distance];
  if (peakWeeklyKm > 0 && Math.max(...plan.weeks.map((w) => (w.targetKm ?? 0) + kmGivenUpToClimb(plan, w.sessions))) < volumeFloor * 0.95) {
    out.push({
      id: nextId(),
      severity: "warning",
      code: "WEEKLY_VOLUME_TOO_LOW_FOR_DISTANCE",
      weekNumber: lastWeek,
      message: `Le plan culmine à ${peakWeeklyKm} km par semaine, en dessous des ~${volumeFloor} km attendus pour un ${RACE_DISTANCE_META[distance].label}. Ton volume de départ et la durée du plan ne permettent pas d'aller plus haut sans risque.`,
      messageEn: `The plan peaks at ${peakWeeklyKm} km per week, below the ~${volumeFloor} km expected for a ${RACE_DISTANCE_META[distance].labelEn}. Your starting volume and the time available do not allow more without added risk.`,
      messageEs: `El plan alcanza un máximo de ${peakWeeklyKm} km por semana, por debajo de los ~${volumeFloor} km esperables para ${getRaceLabel(distance).es.toLowerCase()}. Tu volumen inicial y el tiempo disponible no permiten más sin aumentar el riesgo.`,
      suggestion: `Augmenter le nombre de jours de course par semaine, ou prévoir un cycle de préparation plus long.`,
      suggestionEn: `Add running days per week, or allow a longer preparation cycle.`,
      suggestionEs: "Añade días de carrera por semana o prevé un ciclo de preparación más largo.",
    });
  }

  // ── LONG_RUN_TOO_SHORT_FOR_DISTANCE ────────────────────────────────
  const longRunFloor = LONG_RUN_TARGET_KM[distance];
  const lastsLongEnough = plan.weeks.some((w) =>
    w.sessions.some((s) => s.sessionType === "long_run" && s.estimatedDurationMin >= (LONG_RUN_TARGET_MIN[distance] ?? Infinity)));
  if (peakLongRunKm > 0 && Math.max(...plan.weeks.flatMap((w) => w.sessions.map((s) => (s.targetDistanceKm ?? 0) + kmGivenUpToClimb(plan, [s])))) < longRunFloor * 0.85 && !lastsLongEnough) {
    out.push({
      id: nextId(),
      severity: "warning",
      code: "LONG_RUN_TOO_SHORT_FOR_DISTANCE",
      weekNumber: lastWeek,
      message: `La plus longue sortie du plan atteint ${peakLongRunKm} km, contre ~${longRunFloor} km souhaitables pour un ${RACE_DISTANCE_META[distance].label}. Prévois de marcher ou de ralentir sur la fin de course.`,
      messageEn: `The longest run in this plan reaches ${peakLongRunKm} km, against the ~${longRunFloor} km worth aiming for on a ${RACE_DISTANCE_META[distance].labelEn}. Expect to walk or slow down late in the race.`,
      messageEs: `La tirada más larga del plan llega a ${String(peakLongRunKm).replace(".", ",")} km, frente a los ~${longRunFloor} km deseables para ${getRaceLabel(distance).es.toLowerCase()}. Cuenta con caminar o bajar el ritmo al final de la carrera.`,
      suggestion: `Partir d'une sortie longue plus élevée, ou allonger la durée du plan.`,
      suggestionEn: `Start from a longer long run, or extend the plan.`,
      suggestionEs: "Empieza con una tirada larga mayor o alarga el plan.",
    });
  }

  // ── GOAL_PACE_OUT_OF_REACH ─────────────────────────────────────────
  const reach = goalOutOfReach(plan.config);
  if (reach) {
    const required = reach.required.toFixed(1);
    const vma = String(reach.vma);
    const comma = (v: string) => v.replace(".", ",");
    out.push({
      id: nextId(),
      severity: "warning",
      code: "GOAL_PACE_OUT_OF_REACH",
      weekNumber: 1,
      message: reach.estimated
        ? `L'allure visée demande une VMA d'environ ${comma(required)} km/h. Sans la tienne, le plan s'arrête aux allures d'une VMA de ${comma(vma)} km/h, déjà élevée pour ton niveau.`
        : `L'allure visée demande une VMA d'environ ${comma(required)} km/h, contre ${comma(vma)} km/h déclarée. Le plan pousse le volume au maximum de ce qui est sûr, mais l'écart reste important.`,
      messageEn: reach.estimated
        ? `The target pace calls for a VMA around ${required} km/h. Without yours, the plan stops at the paces of a ${vma} km/h VMA, already high for your level.`
        : `The target pace calls for a VMA around ${required} km/h, against the ${vma} km/h you entered. The plan pushes volume as far as is safe, but the gap remains significant.`,
      messageEs: reach.estimated
        ? `El ritmo objetivo exige una VAM de unos ${comma(required)} km/h. Sin la tuya, el plan se queda en los ritmos de una VAM de ${comma(vma)} km/h, ya alta para tu nivel.`
        : `El ritmo objetivo exige una VAM de unos ${comma(required)} km/h, frente a los ${comma(vma)} km/h que has indicado. El plan sube el volumen hasta el máximo seguro, pero la diferencia sigue siendo importante.`,
      suggestion: `Viser une allure plus prudente pour cette échéance, ou prévoir un cycle supplémentaire.`,
      suggestionEn: `Aim for a more conservative pace for this date, or plan an extra cycle.`,
      suggestionEs: "Elige un ritmo más prudente para esa fecha o prevé un ciclo adicional.",
    });
  }

  return out;
}
