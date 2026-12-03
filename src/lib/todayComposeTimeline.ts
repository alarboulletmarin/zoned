import type { TrainingPlan } from "@/types/plan";
import { getPlanMonday } from "./planDates";
import { mondayOf } from "./todayComposition";

interface TimelineEntry {
  plan: TrainingPlan;
  followed: boolean;
  monday?: Date;
}

// Calendar days, so a change of UTC offset never stretches a week on the chart.
const day = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
const addDays = (date: Date, count: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);

/** End dates are exclusive, including overlaps and calendar weeks. */
export function buildComposeTimeline(entries: readonly TimelineEntry[], today: Date) {
  const start = mondayOf(today);
  const dated = entries.map(entry => {
    const from = entry.monday ? mondayOf(entry.monday) : getPlanMonday(entry.plan);
    return { ...entry, start: from, end: addDays(from, entry.plan.totalWeeks * 7) };
  });
  const end = new Date(Math.max(addDays(start, 7).getTime(), ...dated.map(entry => entry.end.getTime())));
  const totalDays = day(end) - day(start);
  const position = (date: Date) => Math.max(0, Math.min(100, (day(date) - day(start)) / totalDays * 100));
  const range = (from: Date, to: Date) => ({ left: position(from), width: position(to) - position(from) });
  const intervals = dated.map(entry => ({ ...entry, ...range(entry.start, entry.end) }));
  // Merge followed spans before finding holes; a trailing empty tail is not a gap.
  const followed = intervals.filter(entry => entry.followed && entry.width > 0)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const gaps: { start: Date; end: Date; left: number; width: number }[] = [];
  let coveredUntil = followed[0]?.end;
  for (const entry of followed.slice(1)) {
    if (coveredUntil && coveredUntil < entry.start) {
      gaps.push({ start: coveredUntil, end: entry.start, ...range(coveredUntil, entry.start) });
    }
    if (!coveredUntil || entry.end > coveredUntil) coveredUntil = entry.end;
  }
  // Keep the individual intervals for list metadata and group only the figure.
  const tracks: (typeof intervals[number] & { count: number })[] = [];
  for (const entry of intervals) {
    const existing = tracks.find(track => track.plan.name === entry.plan.name
      && track.plan.nameEn === entry.plan.nameEn && track.followed === entry.followed);
    if (existing && !entry.plan.config.isSingleWeek) {
      existing.count++;
      existing.start = new Date(Math.min(existing.start.getTime(), entry.start.getTime()));
      existing.end = new Date(Math.max(existing.end.getTime(), entry.end.getTime()));
      Object.assign(existing, range(existing.start, existing.end));
    } else tracks.push({ ...entry, count: 1 });
  }
  const months = [{ date: start, left: 0 }];
  for (let date = new Date(start.getFullYear(), start.getMonth() + 1, 1); date < end; date = new Date(date.getFullYear(), date.getMonth() + 1, 1)) {
    months.push({ date, left: position(date) });
  }
  const followedPlans = dated.filter(entry => entry.followed && !entry.plan.config.isSingleWeek);
  const overlaps = [];
  for (let i = 0; i < followedPlans.length; i++) {
    for (let j = i + 1; j < followedPlans.length; j++) {
      const a = followedPlans[i];
      const b = followedPlans[j];
      const from = new Date(Math.max(a.start.getTime(), b.start.getTime()));
      const to = new Date(Math.min(a.end.getTime(), b.end.getTime()));
      if (from < to) overlaps.push({ a: a.plan, b: b.plan, start: from, end: to });
    }
  }
  return { start, end, intervals, tracks, gaps, months, todayLeft: position(today), overlaps };
}

/** A short mono month fits in 40px, with 8px before the next label. */
export function visibleTimelineMonths(months: readonly { date: Date; left: number }[], width: number) {
  if (width <= 0) return [];
  const candidates = months.length > 1 && months[1].left / 100 * width < 48
    ? months.slice(1) : months;
  const labels: { date: Date; left: number }[] = [];
  let previous = -48;
  for (const month of candidates) {
    const left = Math.max(0, Math.min(month.left / 100 * width, width - 40));
    if (left - previous < 48) continue;
    labels.push({ date: month.date, left: left / width * 100 });
    previous = left;
  }
  return labels;
}
