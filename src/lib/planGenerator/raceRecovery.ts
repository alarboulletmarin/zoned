/**
 * Recovery after the goal race.
 *
 * A race plan used to stop on race day. These weeks follow it: rest first,
 * then short easy runs and mobility. Their length depends on the distance and
 * is a ceiling: the race debrief decides how much of it stays easy, and a
 * localised pain takes every run out until the runner says it is gone.
 *
 * Everything here is pure and draws no random number: appended last, the weeks
 * leave the plan before the race exactly as it was.
 */

import type { Discipline } from "@/types";
import type { AutoChange, PlanSession, PlanWeek, RaceDebrief, RaceDistance, RecoveryMode, TrainingPlan } from "@/types/plan";
import {
  addDaysToDate,
  getPlanMonday,
  getSessionCalendarDate,
  isoDateOnly,
} from "@/lib/planDates";
import { isRecoveryAfterRace, raceWeekNumber } from "@/lib/planUtils";
import { planPaces } from "./goalCalibration";
import { computeBlockLoad } from "./paceEngine";

interface RecoveryProfile {
  weeks: 1 | 2 | 3;
  /** First day (1 = the Monday after the race) an ordinary easy run may return. */
  normalRunFromDay: number;
}

/** Exhaustive on purpose, no `default`: a new RaceDistance breaks `tsc` here. */
export function raceRecoveryProfile(distance: RaceDistance): RecoveryProfile {
  switch (distance) {
    case "5K":
    case "10K":
      return { weeks: 1, normalRunFromDay: 4 };
    case "semi":
    case "trail_short":
      return { weeks: 1, normalRunFromDay: 6 };
    case "marathon":
    case "trail":
      return { weeks: 2, normalRunFromDay: 11 };
    case "ultra":
      return { weeks: 3, normalRunFromDay: 18 };
  }
}

type Slot = { day: number; kind: "run" | "mobility"; min: number };
const run = (day: number, min: number): Slot => ({ day, kind: "run", min });
const mobility = (day: number, min: number): Slot => ({ day, kind: "mobility", min });

/**
 * 0 = Monday. At most three runs a week, the fewest a plan can hold. First jog
 * on day 3 after a 5K, day 4 after a 10K or a half. After a marathon it comes
 * on day 9: two weeks without a run would leave the debrief nothing to decide.
 * The first week is rest: a bike ride planned there read as one more session to do.
 */
function recoverySlots(distance: RaceDistance): Slot[][] {
  switch (distance) {
    case "5K":
      return [[mobility(1, 20), run(2, 25), run(4, 30), run(6, 35)]];
    case "10K":
    case "semi":
    case "trail_short":
      return [[mobility(1, 20), run(3, 25), mobility(4, 30), run(6, 35)]];
    case "marathon":
    case "trail":
      return [
        [mobility(2, 20)],
        [run(1, 25), mobility(2, 30), run(4, 30), run(6, 40)],
      ];
    case "ultra":
      return [
        [mobility(2, 20), mobility(5, 30)],
        [mobility(1, 20), run(3, 25), run(6, 30)],
        [run(1, 30), mobility(2, 30), run(4, 35), run(6, 40)],
      ];
  }
}

/** The catalogue sessions these weeks are made of, and nothing else. No week repeats one. */
const FIRST_RUN = "REC-003";
const FIRST_RUN_STRETCHING_MIN = 5;
/** By length, 35 min and more from the second on. */
const EASY_RUNS = ["REC-001", "REC-004", "END-008"];
const NORMAL_RUNS = ["END-014", "END-001"];
const NORMAL_RUNS_BEGINNER = ["END-013", "END-001"];
const SHORT_MOBILITY = "STR-014";
const MOBILITY = "STR-016";
const NON_IMPACT: { id: string; discipline: Discipline; min: number }[] = [
  { id: "CYC-001", discipline: "cycling", min: 35 },
  { id: "SWM-001", discipline: "swimming", min: 40 },
];
export const RECOVERY_SESSION_IDS: ReadonlySet<string> = new Set([
  FIRST_RUN, ...EASY_RUNS, ...NORMAL_RUNS, ...NORMAL_RUNS_BEGINNER,
  SHORT_MOBILITY, MOBILITY, ...NON_IMPACT.map((s) => s.id),
]);
/** A recovery week never holds more than this share of the plan's peak km... */
const MAX_SHARE_OF_PEAK = 0.6;
/** ...as long as its jogs stay worth lacing up for. */
const MIN_RUN_MIN = 20;
/** The first jog, whenever it comes (a pain can push it to the last days). */
const FIRST_RUN_MAX_MIN = 25;

const NOT_RUNNING_TYPES: ReadonlySet<string> = new Set([
  "strength", "cycling", "swimming", "yoga", "cross_training", "rest",
]);

export function isImpactRun(session: PlanSession): boolean {
  return (
    (session.discipline ?? "running") === "running" &&
    !NOT_RUNNING_TYPES.has(session.sessionType)
  );
}

/** What the debrief makes of the weeks. Without one, everything stays easy. */
export function recoveryMode(debrief: RaceDebrief | undefined): RecoveryMode {
  if (!debrief) return "easy";
  if (debrief.body === "pain") return debrief.painGoneAt ? "easy" : "no_run";
  return debrief.body === "fine" && debrief.outcome !== "hard" ? "normal_return" : "easy";
}

/** The easy run this plan was used to: the median of its load weeks. */
function usualEasyRunMin(plan: TrainingPlan): number {
  const minutes = plan.weeks
    .filter((w) => !w.isRecoveryWeek && w.phase !== "taper")
    .flatMap((w) => w.sessions)
    .filter((s) => s.sessionType === "endurance" && !s.isKeySession)
    .map((s) => s.estimatedDurationMin)
    .sort((a, b) => a - b);
  return Math.min(plan.config.raceDistance === "5K" || plan.config.raceDistance === "10K" ? 60 : 40, minutes[Math.floor(minutes.length / 2)] ?? 45);
}

/** `fromDay`: the runs before it (0 = the Monday after the race) are gone, the next one is the first. */
function buildSessions(plan: TrainingPlan, distance: RaceDistance, mode: RecoveryMode, fromDay = 0): PlanSession[][] {
  const { normalRunFromDay } = raceRecoveryProfile(distance);
  const { E } = planPaces(plan.config);
  const easyPace = (E.min + E.max) / 2;
  const usualMin = usualEasyRunMin(plan);
  const maxRunMin = peakKmOf(plan) * MAX_SHARE_OF_PEAK * easyPace;
  const normalRuns = plan.config.runnerLevel === "beginner" ? NORMAL_RUNS_BEGINNER : NORMAL_RUNS;

  const nonImpact = (dayOfWeek: number, nth: number): PlanSession => {
    const { id, discipline, min } = NON_IMPACT[nth % NON_IMPACT.length];
    return {
      dayOfWeek,
      workoutId: id,
      discipline,
      sessionType: "recovery",
      isKeySession: false,
      estimatedDurationMin: min,
      loadScore: computeBlockLoad(min, 1),
    };
  };

  let runs = 0;
  return recoverySlots(distance).map((slots, index) => {
    // A runner whose peak week is short gets shorter jogs, not a bigger week.
    const weekRunMin = slots.reduce((sum, s) => sum + (s.kind === "run" ? s.min : 0), 0);
    const scale = maxRunMin > 0 ? Math.min(1, maxRunMin / weekRunMin) : 1;

    const used = new Set<string>();
    return slots.flatMap(({ day, kind, min }): PlanSession[] => {
      if (kind === "mobility") {
        return [{
          dayOfWeek: day,
          workoutId: min > 25 ? MOBILITY : SHORT_MOBILITY,
          sessionType: "strength",
          isKeySession: false,
          estimatedDurationMin: min,
          loadScore: computeBlockLoad(min, 1),
        }];
      }
      if (index * 7 + day < fromDay) return [];
      const nth = runs++;
      if (mode === "no_run") {
        // The first run gives way to rest, the next ones to the bike and the pool in turn;
        // a fifth one, after an ultra, to rest again: no week repeats a session.
        return nth === 0 || nth > 3 ? [] : [nonImpact(day, nth - 1)];
      }
      const easyMin = Math.max(MIN_RUN_MIN, Math.round((Math.min(min, nth === 0 ? FIRST_RUN_MAX_MIN : min) * scale) / 5) * 5);
      // The first jog after the race is a test of the legs, always easy.
      const normal = mode === "normal_return" && nth > 0 && index * 7 + day + 1 >= normalRunFromDay;
      const minutes = normal ? Math.max(easyMin, usualMin) : easyMin;
      return [{
        dayOfWeek: day,
        workoutId: normal
          ? normalRuns[nth % normalRuns.length]
          : nth === 0 ? FIRST_RUN : EASY_RUNS[min >= 35 ? 1 : 0],
        sessionType: normal ? "endurance" : "recovery",
        isKeySession: false,
        estimatedDurationMin: minutes,
        // Slower than any easy run, and the stretching at the end covers no ground
        targetDistanceKm: (normal ? Math.round : Math.floor)(((minutes - (nth === 0 ? FIRST_RUN_STRETCHING_MIN : 0)) / easyPace) * 2) / 2,
        loadScore: computeBlockLoad(minutes, normal ? 2 : 1),
      }];
    }).map((session) => {
      if (isImpactRun(session)) {
        if (used.has(session.workoutId)) session.workoutId = EASY_RUNS.find((id) => !used.has(id))!;
        used.add(session.workoutId);
      }
      return { ...session, recoverySlot: index * 7 + session.dayOfWeek };
    });
  });
}

/** Restate the week's figures from its sessions, like the generator does. */
function withTotals(week: PlanWeek, peakKm: number): PlanWeek {
  const km = Math.round(week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
  return {
    ...week,
    targetKm: km,
    volumePercent: peakKm > 0 ? Math.min(100, Math.round((km / peakKm) * 100)) : 0,
    weeklyLoadScore: Math.round(week.sessions.reduce((sum, s) => sum + (s.loadScore ?? 0), 0)),
  };
}

const peakKmOf = (plan: TrainingPlan) =>
  plan.peakWeeklyKm ?? Math.max(0, ...plan.weeks.map((w) => w.targetKm ?? 0));

export function hasRaceRecovery(plan: TrainingPlan): boolean {
  return plan.weeks.some((w) => isRecoveryAfterRace(plan, w));
}

/** A plan that ends on its goal race can take the recovery weeks. */
export function canAddRaceRecovery(plan: TrainingPlan): boolean {
  return (
    !!plan.config.raceDistance &&
    (plan.config.planPurpose ?? "race") === "race" &&
    plan.weeks.at(-1)?.sessions.some((s) => s.workoutId === "__race_day__") === true
  );
}

/** The plan's last Sunday. */
function lastSunday(plan: TrainingPlan, weeks: number): string {
  return addDaysToDate(isoDateOnly(getPlanMonday(plan)), weeks * 7 - 1);
}

export function addRaceRecovery(plan: TrainingPlan): TrainingPlan {
  const distance = plan.config.raceDistance;
  if (!distance || !canAddRaceRecovery(plan)) return plan;
  const mode = recoveryMode(plan.raceDebrief);
  const peakKm = peakKmOf(plan);
  const last = plan.weeks.length;
  const added = buildSessions(plan, distance, mode).map((sessions, index): PlanWeek =>
    withTotals({
      weekNumber: last + index + 1,
      phase: "recovery",
      isRecoveryWeek: true,
      volumePercent: 0,
      sessions,
      weekLabel: "Récupération après la course",
      weekLabelEn: "Recovery after the race",
      weekLabelIt: "Recupero dopo la gara",
      weekLabelDe: "Erholung nach dem Rennen",
      weekLabelEs: "Recuperación después de la carrera",
    }, peakKm),
  );
  const totalWeeks = last + added.length;
  const { raceRecovery: _off, ...config } = plan.config;
  return {
    ...plan,
    config: {
      ...config,
      // An undated plan stays undated: its end is read from its week count.
      ...((config.endDate || config.raceDate) && { endDate: lastSunday(plan, totalWeeks) }),
    },
    weeks: [...plan.weeks, ...added],
    totalWeeks,
    phases: [...plan.phases, { phase: "recovery", startWeek: last + 1, endWeek: totalWeeks }],
    ...(plan.raceDebrief && { raceDebrief: { ...plan.raceDebrief, appliedMode: mode } }),
  };
}

export function removeRaceRecovery(plan: TrainingPlan): TrainingPlan {
  if (!hasRaceRecovery(plan)) return plan;
  const weeks = plan.weeks.filter((w) => !isRecoveryAfterRace(plan, w));
  const raceWeek = raceWeekNumber(plan) ?? weeks.length;
  return {
    ...plan,
    config: {
      ...plan.config,
      // Kept in the config so that a link to this plan regenerates it without them.
      raceRecovery: false,
      ...(plan.config.endDate && { endDate: plan.config.raceDate ?? lastSunday(plan, weeks.length) }),
    },
    weeks,
    totalWeeks: weeks.length,
    phases: plan.phases.filter((p) => !(p.phase === "recovery" && p.startWeek > raceWeek)),
  };
}

export const isClosed = (s: PlanSession) =>
  s.status === "completed" || s.status === "modified" || s.status === "skipped";

/**
 * The recovery weeks as the debrief wants them, and the exact list of what
 * moves. Days gone by, closed sessions and what the runner added by hand stay,
 * except that a localised pain also takes out the runs added by hand.
 */
export function adaptRaceRecovery(
  plan: TrainingPlan,
  today: string,
): { updatedPlan: TrainingPlan; changes: AutoChange[] } {
  const debrief = plan.raceDebrief;
  const distance = plan.config.raceDistance;
  const mode = recoveryMode(debrief);
  const applied = debrief?.appliedMode ?? "easy";
  // Already written for this mode. A pain still watches the runs that came in since (a week merged in, a session added).
  const onlyRuns = mode === applied;
  if (!debrief || !distance || (onlyRuns && mode !== "no_run")) return { updatedPlan: plan, changes: [] };

  const monday = getPlanMonday(plan);
  const peakKm = peakKmOf(plan);
  const raceWeek = raceWeekNumber(plan) ?? 0;
  const firstDay = isoDateOnly(getSessionCalendarDate(monday, raceWeek + 1, 0));
  // Running again after a pain starts over from a short first jog, on the day
  // the runs come back and not the day the pain left: none was planned between.
  const painGoneAt = applied === "no_run" && mode !== "no_run" ? today : debrief.painGoneAt;
  const resumeDay = painGoneAt ? Math.round((Date.parse(painGoneAt) - Date.parse(firstDay)) / 86_400_000) : 0;
  const wanted = buildSessions(plan, distance, mode, resumeDay);
  // What the last writing put in each week: the rest was added by hand.
  const written = new Set(buildSessions(plan, distance, applied, resumeDay).flat().map((s) => s.recoverySlot));
  const existing = new Map(plan.weeks.flatMap((w) => w.sessions.map((s) => [s.recoverySlot, { session: s, week: w }] as const)).filter(([slot]) => slot !== undefined));
  const changes: AutoChange[] = [];

  const weeks = plan.weeks.map((week) => {
    const index = week.weekNumber - raceWeek - 1;
    if (!isRecoveryAfterRace(plan, week) || !wanted[index]) return week;
    const target = onlyRuns ? [] : wanted.flat().filter((s) => {
      const old = existing.get(s.recoverySlot);
      if (!old) return Math.floor(s.recoverySlot! / 7) === index && !written.has(s.recoverySlot);
      return old.week.weekNumber === week.weekNumber;
    }).map((s) => ({ ...s, dayOfWeek: existing.get(s.recoverySlot)?.session.dayOfWeek ?? s.dayOfWeek }));
    const isOurs = (s: PlanSession) => s.recoverySlot !== undefined;
    const isPast = (day: number) => isoDateOnly(getSessionCalendarDate(monday, week.weekNumber, day)) < today;
    const stays = (s: PlanSession) =>
      isPast(s.dayOfWeek) ||
      isClosed(s) ||
      ((onlyRuns || !isOurs(s)) && !(mode === "no_run" && isImpactRun(s)));

    const kept = week.sessions.filter(stays);
    const leaving = week.sessions.filter((s) => !stays(s));
    const taken = new Set(kept.filter(isOurs).map((s) => s.recoverySlot));
    const usedIds = new Set(kept.filter(isOurs).map((s) => s.workoutId));
    const placed = target
      .filter((s) => !isPast(s.dayOfWeek) && !taken.has(s.recoverySlot))
      .map((next) => {
        if (isImpactRun(next) && usedIds.has(next.workoutId)) {
          next.workoutId = EASY_RUNS.find((id) => !usedIds.has(id)) ?? next.workoutId;
        }
        usedIds.add(next.workoutId);
        const at = leaving.findIndex((s) => s.recoverySlot === next.recoverySlot);
        const from = at >= 0 ? leaving.splice(at, 1)[0] : undefined;
        const same = from?.workoutId === next.workoutId && from.estimatedDurationMin === next.estimatedDurationMin;
        if (from && same) return from;
        changes.push({
          kind: from ? "swapped" : "added",
          weekNumber: week.weekNumber,
          toDay: next.dayOfWeek,
          workoutId: from?.workoutId,
          toWorkoutId: next.workoutId,
          toDurationMin: next.estimatedDurationMin,
          reason: "race_debrief",
        });
        return next;
      });
    for (const s of leaving) {
      changes.push({ kind: "removed", weekNumber: week.weekNumber, toDay: s.dayOfWeek, workoutId: s.workoutId, reason: "race_debrief" });
    }
    return withTotals(
      { ...week, sessions: [...kept, ...placed].sort((a, b) => a.dayOfWeek - b.dayOfWeek) },
      peakKm,
    );
  });

  changes.sort((a, b) => a.weekNumber - b.weekNumber || (a.toDay ?? 0) - (b.toDay ?? 0));
  if (changes.length === 0) return { updatedPlan: plan, changes };
  return { updatedPlan: { ...plan, weeks, raceDebrief: { ...debrief, painGoneAt, appliedMode: mode } }, changes };
}

/** Writes the changes the runner was shown, or nothing (false) when the plan has moved on since. */
export function applyRaceRecovery(plan: TrainingPlan, shown: AutoChange[], today: string): boolean {
  const { updatedPlan, changes } = adaptRaceRecovery(plan, today);
  if (JSON.stringify(changes) !== JSON.stringify(shown)) return false;
  plan.weeks = updatedPlan.weeks;
  plan.raceDebrief = updatedPlan.raceDebrief;
  return true;
}

/** The debrief once these answers are in. Leaving "pain" is saying it is gone, coming back to it that it is there. */
export function mergeDebrief(
  previous: RaceDebrief | undefined,
  answers: Partial<Pick<RaceDebrief, "outcome" | "body" | "actualTimeSec" | "painGoneAt">>,
  now: Date,
): RaceDebrief | null {
  const { outcome, body, ...rest } = { ...previous, ...answers };
  if (!outcome || !body) return null;
  const [was, is] = [previous?.body === "pain", body === "pain"];
  const painGoneAt = was === is ? rest.painGoneAt : is ? undefined : (rest.painGoneAt ?? isoDateOnly(now));
  return { ...rest, outcome, body, painGoneAt, savedAt: now.toISOString() };
}

/** A copy of the plan starts over: no debrief, and the weeks it had rewritten back to easy. */
export function withoutRaceDebrief(plan: TrainingPlan): TrainingPlan {
  if (!plan.raceDebrief) return plan;
  const { raceDebrief: _dropped, ...rest } = plan;
  const distance = plan.config.raceDistance;
  if (!distance) return rest;
  const raceWeek = raceWeekNumber(plan) ?? 0;
  const defaults = buildSessions(plan, distance, "easy");
  return { ...rest, weeks: plan.weeks.map((week) => isRecoveryAfterRace(plan, week)
    ? withTotals({ ...week, sessions: [...week.sessions.filter((s) => s.recoverySlot === undefined), ...defaults[week.weekNumber - raceWeek - 1]] }, peakKmOf(plan))
    : week) };
}
