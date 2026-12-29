/**
 * Adapt my plan: holidays, days off, rest, too easy, too hard (#301).
 *
 * One request in, the adapted plan and the exact list of what differs out.
 * The rules work on rows, each holding a session as it was and as it becomes,
 * so the preview is read from the result instead of being logged beside it.
 *
 * Never touched: the race week, closed sessions, days gone by. The weeks after
 * the race belong to the debrief (raceRecovery.ts): days off only empty them.
 *
 * Everything here is pure and draws no random number.
 */

import type { Discipline } from "@/types";
import type { AutoChange, PlanSession, PlanWeek, TrainingPlan, Unavailability } from "@/types/plan";
import { addDaysToDate, getPlanMonday, isoDateOnly, planWeekOfDate } from "@/lib/planDates";
import { isRecoveryAfterRace, raceWeekNumber } from "@/lib/planUtils";
import { EASY_RUN, MAX_WEEKLY_VOLUME_INCREASE } from "./constants";
import { planPaces } from "./goalCalibration";
import { computeBlockLoad } from "./paceEngine";
import { LONG_RUN, stepOf } from "./progressions";
import { BY_FEEL } from "./sessionBuilder";
import { LONG_RUN_NEIGHBOUR_MAX_MIN, isNextDay } from "./weeklyVolumeFit";
import { isClosed, isImpactRun } from "./raceRecovery";

// ── The request ────────────────────────────────────────────────────

export const HOLIDAY_MODES = ["none", "light", "usual"] as const;
export type HolidayMode = (typeof HOLIDAY_MODES)[number];
export const REST_KINDS = ["fatigue", "pain", "illness"] as const;
export type RestKind = (typeof REST_KINDS)[number];

export type AdaptRequest =
  | { reason: "holiday"; from: string; to: string; mode: HolidayMode }
  /** `days` is the whole list the plan should hold, the ones it already has included. */
  | { reason: "unavailable"; days: Unavailability[] }
  | { reason: "rest"; from: string; to: string; kind: RestKind }
  /** `weeks`: it has felt this way for one week, or for two and more. */
  | { reason: "too_easy" | "too_hard"; weeks: 1 | 2 };

export type AdaptReason = AdaptRequest["reason"];

export interface DateRange {
  from: string;
  to: string;
}

export interface AdaptProposal {
  updatedPlan: TrainingPlan;
  changes: AutoChange[];
  /** The days that ease the runner back in after a break. */
  returns: DateRange[];
  /** The dates asked for fall in the race week, which stays as it is. */
  raceWeekKept: boolean;
  /** A long way back that ends close to the race: finishing comes before the time. */
  goalAtRisk: boolean;
  /** The list of days off changes, even when no session does. */
  daysOffChanged: boolean;
}

// ── The figures ────────────────────────────────────────────────────

/** A break this long, in days, calls for easing back in. */
const SHORT_BREAK = 6;
const LONG_BREAK = 14;
/** One light week is a recovery week. Beyond, going back to the full week would double it or more. */
const LIGHT_BREAK = 8;
/** Tired legs kept their easy runs: a week without a hard session is enough, no lower than the ones before. */
const RETURN_AFTER_FATIGUE = [0.9];
/** Fewer days than this between the end of the way back and the race leave no time for the goal. */
const GOAL_NEEDS_DAYS = 28;
const RETURN_AFTER_SHORT = [0.7];
/** Rested legs have little to shed: the first taper week keeps at least this much of the last full week. */
const TAPER_AFTER_RETURN = 0.85;
const RETURN_AFTER_LONG = [0.5, 0.75, 0.9];
/** Beyond four weeks without running, a third, a half, then three quarters, as in Daniels' layoff table. */
const VERY_LONG_BREAK = 29;
const RETURN_AFTER_VERY_LONG = [0.33, 0.5, 0.65, 0.8, 0.9];
/** Whatever was skipped, the way back starts from this much of the planned weeks at least. */
const LEAST_RUN_SHARE = 0.3;
/** A plan never leaves this many days without a run: whoever did not run them was off. */
const NO_RUN_DAYS = 7;
/** Two weeks of holidays cost less than two weeks in bed. */
const RETURN_AFTER_LONG_HOLIDAY = [0.7, 0.85, 0.95];
/** Pain asks for a careful return sooner, and lower: the joint sets the pace, not the lungs. */
const PAIN_BREAK = 3;
const RETURN_AFTER_PAIN = [0.6, 0.75, 0.85];
/** No training at all on the first days of a pain, not even on a bike. */
const PAIN_REST_DAYS = 3;
/** A long run grows by this much at a time on the way back, in minutes. */
const LONG_RUN_STEP_MIN = 10;

/** Six times a minute a little faster, by feel. */
const PICK_UPS = "FAR-018";
const PICK_UPS_MIN = 36;

const EASY_RUN_MAX_MIN = 40;
/** What is left of a long run on tired legs. */
const EASED_LONG_RUN_MAX_MIN = 60;
const MIN_RUN_MIN = 20;
const RUNS_PER_LIGHT_WEEK = 3;
/** Hard sessions keep one easy day between them. */
const HARD_SPACING_DAYS = 2;

const EASIER = 1.1;
/** An easy run stretched further is another session. */
const MAX_EASY_STRETCH = 1.25;

/** Easy runs of the catalogue, with the middle of their usual length. */
const EASY_RUNS: readonly [id: string, min: number][] = [
  ["REC-001", 30], ["END-013", 35], ["REC-004", 40], ["END-008", 45], ["END-014", 45], ["END-001", 50],
];
const MOBILITY: readonly [id: string, min: number][] = [["STR-014", 20], ["STR-016", 30]];
const NON_IMPACT: readonly [id: string, discipline: Discipline, maxMin: number][] = [
  ["CYC-001", "cycling", 40], ["SWM-001", "swimming", 40], ["SWM-002", "swimming", 50],
];

const IF_NO_PAIN = {
  notes: "Facultatif, et seulement si ça ne fait pas mal",
  notesEn: "Optional, and only if it does not hurt",
  notesIt: "Facoltativo, e solo se non fa male",
  notesEs: "Opcional, y solo si no duele",
  notesDe: "Freiwillig, und nur wenn es nicht wehtut",
};

/** Every session an adaptation can put in, for the names of the preview. */
export const ADAPT_SESSION_IDS: readonly string[] = [
  EASY_RUN, PICK_UPS, ...EASY_RUNS.map(([id]) => id), ...MOBILITY.map(([id]) => id), ...NON_IMPACT.map(([id]) => id),
];

// ── Rows ───────────────────────────────────────────────────────────

interface Row {
  week: number;
  date: string;
  from: PlanSession;
  to: PlanSession | null;
  reason: AutoChange["reason"];
}

const isMarker = (s: PlanSession) => s.workoutId === "__race_day__" || s.workoutId === "__intermediate_race__";
const isActivity = (s: PlanSession) => s.workoutId.startsWith("__activity_");
const isRun = (s: PlanSession) => isImpactRun(s) && !isMarker(s) && !isActivity(s);
const isHard = (s: PlanSession) => s.isKeySession || s.sessionType === "long_run" || isMarker(s);
const roundHalf = (km: number) => Math.round(km * 2) / 2;
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
const within = (date: string, r: DateRange) => date >= r.from && date <= r.to;

function easyPaceOf(plan: TrainingPlan): number {
  const { E } = planPaces(plan.config);
  return (E.min + E.max) / 2;
}

/**
 * The figures the generator wrote in the notes, in any language, for the new
 * length. The repetitions are left to the session itself, which counts them.
 */
function resizeNotes(notes: string, min: number, km: number | undefined, ratio: number): string {
  return notes
    .split("\n")
    .filter((line) => !/^\d+ \p{L}+$/u.test(line))
    .map((line) => line
      .replace(/\d+(?:\.\d+)? km \(~\d+ min\)$/, (was) => (km ? `${km} km (~${min} min)` : was))
      .replace(/~(\d+) m D\+$/, (_, gain) => `~${Math.max(50, Math.round((Number(gain) * ratio) / 50) * 50)} m D+`))
    .join("\n");
}

export function resizeSession(s: PlanSession, minutes: number): PlanSession {
  const min = Math.max(Math.min(MIN_RUN_MIN, s.estimatedDurationMin), Math.round(minutes));
  if (min === s.estimatedDurationMin || s.estimatedDurationMin <= 0) return s;
  const ratio = min / s.estimatedDurationMin;
  const next: PlanSession = { ...s, estimatedDurationMin: min };
  if (s.targetDurationMin) next.targetDurationMin = Math.round(s.targetDurationMin * ratio);
  if (s.targetDistanceKm) next.targetDistanceKm = roundHalf(s.targetDistanceKm * ratio);
  if (s.loadScore) next.loadScore = Math.round(s.loadScore * ratio * 10) / 10;
  for (const key of Object.keys(next).filter((k) => k.startsWith("notes")) as "notes"[]) {
    if (next[key]) next[key] = resizeNotes(next[key], min, next.targetDistanceKm, ratio);
  }
  // A loose session counts by its template's range: the new length would not show.
  if (s.precision === "loose") next.precision = "fixed";
  return next;
}

class Draft {
  readonly rows: Row[];
  readonly monday: string;
  private readonly raceWeek: number | null;
  private readonly easyPace: number;
  private readonly afterRace: Set<number>;

  constructor(readonly plan: TrainingPlan, readonly today: string) {
    this.monday = isoDateOnly(getPlanMonday(plan));
    this.raceWeek = raceWeekNumber(plan);
    this.easyPace = easyPaceOf(plan);
    this.afterRace = new Set(plan.weeks.filter((w) => isRecoveryAfterRace(plan, w)).map((w) => w.weekNumber));
    this.rows = plan.weeks.flatMap((w) =>
      w.sessions.map((s): Row => ({ week: w.weekNumber, date: this.dateOf(w.weekNumber, s.dayOfWeek), from: s, to: s, reason: "unavailability" })));
  }

  dateOf(week: number, day: number): string {
    return addDaysToDate(this.monday, (week - 1) * 7 + day);
  }

  weekRange(week: number): DateRange {
    return { from: this.dateOf(week, 0), to: this.dateOf(week, 6) };
  }

  /** What a rule may change: open, still to come, out of the race week. */
  canTouch(r: Row): boolean {
    return r.to !== null && !isMarker(r.from) && !isClosed(r.from) && r.date >= this.today && r.week !== this.raceWeek;
  }

  open(filter: (r: Row) => boolean, afterRaceToo = false): (Row & { to: PlanSession })[] {
    return this.rows.filter((r) => this.canTouch(r) && (afterRaceToo || !this.afterRace.has(r.week)) && filter(r)) as (Row & { to: PlanSession })[];
  }

  set(row: Row, to: PlanSession | null, reason: AutoChange["reason"]): void {
    if (row.to === to) return;
    row.to = to;
    row.reason = reason;
    if (to) row.date = this.dateOf(row.week, to.dayOfWeek);
  }

  private idsIn(week: number, except?: Row): Set<string> {
    return new Set(this.rows.filter((r) => r.week === week && r !== except && r.to).map((r) => r.to!.workoutId));
  }

  /** The easy run that takes the place of a harder session. */
  easyRun(row: Row & { to: PlanSession }, minutes: number, reason: AutoChange["reason"]): void {
    const min = Math.max(Math.min(MIN_RUN_MIN, row.to.estimatedDurationMin), Math.round(minutes));
    const used = this.idsIn(row.week, row);
    const free = EASY_RUNS.filter(([id]) => !used.has(id));
    // A written plan has one easy run: another name for the same jog would only puzzle a beginner.
    const written = this.rows.some((r) => r.from.workoutId === EASY_RUN);
    const [id] = written ? [EASY_RUN] : (free.length > 0 ? free : EASY_RUNS).reduce((a, b) => (Math.abs(b[1] - min) < Math.abs(a[1] - min) ? b : a));
    this.set(row, {
      dayOfWeek: row.to.dayOfWeek,
      workoutId: id,
      sessionType: id.startsWith("REC-") ? "recovery" : "endurance",
      isKeySession: false,
      estimatedDurationMin: min,
      targetDurationMin: min,
      targetDistanceKm: roundHalf(min / this.easyPace),
      loadScore: computeBlockLoad(min, 1),
    }, reason);
  }

  /** The first of `pool` the week does not hold yet, or rest once it holds them all. */
  swapOrDrop(row: Row & { to: PlanSession }, pool: readonly (readonly [id: string, make: () => Partial<PlanSession> & { estimatedDurationMin: number }])[], reason: AutoChange["reason"]): void {
    if (pool.some(([id]) => id === row.to.workoutId)) return;
    const used = this.idsIn(row.week, row);
    const pick = pool.find(([id]) => !used.has(id));
    if (!pick) return this.set(row, null, reason);
    const made = pick[1]();
    this.set(row, {
      dayOfWeek: row.to.dayOfWeek,
      workoutId: pick[0],
      sessionType: "recovery",
      isKeySession: false,
      loadScore: computeBlockLoad(made.estimatedDurationMin, 1),
      ...made,
    }, reason);
  }

  mobility(row: Row & { to: PlanSession }, reason: AutoChange["reason"]): void {
    this.swapOrDrop(row, MOBILITY.map(([id, min]) => [id, () => ({ sessionType: "strength", estimatedDurationMin: Math.min(min, row.to.estimatedDurationMin) })] as const), reason);
  }

  // ── The result ───────────────────────────────────────────────────

  private runs(week: number, side: "from" | "to"): PlanSession[] {
    return this.rows.flatMap((r) => (r.week === week && r[side] && isRun(r[side]!) ? [r[side]!] : []));
  }

  /** Running kilometres of a week, those of a session without distance read from its length. */
  km(week: number, side: "from" | "to" = "to"): number {
    return sum(this.runs(week, side).map((s) => s.targetDistanceKm ?? s.estimatedDurationMin / this.easyPace));
  }

  /**
   * Running kilometres really run before a date, a skipped session counting for
   * nothing. One nobody closed is taken as run: many runners never tick a box.
   */
  ran(week: number, before: string): number {
    return sum(this.rows.flatMap((r) => {
      if (r.week !== week || r.date >= before || !isRun(r.from) || r.from.status === "skipped") return [];
      return [r.from.actualDistanceKm || r.from.targetDistanceKm || (r.from.actualDurationMin || r.from.estimatedDurationMin) / this.easyPace];
    }));
  }

  /** The week with its sessions and its own figures restated, or itself when nothing moved. */
  private restate(week: PlanWeek, factors: ReadonlyMap<number, number>): PlanWeek {
    const rows = this.rows.filter((r) => r.week === week.weekNumber);
    if (rows.every((r) => r.to === r.from)) return week;
    const sessions = rows.flatMap((r) => (r.to ? [r.to] : [])).sort((a, b) => a.dayOfWeek - b.dayOfWeek);
    const [was, is] = [this.km(week.weekNumber, "from"), this.km(week.weekNumber)];
    // Without distances the lengths are rounded to the minute: the factor asked for says it better.
    const asked = factors.get(week.weekNumber);
    const measured = this.runs(week.weekNumber, "from").some((s) => s.targetDistanceKm !== undefined);
    const whole = rows.every((r) => !isRun(r.from) || r.to !== r.from);
    const ratio = asked !== undefined && !measured && whole ? asked : was > 0 ? is / was : 1;
    const next: PlanWeek = { ...week, sessions, volumePercent: Math.round(week.volumePercent * ratio) };
    if (week.targetKm !== undefined) {
      next.targetKm = measured ? Math.max(0, Math.round(week.targetKm + is - was)) : Math.round(week.targetKm * ratio);
    }
    if (week.weeklyLoadScore !== undefined) {
      next.weeklyLoadScore = Math.max(0, Math.round(week.weeklyLoadScore + sum(rows.map((r) => (r.to?.loadScore ?? 0) - (r.from.loadScore ?? 0)))));
    }
    if (week.targetLongRunKm !== undefined) {
      const long = Math.max(0, ...sessions.filter((s) => s.sessionType === "long_run").map((s) => s.targetDistanceKm ?? 0));
      if (long > 0) next.targetLongRunKm = long;
      else delete next.targetLongRunKm;
    }
    // A week that lost this much is a light one, for the audit of the next week too.
    if (week.phase !== "taper" && was > 0 && is <= was * 0.72 && !sessions.some((s) => s.isKeySession)) next.isRecoveryWeek = true;
    return next;
  }

  result(factors: ReadonlyMap<number, number> = new Map()): { updatedPlan: TrainingPlan; changes: AutoChange[] } {
    const changes = this.rows.flatMap((r) => toChange(r) ?? []);
    if (changes.length === 0) return { updatedPlan: this.plan, changes };
    changes.sort((a, b) => a.weekNumber - b.weekNumber || (a.fromDay ?? 0) - (b.fromDay ?? 0));
    const weeks = this.plan.weeks.map((w) => this.restate(w, factors));
    const peak = (key: "targetKm" | "targetLongRunKm") => Math.max(0, ...weeks.map((w) => w[key] ?? 0));
    return {
      changes,
      updatedPlan: {
        ...this.plan,
        weeks,
        ...(this.plan.peakWeeklyKm !== undefined && { peakWeeklyKm: peak("targetKm") || this.plan.peakWeeklyKm }),
        ...(this.plan.peakLongRunKm !== undefined && { peakLongRunKm: peak("targetLongRunKm") || this.plan.peakLongRunKm }),
      },
    };
  }
}

/** What differs between a session and what it becomes, or nothing. */
function toChange({ week, from, to, reason }: Row): AutoChange | null {
  const base = { weekNumber: week, fromDay: from.dayOfWeek, workoutId: from.workoutId, fromDurationMin: from.estimatedDurationMin, reason };
  if (!to) return { kind: "removed", ...base };
  const moved = to.dayOfWeek !== from.dayOfWeek;
  const swapped = to.workoutId !== from.workoutId;
  const resized = to.estimatedDurationMin !== from.estimatedDurationMin;
  if (!moved && !swapped && !resized) return null;
  return {
    kind: swapped ? "swapped" : moved ? "moved" : "resized",
    ...base,
    toDay: to.dayOfWeek,
    ...(swapped && { toWorkoutId: to.workoutId }),
    toDurationMin: to.estimatedDurationMin,
  };
}

// ── Breaks and the way back ────────────────────────────────────────

/** Consecutive days gathered into ranges. */
export function toRanges(days: readonly string[]): DateRange[] {
  const ranges: DateRange[] = [];
  for (const day of [...new Set(days)].sort()) {
    const last = ranges.at(-1);
    if (last && addDaysToDate(last.to, 1) === day) last.to = day;
    else ranges.push({ from: day, to: day });
  }
  return ranges;
}

export function eachDay({ from, to }: DateRange): string[] {
  const days: string[] = [];
  // Two years is the longest plan there is: a mistyped year must not freeze the page.
  for (let d = from; d <= to && days.length < 731; d = addDaysToDate(d, 1)) days.push(d);
  return days;
}

/** What the legs did during the break: nothing when ill, a little on light holidays, most of it when tired. */
type BreakKind = RestKind | "light";
const ranOn = (kind?: BreakKind) => kind === "light" || kind === "fatigue";

const returnWindows = (range: DateRange, kind?: BreakKind) => {
  const days = daysBetween(range.from, range.to) + 1;
  const factors = ranOn(kind) ? (days < LIGHT_BREAK ? [] : kind === "fatigue" ? RETURN_AFTER_FATIGUE : days >= LONG_BREAK ? RETURN_AFTER_LONG_HOLIDAY : RETURN_AFTER_SHORT)
    : days >= VERY_LONG_BREAK ? RETURN_AFTER_VERY_LONG
    : days >= LONG_BREAK ? (kind ? RETURN_AFTER_LONG : RETURN_AFTER_LONG_HOLIDAY)
    : kind === "pain" && days >= PAIN_BREAK ? RETURN_AFTER_PAIN
    : days >= SHORT_BREAK ? RETURN_AFTER_SHORT : [];
  return factors.map((factor, i) => ({
    from: addDaysToDate(range.to, 1 + i * 7),
    to: addDaysToDate(range.to, 7 + i * 7),
    factor,
    easyOnly: i === 0 || (kind === "pain" && i === 1),
  }));
};

/**
 * A run at `factor` of its full length. Counted from the length it had before
 * the first cut, so the same request twice, or dates changed since, does not cut twice.
 */
function shorten(draft: Draft, row: Row & { to: PlanSession }, factor: number, easyOnly: boolean, reason: AutoChange["reason"]): void {
  const full = Math.max(row.to.fullDurationMin ?? 0, row.to.estimatedDurationMin);
  const min = Math.min(row.to.estimatedDurationMin, full * factor);
  if (easyOnly && row.to.isKeySession) draft.easyRun(row, Math.min(EASY_RUN_MAX_MIN, min), reason);
  else draft.set(row, resizeSession(easyOnly ? plain(row.to) : row.to, min), reason);
  if (row.to !== row.from) row.to.fullDurationMin = full;
}

/** Hills, strides and a faster finish are left out: the same run, easy all the way. */
function plain(s: PlanSession): PlanSession {
  if (s.standsFor !== EASY_RUN && s.standsFor !== LONG_RUN) return s;
  const { standsFor, scaledRepetitions: _, paceNotes: _p, notes: _n, notesEn: _e, notesIt: _i, notesEs: _s, notesDe: _d, ...rest } = s;
  return { ...rest, workoutId: standsFor, sessionType: standsFor === LONG_RUN ? "long_run" : "endurance" };
}

/** A hard session by feel and on the flat. */
function pickUps(draft: Draft, row: Row & { to: PlanSession }, reason: AutoChange["reason"]): void {
  draft.easyRun(row, Math.min(PICK_UPS_MIN, row.to.estimatedDurationMin), reason);
  draft.set(row, { ...row.to, ...BY_FEEL, workoutId: PICK_UPS, sessionType: "fartlek", isKeySession: true }, reason);
}

/** A long way back that ends close to the race: finishing comes before the time. */
function isGoalAtRisk(plan: TrainingPlan, { from, to }: DateRange): boolean {
  const raceDate = plan.config.raceDate?.split("T")[0];
  return !!raceDate && daysBetween(from, to) >= 13 && from < raceDate && daysBetween(to, raceDate) < GOAL_NEEDS_DAYS;
}

/**
 * The break as the legs know it. Two weeks in bed after a month of skipped
 * sessions are six weeks without running, not two: it starts after the last run.
 */
function realBreak(draft: Draft, { from, to }: DateRange): DateRange {
  const before = draft.rows.filter((r) => isRun(r.from) && r.date < from);
  const wasRun = (r: Row) => r.from.status !== "skipped" && r.to !== null;
  const lastRun = before.filter(wasRun).map((r) => r.date).sort().at(-1) ?? "";
  const missed = before.filter((r) => !wasRun(r) && r.date > lastRun).map((r) => r.date).sort()[0];
  const isGap = lastRun !== "" && daysBetween(lastRun, from) > NO_RUN_DAYS;
  return { from: isGap ? addDaysToDate(lastRun, 1) : missed ?? from, to };
}

/** Every run of the window is at its reduced length already: the same break was declared before. */
function isEased(draft: Draft, w: { from: string; to: string; factor: number }): boolean {
  const runs = draft.open((r) => within(r.date, w) && isRun(r.to!));
  return runs.length > 0 && runs.every(({ to }) => to.fullDurationMin !== undefined && to.estimatedDurationMin <= Math.max(MIN_RUN_MIN, to.fullDurationMin * w.factor + 1));
}

/** Ease back in after each break. Returns the days concerned, those with sessions to run. */
function easeBack(draft: Draft, breaks: DateRange[], kind?: BreakKind): DateRange[] {
  const out: DateRange[] = [];
  for (const range of breaks.map((b) => realBreak(draft, b))) {
    const windows = returnWindows(range, kind);
    if (windows.length > 0 && isEased(draft, windows[0])) {
      out.push({ from: windows[0].from, to: windows.at(-1)!.to });
      continue;
    }
    let touched = false;
    for (const w of windows) {
      for (const row of draft.open((r) => within(r.date, w) && isRun(r.to!))) {
        // The first week back leaves a day between two runs: the hard session goes rather than turning into one more
        const beside = draft.open((r) => r !== row && isRun(r.to!) && Math.abs(daysBetween(r.date, row.date)) === 1).length > 0;
        const isFirst = w === windows[0];
        if (isFirst && row.to.isKeySession && beside && !ranOn(kind)) draft.set(row, null, "return");
        // Trails and their descents wait for the second week when a joint hurt
        else if (isFirst && kind === "pain" && row.to.sessionType === "long_run") {
          const full = Math.max(row.to.fullDurationMin ?? 0, row.to.estimatedDurationMin);
          // Nor is the first of them much longer than the other runs of that week
          const others = draft.open((r) => r !== row && within(r.date, w) && isRun(r.to!)).map((r) => (r.to!.fullDurationMin ?? r.to!.estimatedDurationMin) * w.factor);
          const most = others.length > 0 ? Math.max(MIN_RUN_MIN, ...others) * 1.5 : Infinity;
          draft.easyRun(row, Math.min(EASY_RUN_MAX_MIN, row.to.estimatedDurationMin * w.factor, most), "return");
          row.to.fullDurationMin = full;
        } else shorten(draft, row, w.factor, w.easyOnly, "return");
        touched = true;
      }
    }
    // Hills and strides wait until the way back is over
    for (const row of draft.open((r) => windows.some((w) => within(r.date, w)))) if (plain(row.to) !== row.to) draft.set(row, plain(row.to), "return");
    if (touched) out.push({ from: windows[0].from, to: windows.at(-1)!.to });
    if (windows.length > 0) {
      climbBack(draft, range.from, range.to, (n) => windows.find((w) => within(draft.weekRange(n).to, w))?.factor, "return", kind);
      // Little time left after a pain: nothing is worth a hill or a hard pace on that joint
      const back = { from: windows[0].from, to: windows.at(-1)!.to };
      if (kind === "pain" && isGoalAtRisk(draft.plan, back)) {
        for (const row of draft.open((r) => r.date > range.to && isRun(r.to!) && r.to!.isKeySession && r.to!.sessionType !== "long_run" && r.to!.workoutId !== PICK_UPS)) pickUps(draft, row, "return");
        for (const row of draft.open((r) => r.date > range.to && plain(r.to!) !== r.to)) draft.set(row, plain(row.to), "return");
      }
    }
  }
  return out;
}

/** Easy and long runs cut so that the week stays within `km`, the long run within `long` minutes. */
function holdTo(draft: Draft, n: number, km: number, long: number, reason: AutoChange["reason"]): void {
  const soft = draft.open((r) => r.week === n && isRun(r.to!) && !isStep(r.to));
  const softKm = sum(soft.map((r) => r.to.targetDistanceKm ?? 0));
  const over = draft.km(n) - km;
  // A rounding kilometre is not a gap: the same request twice changes nothing more
  const ratio = softKm > 0 && over > 1 ? Math.max(0.5, 1 - over / softKm) : 1;
  for (const row of soft) {
    const min = row.to.estimatedDurationMin * ratio;
    const kept = row.to.sessionType === "long_run" ? Math.min(min, long) : min;
    if (kept < row.to.estimatedDurationMin - 1) draft.set(row, resizeSession(row.to, kept), reason);
  }
  // The long run stays the longest
  const runs = draft.open((r) => r.week === n && isRun(r.to!));
  const longMin = runs.find((r) => r.to.sessionType === "long_run")?.to.estimatedDurationMin ?? Infinity;
  for (const row of runs) {
    if (!row.to.isKeySession && row.to.estimatedDurationMin > longMin) draft.set(row, resizeSession(row.to, longMin), reason);
  }
}

const isStep = (s: PlanSession | null): s is PlanSession => !!s && isRun(s) && (s.isKeySession || (s.sessionType === "long_run" && !!s.scaledRepetitions));
const nameOf = (s: PlanSession) => s.standsFor ?? stepOf(s);

/**
 * What follows a break or a step down. The plan used to go on as if nothing had
 * happened: 38 km before two weeks off, 51 on the third week back, with the
 * hardest session of the plan. It now climbs from the last full week before
 * `from`, 10% at a time, and no session comes before the one that leads to it.
 * `share` is the part of that week still allowed in week `n`, when it is reduced.
 * After a light break, the long run does not start again from nothing.
 */
function climbBack(draft: Draft, from: string, to: string, share: (n: number) => number | undefined, reason: AutoChange["reason"], kind?: BreakKind): void {
  const race = raceWeekNumber(draft.plan);
  const first = planWeekOfDate(draft.monday, from);
  const isLoad = (w: PlanWeek) => !w.isRecoveryWeek && !w.intermediateRace && w.phase !== "taper" && w.weekNumber !== race;
  // A plan started on a Friday has a first week of two runs: nothing to climb from
  const start = draft.plan.config.startDate;
  const isWhole = (w: PlanWeek) => !start || draft.weekRange(w.weekNumber).from >= start.split("T")[0];
  const loads = draft.plan.weeks.filter((w) => isLoad(w) && isWhole(w));
  const ranBefore = loads.filter((w) => w.weekNumber < first).slice(-3);
  // Nothing was run before a break that swallowed the start of the plan: its first week is where the runner was
  const isFromStart = ranBefore.length === 0 && !draft.rows.some((r) => r.date < from && isRun(r.from) && r.from.status !== "skipped") && from < draft.today;
  const before = isFromStart ? loads.slice(0, 1) : ranBefore;
  if (before.length === 0) return;
  const longest = (n: number, side: "from" | "to") => Math.max(0, ...draft.rows.filter((r) => r.week === n && r[side]?.sessionType === "long_run").map((r) => r[side]!.estimatedDurationMin));
  // What was run of these weeks, not what was planned: half of the sessions skipped is half of the legs
  const plannedKm = sum(before.map((w) => draft.km(w.weekNumber, "from")));
  const kept = isFromStart || plannedKm === 0 ? 1
    : Math.min(1, Math.max(LEAST_RUN_SHARE, sum(before.map((w) => draft.ran(w.weekNumber, from))) / plannedKm));
  let km = Math.max(...before.map((w) => draft.km(w.weekNumber, "from"))) * kept;
  const longRuns = before.map((w) => draft.rows.filter((r) => r.week === w.weekNumber && r.from.sessionType === "long_run" && r.from.status !== "skipped").map((r) => r.from.estimatedDurationMin));
  let long = Math.max(0, ...longRuns.flat()) || Math.max(...before.map((w) => longest(w.weekNumber, "from"))) * kept;

  // The sessions, day by day of the week: each day grows its own
  const days = new Map<number, Row[]>();
  for (const row of draft.rows) if (isStep(row.from) && row.week !== race) days.set(row.from.dayOfWeek, [...(days.get(row.from.dayOfWeek) ?? []), row]);
  for (const rows of days.values()) {
    const steps: PlanSession[] = [];
    for (const { from: s, week } of rows) {
      const taper = draft.plan.weeks.find((w) => w.weekNumber === week)?.phase === "taper";
      if (!taper && !steps.some((x) => nameOf(x) === nameOf(s))) steps.push(s);
    }
    let reached = Math.max(-1, ...rows.filter((r) => r.date < from && r.from.status !== "skipped").map((r) => steps.findIndex((x) => nameOf(x) === nameOf(r.from))));
    let again = true;
    for (const row of rows) {
      if (row.date <= to || !draft.canTouch(row) || !isStep(row.to)) continue;
      const wanted = steps.findIndex((x) => nameOf(x) === nameOf(row.from));
      const isTaper = draft.plan.weeks.find((w) => w.weekNumber === row.week)?.phase === "taper";
      const allowed = Math.max(0, again || isTaper ? reached : reached + 1);
      // After a break, the first one is by feel and on the flat, whatever the plan prepares
      if (reason === "return" && again && !isTaper && row.to.isKeySession) {
        pickUps(draft, row as Row & { to: PlanSession }, reason);
        again = false;
        continue;
      }
      again = false;
      if (wanted > allowed) {
        draft.set(row, { ...steps[allowed], dayOfWeek: row.to.dayOfWeek }, reason);
        const part = share(row.week);
        if (part !== undefined) shorten(draft, row as Row & { to: PlanSession }, part, false, reason);
      }
      reached = Math.max(reached, Math.min(wanted, allowed));
    }
  }

  const planned = Math.max(...draft.plan.weeks.filter(isLoad).map((w) => draft.km(w.weekNumber, "from")));
  let peak = km;
  let last: number | undefined;
  for (const week of draft.plan.weeks) {
    const n = week.weekNumber;
    if (draft.weekRange(n).to <= to || n === race) continue;
    const part = share(n);
    // A taper is a share of the biggest week: a lower peak lowers it too
    const most = week.phase === "taper" ? Math.max((draft.km(n, "from") / planned) * peak, reason === "return" && last ? draft.km(last) * TAPER_AFTER_RETURN : 0) : km * (part ?? 1);
    // After "too hard", a light week stays lighter than the ones it follows. After a break it is a step up already.
    const light = week.isRecoveryWeek && reason === "fatigue" && last ? draft.km(last) / draft.km(last, "from") : 1;
    // Right after a break, the long run also climbs from the longest run of the week before
    const back = reason === "return" && !ranOn(kind) && (part ?? share(n - 1)) !== undefined && Math.max(0, ...draft.rows.filter((r) => r.week === n - 1 && r.to && isRun(r.to)).map((r) => r.to!.estimatedDurationMin));
    const soon = back ? back + 2 * LONG_RUN_STEP_MIN : Infinity;
    holdTo(draft, n, Math.min(most, draft.km(n, "from") * light), Math.min(soon, long * (part ?? 1), light < 1 ? longest(n, "from") * light : Infinity), reason);
    if (isLoad(week)) last = n;
    if (part !== undefined || !isLoad(week)) continue;
    peak = Math.max(peak, draft.km(n));
    km = Math.max(km, draft.km(n)) * (1 + MAX_WEEKLY_VOLUME_INCREASE);
    long = Math.max(long, longest(n, "to")) + LONG_RUN_STEP_MIN;
  }
}

/** Empty the days off. A key session or a long run looks for another day of its week first. */
function clearDays(draft: Draft, off: ReadonlySet<string>, breaks: DateRange[]): void {
  const easing = breaks.flatMap((b) => returnWindows(realBreak(draft, b)).filter((w) => w.easyOnly));
  const blocked = draft.open((r) => off.has(r.date), true);
  const order = (s: PlanSession) => (s.sessionType === "long_run" ? 0 : s.isKeySession ? 1 : 2);
  for (const row of blocked.sort((a, b) => order(a.from) - order(b.from))) {
    const target = isRun(row.to) && isHard(row.to) ? findDay(draft, row, off, easing) : null;
    if (!target) {
      draft.set(row, null, "unavailability");
      continue;
    }
    if (target.replaces) draft.set(target.replaces, null, "unavailability");
    draft.set(row, { ...row.to, dayOfWeek: target.day }, "unavailability");
  }
}

function findDay(draft: Draft, row: Row, off: ReadonlySet<string>, easing: DateRange[]): { day: number; replaces?: Row } | null {
  const others = draft.rows.filter((r) => r !== row && r.to);
  // What sits on a day off and can leave it does not count; a race or a closed session stays.
  const hardDates = others.filter((r) => isHard(r.to!) && !(off.has(r.date) && draft.canTouch(r))).map((r) => r.date);
  const options = [0, 1, 2, 3, 4, 5, 6].flatMap((day) => {
    const date = draft.dateOf(row.week, day);
    if (off.has(date) || date < draft.today || easing.some((w) => within(date, w))) return [];
    if (hardDates.some((d) => Math.abs(daysBetween(d, date)) < HARD_SPACING_DAYS)) return [];
    const there = others.filter((r) => r.date === date);
    const run = there.filter((r) => isRun(r.to!));
    // A session already done that day fills it; an easy run gives its day up.
    if (run.length > 1 || run.some((r) => isClosed(r.from))) return [];
    return [{ day, replaces: run[0], cost: run.length * 20 + (there.length > 0 ? 10 : 0) + Math.abs(day - row.from.dayOfWeek) }];
  });
  return options.sort((a, b) => a.cost - b.cost)[0] ?? null;
}

// ── Less or more, week by week ─────────────────────────────────────

/** Weeks the volume rules may change, in order. */
function loadWeeks(draft: Draft, after: number): PlanWeek[] {
  const race = raceWeekNumber(draft.plan);
  return draft.plan.weeks.filter((w) =>
    w.weekNumber > after && w.weekNumber !== race && !isRecoveryAfterRace(draft.plan, w) && !w.intermediateRace);
}

/** Shorter runs. False when the week had none left to change. */
function lowerWeek(draft: Draft, week: number, factor: number, easyOnly = false): boolean {
  const rows = draft.open((r) => r.week === week && isRun(r.to!));
  for (const row of rows) shorten(draft, row, factor, easyOnly, "fatigue");
  return rows.some((r) => r.to !== r.from);
}

/**
 * More volume, carried by the easy runs as in the generator, within the weekly
 * increase the plan allows itself and never above its peak. Returns the factor
 * applied, 1 when the week has no room.
 */
function raiseWeek(draft: Draft, week: PlanWeek, asked: number): number {
  const n = week.weekNumber;
  const already = week._originalVolumePercent ? week.volumePercent / week._originalVolumePercent : 1;
  const wanted = asked / Math.max(1, already);
  const now = draft.km(n);
  const load = draft.plan.weeks.filter((w) => !isRecoveryAfterRace(draft.plan, w));
  const previous = load.filter((w) => w.weekNumber < n && !w.isRecoveryWeek && draft.km(w.weekNumber) > 0).at(-1);
  const peak = Math.max(...load.map((w) => draft.km(w.weekNumber, "from")));
  const ceiling = Math.min(peak, previous ? draft.km(previous.weekNumber) * (1 + MAX_WEEKLY_VOLUME_INCREASE) : Infinity);
  const factor = Math.min(wanted, 100 / Math.max(1, week.volumePercent), now > 0 ? ceiling / now : 1);
  // Under 2%, a minute here and there: nothing a runner would feel.
  if (factor < 1.02) return 1;

  const runs = draft.open((r) => r.week === n && isRun(r.to!));
  const easy = runs.filter((r) => !isHard(r.to));
  const carriers = easy.length > 0 ? easy : runs.filter((r) => r.to.sessionType === "long_run");
  const minutes = sum(carriers.map((r) => r.to.estimatedDurationMin));
  if (minutes === 0) return 1;
  const all = sum(runs.map((r) => r.to.estimatedDurationMin));
  const stretch = Math.min(MAX_EASY_STRETCH, 1 + ((factor - 1) * all) / minutes);
  const longRun = runs.find((r) => r.to.sessionType === "long_run")?.to;
  // Nor longer than the plan ever asks for: a bump, then back, makes no sense to whoever runs it
  const usual = Math.max(0, ...draft.rows.filter((r) => isRun(r.from) && !isHard(r.from)).map((r) => r.from.estimatedDurationMin));
  const longest = Math.max(0, ...runs.filter((r) => r.to.sessionType === "long_run").map((r) => r.to.estimatedDurationMin));
  for (const row of carriers) {
    const min = row.to.estimatedDurationMin * stretch;
    const beside = longRun && isNextDay(row.to.dayOfWeek, longRun.dayOfWeek);
    const most = beside ? Math.min(longest, LONG_RUN_NEIGHBOUR_MAX_MIN) : longest;
    const cap = easy.length > 0 && longest > 0 ? Math.max(most, row.to.estimatedDurationMin) : Infinity;
    draft.set(row, resizeSession(row.to, Math.min(min, cap, Math.max(usual, row.to.estimatedDurationMin * EASIER))), "capacity");
  }
  return carriers.some((r) => r.to !== r.from) ? factor : 1;
}

/** The volume a week had before the first adaptation, so that two in a row do not pile up. */
function keepOriginals(plan: TrainingPlan, before: TrainingPlan, weeks: Iterable<number>): void {
  for (const n of weeks) {
    const [week, was] = [plan.weeks.find((w) => w.weekNumber === n), before.weeks.find((w) => w.weekNumber === n)];
    if (!week || !was || week === was || week._originalVolumePercent !== undefined) continue;
    week._originalVolumePercent = was.volumePercent;
    week._originalTargetKm = was.targetKm;
    week._originalIsRecovery = was.isRecoveryWeek;
  }
}

export type VolumeStep = { week: number; factor: number; recovery?: boolean };

/** The weekly volume rules of adapt.ts, written into the sessions still to come. */
export function applyVolumeSteps(plan: TrainingPlan, steps: VolumeStep[], today: string): { updatedPlan: TrainingPlan; changes: AutoChange[]; factors: ReadonlyMap<number, number> } {
  const draft = new Draft(plan, today);
  const factors = new Map<number, number>();
  for (const { week: n, factor, recovery } of steps) {
    const week = plan.weeks.find((w) => w.weekNumber === n);
    if (!week) continue;
    if (factor < 1) {
      if (lowerWeek(draft, n, factor, recovery)) factors.set(n, factor);
    } else {
      const raised = raiseWeek(draft, week, factor);
      if (raised > 1) factors.set(n, raised);
    }
  }
  const { updatedPlan, changes } = draft.result(factors);
  for (const { week: n, recovery } of steps) {
    const week = updatedPlan.weeks.find((w) => w.weekNumber === n);
    if (recovery && week && week !== plan.weeks.find((w) => w.weekNumber === n)) week.isRecoveryWeek = true;
  }
  keepOriginals(updatedPlan, plan, factors.keys());
  return { updatedPlan, changes, factors };
}

// ── The entry point ────────────────────────────────────────────────

const byDate = (a: Unavailability, b: Unavailability) => a.date.localeCompare(b.date);

export function proposeAdaptation(plan: TrainingPlan, request: AdaptRequest, today: string): AdaptProposal {
  const draft = new Draft(plan, today);
  const saved = plan.config.unavailabilities ?? [];
  let daysOff = saved;
  let asked: DateRange[] = [];
  let returns: DateRange[] = [];
  const factors = new Map<number, number>();

  const takeOff = (list: Unavailability[]) => {
    const unique = new Map(list.map((u) => [u.date, u]));
    const next = [...unique.values()].sort(byDate);
    const known = new Set(saved.map((u) => u.date));
    const off = new Set(next.map((u) => u.date));
    // A break already dealt with has nothing left on its days: easing back in twice would halve it again.
    const pending = new Set(draft.open((r) => off.has(r.date) && (!known.has(r.date) || isRun(r.to!)), true).map((r) => r.date));
    const breaks = toRanges([...off]).filter((r) => r.to >= addDaysToDate(today, -LONG_BREAK) && eachDay(r).some((d) => !known.has(d) || pending.has(d)));
    asked = breaks;
    clearDays(draft, off, breaks);
    returns = easeBack(draft, breaks);
    if (JSON.stringify(next) !== JSON.stringify([...saved].sort(byDate))) daysOff = next;
  };

  switch (request.reason) {
    case "holiday": {
      const range = { from: request.from, to: request.to };
      asked = request.mode === "usual" ? [] : [range];
      if (request.mode === "none") {
        const known = new Set(saved.map((u) => u.date));
        takeOff([...saved, ...eachDay(range).filter((d) => !known.has(d)).map((date): Unavailability => ({ date, reason: "travel" }))]);
      } else if (request.mode === "light") {
        lightDays(draft, range);
        returns = easeBack(draft, [range], "light");
      }
      break;
    }
    case "unavailable":
      takeOff(request.days);
      break;
    case "rest": {
      const range = { from: request.from, to: request.to };
      asked = [range];
      restDays(draft, range, request.kind);
      returns = easeBack(draft, [range], request.kind);
      break;
    }
    case "too_hard": {
      // Said by Thursday, it changes the week itself: waiting for the next one left the runner in what hurt.
      const now = planWeekOfDate(draft.monday, today);
      const thisWeek = daysBetween(draft.weekRange(now).from, today) <= 3;
      const weeks = loadWeeks(draft, thisWeek ? now - 1 : now).slice(0, request.weeks);
      (request.weeks === 1 ? [0.9] : [0.85, 0.95]).forEach((factor, i) => {
        const n = weeks[i]?.weekNumber;
        if (n !== undefined && lowerWeek(draft, n, factor)) factors.set(n, factor);
      });
      if (factors.size > 0) {
        const from = draft.weekRange(Math.min(...factors.keys())).from;
        climbBack(draft, from, addDaysToDate(from, -1), (n) => factors.get(n), "fatigue");
      }
      break;
    }
    case "too_easy": {
      const now = planWeekOfDate(draft.monday, today);
      const thisWeek = request.weeks === 2 && daysBetween(draft.weekRange(now).from, today) <= 3;
      const weeks = loadWeeks(draft, thisWeek ? now - 1 : now).filter((w) => w.phase !== "taper");
      // Three more minutes on an easy run is nothing one feels: each hard session gives way to the next one.
      if (request.weeks === 2) {
        const numbers = new Set(weeks.map((w) => w.weekNumber));
        const hard = draft.open((r) => numbers.has(r.week) && r.to!.isKeySession && isRun(r.to!));
        for (const row of hard) {
          const next = hard.find((r) => r.week > row.week && r.from.dayOfWeek === row.from.dayOfWeek);
          if (!next || nameOf(next.from) === nameOf(row.from) || next.from.estimatedDurationMin < row.from.estimatedDurationMin) continue;
          draft.set(row, { ...next.from, dayOfWeek: row.to.dayOfWeek }, "capacity");
          const last = draft.plan.weeks.filter((w) => w.weekNumber < row.week && !w.isRecoveryWeek && !isRecoveryAfterRace(draft.plan, w) && draft.km(w.weekNumber) > 0).at(-1);
          const peak = Math.max(...weeks.map((w) => draft.km(w.weekNumber, "from")));
          const most = Math.min(peak, last ? draft.km(last.weekNumber) * (1 + MAX_WEEKLY_VOLUME_INCREASE) : peak);
          holdTo(draft, row.week, Math.max(most, draft.km(row.week, "from")), Infinity, "capacity");
        }
      }
      for (const week of weeks.filter((w) => !w.isRecoveryWeek)) {
        const factor = raiseWeek(draft, week, EASIER);
        if (factor > 1) factors.set(week.weekNumber, factor);
        if (factor > 1 && request.weeks === 1) break;
      }
      break;
    }
  }

  const result = draft.result(factors);
  if (result.changes.length > 0) keepOriginals(result.updatedPlan, plan, factors.keys());
  const daysOffChanged = daysOff !== saved;
  const race = raceWeekNumber(plan);
  return {
    ...result,
    updatedPlan: daysOffChanged
      ? { ...result.updatedPlan, config: { ...result.updatedPlan.config, unavailabilities: daysOff } }
      : result.updatedPlan,
    returns,
    goalAtRisk: returns.some((r) => isGoalAtRisk(plan, r)),
    raceWeekKept: race !== null && [...asked, ...returns].some((r) => r.from <= draft.weekRange(race).to && r.to >= draft.weekRange(race).from),
    daysOffChanged,
  };
}

/** A few short easy runs a week, a day apart, and nothing else. */
function lightDays(draft: Draft, range: DateRange): void {
  const perWeek = new Map<number, number>();
  let last = "";
  for (const row of draft.open((r) => within(r.date, range)).sort((a, b) => a.date.localeCompare(b.date))) {
    const count = perWeek.get(row.week) ?? 0;
    if (!isRun(row.to) || count >= RUNS_PER_LIGHT_WEEK || (last && daysBetween(last, row.date) < HARD_SPACING_DAYS)) {
      draft.set(row, null, "unavailability");
      continue;
    }
    perWeek.set(row.week, count + 1);
    last = row.date;
    const min = Math.min(EASY_RUN_MAX_MIN, row.to.estimatedDurationMin);
    if (isHard(row.to)) draft.easyRun(row, min, "unavailability");
    else draft.set(row, resizeSession(plain(row.to), min), "unavailability");
  }
}

function restDays(draft: Draft, range: DateRange, kind: RestKind): void {
  if (kind === "illness") {
    for (const row of draft.open((r) => within(r.date, range), true)) draft.set(row, null, "fatigue");
    return;
  }
  for (const row of draft.open((r) => within(r.date, range))) {
    if (row.to.sessionType === "strength") {
      draft.mobility(row, "fatigue");
    } else if (!isRun(row.to)) {
      continue;
    } else if (kind === "pain") {
      const min = row.to.estimatedDurationMin;
      if (daysBetween(range.from, row.date) < PAIN_REST_DAYS) draft.set(row, null, "fatigue");
      else draft.swapOrDrop(row, NON_IMPACT.map(([id, discipline, max]) => [id, () => ({ discipline, estimatedDurationMin: Math.min(max, min), ...IF_NO_PAIN })] as const), "fatigue");
    } else if (row.to.sessionType === "long_run") {
      draft.easyRun(row, Math.min(EASED_LONG_RUN_MAX_MIN, row.to.estimatedDurationMin), "fatigue");
    } else if (row.to.isKeySession) {
      draft.easyRun(row, Math.min(EASY_RUN_MAX_MIN, row.to.estimatedDurationMin), "fatigue");
    } else if (plain(row.to) !== row.to) {
      draft.set(row, plain(row.to), "fatigue");
    }
  }
}

/** Writes what the runner was shown, or nothing (false) when the plan has moved on since. */
export function applyAdaptation(plan: TrainingPlan, request: AdaptRequest, shown: AdaptProposal, today: string): boolean {
  const fresh = proposeAdaptation(plan, request, today);
  const seen = (p: AdaptProposal) => JSON.stringify([p.changes, p.returns, p.updatedPlan.config.unavailabilities ?? []]);
  if (seen(fresh) !== seen(shown)) return false;
  Object.assign(plan, fresh.updatedPlan);
  return true;
}

// ── A first guess at the reason ────────────────────────────────────

const RECENT_DAYS = 14;

/** What the last two weeks point to, to preselect a reason. Never applied by itself. */
export function suggestReason(plan: TrainingPlan, today: string): { reason: AdaptReason; kind?: RestKind } | null {
  const monday = isoDateOnly(getPlanMonday(plan));
  const recent = plan.weeks
    .flatMap((w) => w.sessions.map((s) => ({ s, date: addDaysToDate(monday, (w.weekNumber - 1) * 7 + s.dayOfWeek) })))
    .filter(({ s, date }) => isClosed(s) && date <= today && daysBetween(date, today) <= RECENT_DAYS)
    .sort((a, b) => b.date.localeCompare(a.date));
  const kinds = { illness: "illness", pain: "pain", fatigue: "fatigue" } as const;
  for (const { s } of recent) {
    if (s.status === "skipped" && s.skipReason && s.skipReason in kinds) return { reason: "rest", kind: kinds[s.skipReason as RestKind] };
  }
  const rpe = recent.flatMap(({ s }) => (s.rpe ? [s.rpe] : [])).slice(0, 5);
  if (rpe.length < 3) return null;
  const average = sum(rpe) / rpe.length;
  return average > 8 ? { reason: "too_hard" } : average < 5 ? { reason: "too_easy" } : null;
}
