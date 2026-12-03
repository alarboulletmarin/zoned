import type { TrainingPlan } from "@/types/plan";
import { getPlanMonday } from "./planDates";
import { mondayOf } from "./todayComposition";

interface TimelineEntry {
  plan: TrainingPlan;
  followed: boolean;
  monday?: Date;
}

// Count calendar days rather than elapsed hours across daylight saving changes.
const day = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
const addDays = (date: Date, count: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);

/** A calendar week belongs to its Thursday's month. */
export function monthForColumn(monday: Date, previousMonday?: Date): Date | null {
  const thursday = addDays(monday, 3);
  const previous = previousMonday ? addDays(previousMonday, 3) : null;
  return previous && previous.getMonth() === thursday.getMonth() && previous.getFullYear() === thursday.getFullYear()
    ? null : thursday;
}

/** Labels are supplied by the caller so naming stays pure and locale independent. */
export function shortSourceName(
  plan: TrainingPlan,
  name: string,
  distanceName: (distance: NonNullable<TrainingPlan["config"]["raceDistance"]>) => string,
): string {
  if (plan.config.isSingleWeek) return name;
  return plan.config.raceDistance ? distanceName(plan.config.raceDistance) : name.replace(/^Plan\s+/i, "");
}

type Interval = TimelineEntry & { start: Date; end: Date };

/** Exclusive end dates: adjacent sources never overlap. */
export function overlapWeeks(a: Interval, b: Interval): number {
  return Math.max(0, (Math.min(day(a.end), day(b.end)) - Math.max(day(a.start), day(b.start))) / 7);
}

/** Homonyms share a row only when their race and follow state also match. */
function sameSource(a: Interval, b: Interval) {
  return !a.plan.config.isSingleWeek && !b.plan.config.isSingleWeek
    && a.followed === b.followed && a.plan.name === b.plan.name
    && a.plan.config.raceDate === b.plan.config.raceDate
    && a.plan.config.raceName === b.plan.config.raceName
    && a.plan.config.raceDistance === b.plan.config.raceDistance
    && day(a.start) === day(b.start) && a.plan.totalWeeks === b.plan.totalWeeks;
}

export function buildComposeTimeline(entries: readonly TimelineEntry[], today: Date) {
  const start = mondayOf(today);
  const intervals = entries.map(entry => {
    const from = entry.monday ? mondayOf(entry.monday) : getPlanMonday(entry.plan);
    return { ...entry, start: from, end: addDays(from, (entry.plan.config.isSingleWeek ? 1 : entry.plan.totalWeeks) * 7) };
  });
  const lastDay = Math.max(day(start), ...intervals.map(entry => day(entry.end)));
  const count = Math.max(6, Math.min(12, Math.ceil((lastDay - day(start)) / 7)));
  const followed = intervals.filter(entry => entry.followed);
  const columns = Array.from({ length: count }, (_, index) => {
    const monday = addDays(start, index * 7);
    return { monday, month: monthForColumn(monday, index > 0 ? addDays(monday, -7) : undefined), sources: followed.filter(entry => entry.start <= monday && entry.end > monday) };
  });
  const followedEnd = followed.length ? addDays(new Date(Math.max(...followed.map(entry => entry.end.getTime()))), -1) : null;
  // Include cumulative weeks beyond the visible twelve-column window too.
  const cumulativeWeeks = [];
  for (let monday = start; followedEnd && monday <= followedEnd; monday = addDays(monday, 7)) {
    const sources = followed.filter(entry => entry.start <= monday && entry.end > monday);
    if (sources.length > 1) cumulativeWeeks.push({ monday, sources });
  }
  const available: (Interval & { count: number })[] = [];
  for (const entry of intervals.filter(entry => !entry.followed)) {
    const existing = available.find(row => sameSource(row, entry));
    if (existing) existing.count++;
    else available.push({ ...entry, count: 1 });
  }
  return { start, columns, intervals, followedEnd, cumulativeWeeks, available };
}

/**
 * The list of the sheet, read once at the opening: followed rows first, then
 * the rest. The caller keeps it while the sheet is open, so no row moves.
 */
export function openingRows(timeline: ReturnType<typeof buildComposeTimeline>): { id: string; count: number }[] {
  return [
    ...timeline.intervals.filter(row => row.followed).map(row => ({ id: row.plan.id, count: 1 })),
    ...timeline.available.map(row => ({ id: row.plan.id, count: row.count })),
  ];
}
