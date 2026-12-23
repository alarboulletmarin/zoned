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
import { calculateTrainingPaces, computeBlockLoad } from "./paceEngine";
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
  /** The list of days off changes, even when no session does. */
  daysOffChanged: boolean;
}

// ── The figures ────────────────────────────────────────────────────

/** A break this long, in days, calls for easing back in. */
const SHORT_BREAK = 6;
const LONG_BREAK = 14;
const RETURN_AFTER_SHORT = [0.7];
const RETURN_AFTER_LONG = [0.5, 0.75];

const EASY_RUN_MAX_MIN = 40;
/** What is left of a long run on tired legs. */
const EASED_LONG_RUN_MAX_MIN = 60;
const MIN_RUN_MIN = 20;
const RUNS_PER_LIGHT_WEEK = 3;
/** Hard sessions keep one easy day between them. */
const HARD_SPACING_DAYS = 2;

const EASIER = 1.05;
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

/** Every session an adaptation can put in, for the names of the preview. */
export const ADAPT_SESSION_IDS: readonly string[] = [
  EASY_RUN, ...EASY_RUNS.map(([id]) => id), ...MOBILITY.map(([id]) => id), ...NON_IMPACT.map(([id]) => id),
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
  const { E } = calculateTrainingPaces(plan.config.vma, plan.config.runnerLevel);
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

const returnWindows = (range: DateRange) => {
  const days = daysBetween(range.from, range.to) + 1;
  const factors = days >= LONG_BREAK ? RETURN_AFTER_LONG : days >= SHORT_BREAK ? RETURN_AFTER_SHORT : [];
  return factors.map((factor, i) => ({
    from: addDaysToDate(range.to, 1 + i * 7),
    to: addDaysToDate(range.to, 7 + i * 7),
    factor,
    easyOnly: i === 0,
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
  else draft.set(row, resizeSession(row.to, min), reason);
  if (row.to !== row.from) row.to.fullDurationMin = full;
}

/** Ease back in after each break. Returns the days concerned, those with sessions to run. */
function easeBack(draft: Draft, breaks: DateRange[]): DateRange[] {
  const out: DateRange[] = [];
  for (const range of breaks) {
    const windows = returnWindows(range);
    let touched = false;
    for (const w of windows) {
      for (const row of draft.open((r) => within(r.date, w) && isRun(r.to!))) {
        shorten(draft, row, w.factor, w.easyOnly, "return");
        touched = true;
      }
    }
    if (touched) out.push({ from: windows[0].from, to: windows.at(-1)!.to });
  }
  return out;
}

/** Empty the days off. A key session or a long run looks for another day of its week first. */
function clearDays(draft: Draft, off: ReadonlySet<string>, breaks: DateRange[]): void {
  const easing = breaks.flatMap((b) => returnWindows(b).filter((w) => w.easyOnly));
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
  const longest = Math.max(0, ...runs.filter((r) => r.to.sessionType === "long_run").map((r) => r.to.estimatedDurationMin));
  for (const row of carriers) {
    const min = row.to.estimatedDurationMin * stretch;
    const beside = longRun && isNextDay(row.to.dayOfWeek, longRun.dayOfWeek);
    const most = beside ? Math.min(longest, LONG_RUN_NEIGHBOUR_MAX_MIN) : longest;
    const cap = easy.length > 0 && longest > 0 ? Math.max(most, row.to.estimatedDurationMin) : Infinity;
    draft.set(row, resizeSession(row.to, Math.min(min, cap)), "capacity");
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
      if (request.kind !== "fatigue") returns = easeBack(draft, [range]);
      break;
    }
    case "too_hard": {
      const weeks = loadWeeks(draft, planWeekOfDate(draft.monday, today)).slice(0, request.weeks);
      (request.weeks === 1 ? [0.9] : [0.85, 0.95]).forEach((factor, i) => {
        const n = weeks[i]?.weekNumber;
        if (n !== undefined && lowerWeek(draft, n, factor)) factors.set(n, factor);
      });
      break;
    }
    case "too_easy": {
      const weeks = loadWeeks(draft, planWeekOfDate(draft.monday, today)).filter((w) => w.phase !== "taper");
      // The next block: from the first load week to the recovery week that closes it.
      const start = weeks.findIndex((w) => !w.isRecoveryWeek);
      const end = weeks.findIndex((w, i) => i > start && w.isRecoveryWeek);
      for (const week of start < 0 ? [] : weeks.slice(start, end < 0 ? undefined : end)) {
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
    else draft.set(row, resizeSession(row.to, min), "unavailability");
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
      draft.swapOrDrop(row, NON_IMPACT.map(([id, discipline, max]) => [id, () => ({ discipline, estimatedDurationMin: Math.min(max, min) })] as const), "fatigue");
    } else if (row.to.sessionType === "long_run") {
      draft.easyRun(row, Math.min(EASED_LONG_RUN_MAX_MIN, row.to.estimatedDurationMin), "fatigue");
    } else if (row.to.isKeySession) {
      draft.easyRun(row, Math.min(EASY_RUN_MAX_MIN, row.to.estimatedDurationMin), "fatigue");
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
