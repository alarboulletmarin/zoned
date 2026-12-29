import type { PlanSession, PlanWeek } from "@/types/plan";
import type { PrebuiltPlan } from "../types";

/**
 * Written by hand, not by scripts/regenerate-prebuilt-plans.ts: the generator
 * starts at 30 minutes of running, and this plan starts at eight times one.
 *
 * Each outing is [session, minutes, km], the walks included, for a run at about
 * 8 min/km and a walk at 11. No pace is given: being able to talk is the rule.
 */
type Outing = [workoutId: string, minutes: number, km: number];

const WEEKS: [Outing, Outing, Outing][] = [
  same(["END-025", 29, 3]),
  same(["END-026", 33, 3.5]),
  same(["END-027", 33, 3.5]),
  same(["END-028", 36, 4]),
  same(["END-029", 36, 4]),
  same(["END-030", 39, 4.5]),
  same(["END-031", 38, 4.5]),
  same(["END-032", 36, 4]),
  [["END-033", 35, 4], ["END-034", 30, 3.5], ["END-034", 30, 3.5]],
  [["END-034", 35, 4], ["END-034", 35, 4], ["END-034", 40, 4.5]],
];

/** Tuesday, Thursday, Sunday: always a day without running in between. */
const DAYS = [1, 3, 6];

function same(outing: Outing): [Outing, Outing, Outing] {
  return [outing, outing, outing];
}

const kmOf = (outings: Outing[]) => outings.reduce((sum, [, , km]) => sum + km, 0);
const peakKm = Math.max(...WEEKS.map(kmOf));

/** Five minutes of walking at each end of every outing. */
const WALKS_MIN = 10;

function note(week: number, i: number): Pick<PlanSession, "notes" | "notesEn"> {
  const [workoutId, minutes] = WEEKS[week][i];
  if (workoutId === "END-034") {
    const run = minutes - WALKS_MIN;
    return { notes: `${run} min de course sans marcher, assez lentement pour pouvoir parler`, notesEn: `${run} min of running without walking, slowly enough to talk` };
  }
  if (i < 2) return { notes: "Cours assez lentement pour pouvoir parler", notesEn: "Run slowly enough to talk" };
  return { notes: "Semaine trop dure ? Refais-la avant de passer à la suivante.", notesEn: "Week too hard? Do it again before moving on." };
}

const weeks: PlanWeek[] = WEEKS.map((outings, w) => ({
  weekNumber: w + 1,
  phase: w < 7 ? "base" : w < 9 ? "build" : "peak",
  isRecoveryWeek: false,
  volumePercent: Math.round((kmOf(outings) / peakKm) * 100),
  sessions: outings.map(([workoutId, minutes, km], i) => ({
    dayOfWeek: DAYS[i],
    workoutId,
    sessionType: "endurance",
    isKeySession: w === WEEKS.length - 1 && i === 2,
    estimatedDurationMin: minutes,
    targetDurationMin: minutes,
    targetDistanceKm: km,
    ...note(w, i),
  })),
  weekLabel: `S${w + 1}`,
  weekLabelEn: `W${w + 1}`,
  targetKm: kmOf(outings),
}));

export const planZeroA30Minutes: PrebuiltPlan = {
  id: "zero-a-30-minutes",
  slug: "zero-a-30-minutes",
  name: "De zéro à 30 minutes",
  nameEn: "From Zero to 30 Minutes",
  description: "10 semaines pour apprendre à courir 30 minutes sans t'arrêter. Trois sorties par semaine, où la course remplace peu à peu la marche. Une semaine trop dure ? Tu la refais.",
  descriptionEn: "10 weeks to learn to run 30 minutes without stopping. Three outings a week, where running gradually replaces walking. If a week is too hard, do it again.",
  icon: "Footprints",
  difficulty: "beginner",
  sessionsPerWeek: 3,
  totalWeeks: WEEKS.length,
  phases: [
    { phase: "base", startWeek: 1, endWeek: 7 },
    { phase: "build", startWeek: 8, endWeek: 9 },
    { phase: "peak", startWeek: 10, endWeek: 10 },
  ],
  weeks,
  tags: ["beginner", "walk-run", "progressive"],
  version: 2,
  planPurpose: "beginner_start",
  trainingGoal: "finish",
  peakWeeklyKm: peakKm,
};
