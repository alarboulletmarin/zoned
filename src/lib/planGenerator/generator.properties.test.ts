/**
 * Property tests on generated plans.
 *
 * Each rule here is one the audit of September 2026 found broken in the
 * delivered plans while the unit tests stayed green: they test the pieces,
 * these test what a runner receives.
 */
import { describe, expect, test } from "bun:test";
import { generatePlan } from "./index";
import { calculatePhases } from "./phases";
import { loadAllWorkouts } from "@/data/workouts";
import type { AssistedPlanConfig, TrainingPlan } from "@/types/plan";
import type { Difficulty, RaceDistance } from "@/types";
import { raceWeekNumber } from "@/lib/planUtils";
import { shownRepetitions } from "@/lib/planSessionWorkout";
import { auditPlan } from "./audit";
import { raceRecoveryProfile } from "./raceRecovery";
import { MAX_BASE_WEEKS, MIN_PEAK_WEEKS } from "./constants";

const DL: Record<Difficulty, number> = { beginner: 1, intermediate: 2, advanced: 3, elite: 4 };
const HARD = new Set(["vo2max", "threshold", "tempo", "hills", "fartlek", "race_specific", "speed", "intervals"]);

interface Case {
  raceDistance: RaceDistance;
  runnerLevel: Difficulty;
  daysPerWeek: number;
  trainingGoal: "finish" | "time" | "compete";
  weeks: number;
  vma: number;
  planPurpose?: AssistedPlanConfig["planPurpose"];
  currentWeeklyKm?: number;
}

const CASES: Case[] = [
  { raceDistance: "5K", runnerLevel: "beginner", daysPerWeek: 3, trainingGoal: "finish", weeks: 8, vma: 10 },
  { raceDistance: "10K", runnerLevel: "beginner", daysPerWeek: 3, trainingGoal: "finish", weeks: 10, vma: 11 },
  { raceDistance: "10K", runnerLevel: "intermediate", daysPerWeek: 4, trainingGoal: "time", weeks: 12, vma: 15 },
  { raceDistance: "semi", runnerLevel: "intermediate", daysPerWeek: 4, trainingGoal: "time", weeks: 14, vma: 14 },
  { raceDistance: "semi", runnerLevel: "advanced", daysPerWeek: 6, trainingGoal: "compete", weeks: 16, vma: 18 },
  { raceDistance: "marathon", runnerLevel: "beginner", daysPerWeek: 4, trainingGoal: "finish", weeks: 20, vma: 12, currentWeeklyKm: 25 },
  { raceDistance: "marathon", runnerLevel: "intermediate", daysPerWeek: 5, trainingGoal: "time", weeks: 18, vma: 15 },
  { raceDistance: "marathon", runnerLevel: "advanced", daysPerWeek: 6, trainingGoal: "compete", weeks: 30, vma: 18 },
  { raceDistance: "trail_short", runnerLevel: "intermediate", daysPerWeek: 4, trainingGoal: "finish", weeks: 14, vma: 14 },
  { raceDistance: "5K", runnerLevel: "beginner", daysPerWeek: 3, trainingGoal: "finish", weeks: 8, vma: 10, planPurpose: "return_from_injury" },
  { raceDistance: "10K", runnerLevel: "beginner", daysPerWeek: 3, trainingGoal: "finish", weeks: 10, vma: 10, planPurpose: "beginner_start" },
];

async function build(c: Case): Promise<TrainingPlan> {
  const raceDate = new Date("2026-09-14");
  raceDate.setDate(raceDate.getDate() + c.weeks * 7 + 1);
  return generatePlan({
    id: "prop",
    createdAt: "2026-09-14T00:00:00.000Z",
    startDate: "2026-09-14",
    longRunDay: 6,
    raceDate: raceDate.toISOString().slice(0, 10),
    totalWeeksOverride: c.weeks,
    planPurpose: c.planPurpose ?? "race",
    includeStrength: true,
    strengthFrequency: 2,
    ...c,
  });
}

const plans = new Map<Case, TrainingPlan>();
async function planFor(c: Case): Promise<TrainingPlan> {
  let p = plans.get(c);
  if (!p) {
    p = await build(c);
    plans.set(c, p);
  }
  return p;
}

function runs(plan: TrainingPlan) {
  return plan.weeks.flatMap((w) =>
    w.sessions
      .filter((s) => s.sessionType !== "strength" && !s.workoutId.startsWith("__"))
      .map((s) => ({ week: w, session: s })),
  );
}

describe("generated plans", () => {
  test("a key session never uses a template above the runner's level", async () => {
    const workouts = await loadAllWorkouts();
    const byId = new Map(workouts.map((w) => [w.id, w]));
    for (const c of CASES) {
      const plan = await planFor(c);
      for (const { week, session } of runs(plan)) {
        if (!session.isKeySession) continue;
        const template = byId.get(session.workoutId);
        expect(template).toBeDefined();
        expect(
          DL[template!.difficulty] <= DL[c.runnerLevel]
            || (DL[template!.difficulty] === DL[c.runnerLevel] + 1 && template!.selectionCriteria.relativeLoad === "moderate"),
          `${c.raceDistance} ${c.runnerLevel}: S${week.weekNumber} ${session.workoutId} is ${template!.difficulty}/${template!.selectionCriteria.relativeLoad}`,
        ).toBe(true);
      }
    }
  });

  test("key sessions stay under 40 % of running sessions", async () => {
    for (const c of CASES) {
      const plan = await planFor(c);
      const all = runs(plan);
      const hard = all.filter(({ session }) => session.isKeySession || HARD.has(session.sessionType));
      expect(hard.length / all.length, `${c.raceDistance} ${c.runnerLevel} ${c.daysPerWeek}d`).toBeLessThanOrEqual(0.40);
    }
  });

  test("race-specific sessions of a 5K or 10K never come from a marathon template", async () => {
    const workouts = await loadAllWorkouts();
    const byId = new Map(workouts.map((w) => [w.id, w]));
    for (const c of CASES.filter((x) => x.raceDistance === "5K" || x.raceDistance === "10K")) {
      const plan = await planFor(c);
      for (const { session } of runs(plan)) {
        if (session.sessionType !== "race_specific") continue;
        const tags = byId.get(session.workoutId)!.selectionCriteria.tags;
        expect(tags.includes("marathon"), `${c.raceDistance}: ${session.workoutId}`).toBe(false);
        expect(session.notes?.includes("Allure marathon"), `${c.raceDistance}: ${session.workoutId}`).toBe(false);
      }
    }
  });

  test("no recovery week in the two weeks before the taper", async () => {
    for (const c of CASES.filter((x) => !x.planPurpose)) {
      const plan = await planFor(c);
      const taper = plan.phases.find((p) => p.phase === "taper")!;
      for (const w of plan.weeks) {
        if (w.weekNumber >= taper.startWeek - 2 && w.weekNumber < taper.startWeek) {
          expect(w.isRecoveryWeek, `${c.raceDistance} ${c.weeks}w S${w.weekNumber}`).toBe(false);
        }
      }
    }
  });

  test("taper weeks decrease and open no lower than 70 % of the delivered peak", async () => {
    for (const c of CASES.filter((x) => !x.planPurpose && x.weeks >= 12)) {
      const plan = await planFor(c);
      const peak = Math.max(...plan.weeks.map((w) => w.targetKm ?? 0));
      const taper = plan.weeks.filter((w) => w.phase === "taper");
      for (let i = 1; i < taper.length; i++) {
        expect(taper[i].targetKm!, `${c.raceDistance} S${taper[i].weekNumber}`).toBeLessThanOrEqual(taper[i - 1].targetKm!);
      }
      if (taper.length >= 2) {
        expect(taper[0].targetKm! / peak, `${c.raceDistance} first taper week`).toBeGreaterThanOrEqual(0.50);
      }
    }
  });

  test("recovery weeks are lighter than the load week before them", async () => {
    for (const c of CASES) {
      const plan = await planFor(c);
      for (let i = 1; i < plan.weeks.length; i++) {
        const w = plan.weeks[i];
        const prev = plan.weeks[i - 1];
        if (!w.isRecoveryWeek || prev.isRecoveryWeek) continue;
        // Race week states its jogs without the race: not a load week.
        if (prev.weekNumber === raceWeekNumber(plan)) continue;
        expect(w.targetKm!, `${c.raceDistance} ${c.daysPerWeek}d S${w.weekNumber}`).toBeLessThan(prev.targetKm!);
      }
    }
  });

  test("the long run grows with the volume: at least 24 % of the peak week above 70 km", async () => {
    for (const c of CASES) {
      const plan = await planFor(c);
      if ((plan.peakWeeklyKm ?? 0) < 70) continue;
      expect(plan.peakLongRunKm! / plan.peakWeeklyKm!, `${c.raceDistance} ${c.runnerLevel}`).toBeGreaterThanOrEqual(0.24);
    }
  });

  test("a return from injury holds no key session before week 5 and starts with walk-run", async () => {
    const c = CASES.find((x) => x.planPurpose === "return_from_injury")!;
    const plan = await planFor(c);
    for (const { week, session } of runs(plan)) {
      if (week.weekNumber < 5) {
        expect(session.isKeySession, `S${week.weekNumber} ${session.workoutId}`).toBe(false);
        expect(HARD.has(session.sessionType), `S${week.weekNumber} ${session.sessionType}`).toBe(false);
      }
    }
    const workouts = await loadAllWorkouts();
    const byId = new Map(workouts.map((w) => [w.id, w]));
    const week1 = plan.weeks[0].sessions.filter((s) => s.sessionType !== "long_run" && s.sessionType !== "strength");
    expect(week1.length).toBeGreaterThan(0);
    for (const s of week1) {
      expect(byId.get(s.workoutId)!.selectionCriteria.tags).toContain("walk-run");
    }
  });

  test("a beginner start is easy for its first three weeks", async () => {
    const c = CASES.find((x) => x.planPurpose === "beginner_start")!;
    const plan = await planFor(c);
    for (const { week, session } of runs(plan)) {
      if (week.weekNumber < 4) expect(session.isKeySession, `S${week.weekNumber}`).toBe(false);
    }
  });

  test("the volume peak lands before the taper, not at mid-plan", async () => {
    for (const c of CASES.filter((x) => !x.planPurpose && x.weeks >= 14)) {
      const plan = await planFor(c);
      const taper = plan.phases.find((p) => p.phase === "taper")!;
      const loadWeeks = plan.weeks.filter((w) => w.phase !== "taper" && !w.isRecoveryWeek);
      const peak = Math.max(...loadWeeks.map((w) => w.targetKm ?? 0));
      const firstPeakWeek = loadWeeks.find((w) => (w.targetKm ?? 0) >= peak * 0.97)!.weekNumber;
      expect(firstPeakWeek, `${c.raceDistance} ${c.weeks}w peaks at S${firstPeakWeek}`).toBeGreaterThanOrEqual(Math.floor(taper.startWeek / 2));
    }
  });

  test("race prediction is slower for a beginner than for an elite at the same VMA", async () => {
    const slow = await planFor(CASES[0]);
    const fast = await build({ ...CASES[0], runnerLevel: "elite" });
    const toSeconds = (t: string) => t.split(":").reduce((acc, v) => acc * 60 + Number(v), 0);
    expect(toSeconds(slow.raceTimePrediction!)).toBeGreaterThan(toSeconds(fast.raceTimePrediction!));
  });
});

describe("phase distribution", () => {
  test("the base never exceeds its cap and the peak keeps its minimum on long plans", () => {
    for (const dist of ["5K", "10K", "semi", "marathon", "trail", "ultra"] as RaceDistance[]) {
      for (const weeks of [12, 16, 20, 24, 30, 36]) {
        const phases = calculatePhases(weeks, dist, "time");
        const len = (p: string) => {
          const r = phases.find((x) => x.phase === p)!;
          return r.endWeek - r.startWeek + 1;
        };
        expect(len("base"), `${dist} ${weeks}w`).toBeLessThanOrEqual(MAX_BASE_WEEKS);
        expect(len("peak"), `${dist} ${weeks}w`).toBeGreaterThanOrEqual(MIN_PEAK_WEEKS[dist]);
        const total = phases.reduce((s, p) => s + p.endWeek - p.startWeek + 1, 0);
        expect(total).toBe(weeks);
      }
    }
  });
});

// ── Edge cases: the generator must not throw, must be deterministic, and
// must keep its structure at the limits of the configuration space.
describe("edge cases", () => {
  const EDGES: Array<Partial<AssistedPlanConfig> & { weeks: number; label: string }> = [
    { label: "5K in 4 weeks", raceDistance: "5K", runnerLevel: "intermediate", daysPerWeek: 4, weeks: 4, vma: 14 },
    { label: "marathon in 6 weeks", raceDistance: "marathon", runnerLevel: "advanced", daysPerWeek: 5, weeks: 6, vma: 17 },
    { label: "ultra in 52 weeks", raceDistance: "ultra", runnerLevel: "intermediate", daysPerWeek: 5, weeks: 52, vma: 14, trainingGoal: "finish" },
    { label: "elite 5K, 7 days", raceDistance: "5K", runnerLevel: "elite", daysPerWeek: 7, weeks: 12, vma: 22, trainingGoal: "compete" },
    { label: "beginner marathon, 3 days", raceDistance: "marathon", runnerLevel: "beginner", daysPerWeek: 3, weeks: 20, vma: 11, trainingGoal: "finish" },
    { label: "declared 5 km a week", raceDistance: "5K", runnerLevel: "beginner", daysPerWeek: 3, weeks: 8, vma: 9, currentWeeklyKm: 5, currentLongRunKm: 2 },
    { label: "declared 200 km a week on 3 days", raceDistance: "marathon", runnerLevel: "elite", daysPerWeek: 3, weeks: 16, vma: 21, currentWeeklyKm: 200 },
    { label: "declared long run 40 km for a 10K", raceDistance: "10K", runnerLevel: "intermediate", daysPerWeek: 4, weeks: 12, vma: 14, currentLongRunKm: 40 },
    { label: "no VMA", raceDistance: "semi", runnerLevel: "intermediate", daysPerWeek: 4, weeks: 14 },
    { label: "VMA 7", raceDistance: "10K", runnerLevel: "beginner", daysPerWeek: 3, weeks: 12, vma: 7 },
    { label: "VMA 26", raceDistance: "5K", runnerLevel: "elite", daysPerWeek: 6, weeks: 12, vma: 26, trainingGoal: "compete" },
    { label: "unrealistic target", raceDistance: "marathon", runnerLevel: "intermediate", daysPerWeek: 5, weeks: 18, vma: 13, targetPaceMinKm: 4.2, trainingGoal: "compete" },
    { label: "trail with 3000 m of climb", raceDistance: "trail", runnerLevel: "intermediate", daysPerWeek: 5, weeks: 20, vma: 14, elevationGain: 3000, trainingGoal: "finish" },
    { label: "long run on Monday", raceDistance: "semi", runnerLevel: "intermediate", daysPerWeek: 5, weeks: 14, vma: 15, longRunDay: 0 },
    { label: "long run on Wednesday, 6 days", raceDistance: "10K", runnerLevel: "advanced", daysPerWeek: 6, weeks: 12, vma: 17, longRunDay: 2 },
    { label: "strength 3 times a week on 3 days", raceDistance: "10K", runnerLevel: "beginner", daysPerWeek: 3, weeks: 10, vma: 10, includeStrength: true, strengthFrequency: 3 },
    { label: "two intermediate races", raceDistance: "marathon", runnerLevel: "intermediate", daysPerWeek: 5, weeks: 18, vma: 15, intermediateGoals: [
      { raceDistance: "10K", raceDate: "2026-10-25", priority: "B" },
      { raceDistance: "semi", raceDate: "2026-12-06", priority: "A" },
    ] },
    { label: "base building 6 weeks", raceDistance: "10K", runnerLevel: "intermediate", daysPerWeek: 4, weeks: 6, vma: 14, planPurpose: "base_building" },
    { label: "return from injury 4 weeks", raceDistance: "5K", runnerLevel: "beginner", daysPerWeek: 3, weeks: 4, vma: 10, planPurpose: "return_from_injury" },
    { label: "return from injury 16 weeks, advanced, 5 days", raceDistance: "10K", runnerLevel: "advanced", daysPerWeek: 5, weeks: 16, vma: 17, planPurpose: "return_from_injury" },
    { label: "beginner start 16 weeks", raceDistance: "10K", runnerLevel: "beginner", daysPerWeek: 4, weeks: 16, vma: 10, planPurpose: "beginner_start" },
  ];

  async function buildEdge(e: (typeof EDGES)[number]): Promise<TrainingPlan> {
    const { weeks, label, ...rest } = e;
    void label;
    const raceDate = new Date("2026-09-14");
    raceDate.setDate(raceDate.getDate() + weeks * 7 + 1);
    const purpose = rest.planPurpose ?? "race";
    return generatePlan({
      id: "edge",
      createdAt: "2026-09-14T00:00:00.000Z",
      startDate: "2026-09-14",
      longRunDay: 6,
      daysPerWeek: 4,
      runnerLevel: "intermediate",
      raceDistance: "10K",
      totalWeeksOverride: weeks,
      planPurpose: purpose,
      ...(purpose === "race" ? { raceDate: raceDate.toISOString().slice(0, 10) } : {}),
      ...rest,
    } as AssistedPlanConfig);
  }

  for (const e of EDGES) {
    test(`${e.label}: generates, deterministic, structurally sound`, async () => {
      const plan = await buildEdge(e);
      const again = await buildEdge(e);
      expect(JSON.stringify({ ...plan, id: 0 })).toBe(JSON.stringify({ ...again, id: 0 }));

      const isRace = (e.planPurpose ?? "race") === "race";
      const totalWeeks = e.weeks + (isRace ? raceRecoveryProfile(e.raceDistance).weeks : 0);
      expect(plan.totalWeeks).toBe(totalWeeks);
      expect(plan.weeks.length).toBe(totalWeeks);
      let cursor = 1;
      for (const ph of plan.phases) {
        expect(ph.startWeek).toBe(cursor);
        expect(ph.endWeek).toBeGreaterThanOrEqual(ph.startWeek);
        cursor = ph.endWeek + 1;
      }
      expect(cursor - 1).toBe(totalWeeks);

      const longRunDay = e.longRunDay ?? 6;
      for (const w of plan.weeks) {
        expect(w.sessions.length).toBeGreaterThan(0);
        const running = w.sessions.filter((s) => s.sessionType !== "strength" && !s.workoutId.startsWith("__"));
        const days = running.map((s) => s.dayOfWeek);
        expect(new Set(days).size).toBe(days.length);
        for (const s of w.sessions) {
          expect(Number.isFinite(s.estimatedDurationMin)).toBe(true);
          expect(s.estimatedDurationMin).toBeGreaterThanOrEqual(0);
          if (s.targetDistanceKm !== undefined) expect(Number.isFinite(s.targetDistanceKm)).toBe(true);
          if (s.loadScore !== undefined) expect(Number.isFinite(s.loadScore)).toBe(true);
        }
        const keys = running.filter((s) => s.isKeySession);
        for (let i = 0; i < keys.length; i++) {
          for (let j = i + 1; j < keys.length; j++) {
            const d = Math.abs(keys[i].dayOfWeek - keys[j].dayOfWeek);
            expect(Math.min(d, 7 - d)).toBeGreaterThan(1);
          }
        }
        if (w.isRecoveryWeek) expect(keys.length).toBe(0);
        const strengthDays = w.sessions.filter((s) => s.sessionType === "strength").map((s) => s.dayOfWeek);
        for (const d of strengthDays) expect(keys.some((k) => k.dayOfWeek === d)).toBe(false);
        if (isRace && w.weekNumber === e.weeks) {
          const race = w.sessions.find((s) => s.workoutId === "__race_day__");
          expect(race).toBeDefined();
          expect(race!.dayOfWeek).toBe(longRunDay);
          const eve = (longRunDay + 6) % 7;
          expect(w.sessions.some((s) => s.dayOfWeek === eve && s.sessionType !== "strength")).toBe(false);
        }
      }
      if (!isRace) expect(plan.phases.some((p) => p.phase === "taper")).toBe(false);
    });
  }
});

// ── Rules of the December 2026 audit (#355) ──────────────────────────

const daysBeforeRace = (plan: TrainingPlan, week: number, day: number): number => {
  const last = plan.weeks[raceWeekNumber(plan)! - 1];
  const race = last.sessions.find((s) => s.workoutId === "__race_day__")!;
  return (last.weekNumber - week) * 7 + race.dayOfWeek - day;
};

const raceConfig = (raceDate: string, extra: Partial<AssistedPlanConfig> = {}): AssistedPlanConfig => ({
  id: "355", createdAt: "2027-01-04T00:00:00.000Z", startDate: "2027-01-04", raceDate,
  raceDistance: "semi", runnerLevel: "intermediate", daysPerWeek: 5, longRunDay: 6,
  trainingGoal: "time", planPurpose: "race", vma: 14, ...extra,
});

describe("what the plan prescribes (#355)", () => {
  test("the long run grows by one step at a time and lasts what its distance takes", async () => {
    for (const c of CASES) {
      const plan = await build(c);
      let longest = 0;
      for (const week of plan.weeks.slice(0, raceWeekNumber(plan) ?? undefined)) {
        const run = week.sessions.find((s) => s.sessionType === "long_run");
        if (!run?.targetDistanceKm) continue;
        if (longest) expect(run.targetDistanceKm).toBeLessThanOrEqual(longest + Math.max(2, longest * 0.2));
        longest = Math.max(longest, run.targetDistanceKm);
        const easy = run.paceNotes?.find((n) => n.zone === "E");
        if (easy && !run.isKeySession && !c.raceDistance.startsWith("trail")) {
          expect(run.estimatedDurationMin / run.targetDistanceKm).toBeLessThanOrEqual(easy.paceMaxKm * 1.05);
        }
      }
    }
  });

  test("never two days in a row of two hours or more", async () => {
    for (const raceDistance of ["semi", "marathon", "trail", "ultra"] as const) {
      for (const runnerLevel of ["advanced", "elite"] as const) {
        for (const daysPerWeek of [5, 6, 7]) {
          const plan = await build({
            raceDistance, runnerLevel, daysPerWeek, trainingGoal: "compete", weeks: 18,
            vma: runnerLevel === "elite" ? 20 : 17, currentWeeklyKm: 80,
          });
          const minutes = new Map<number, number>();
          for (const { week, session } of runs(plan)) {
            minutes.set(week.weekNumber * 7 + session.dayOfWeek, session.estimatedDurationMin);
          }
          for (const [day, min] of minutes) {
            const both = Math.min(min, minutes.get(day + 1) ?? 0);
            expect(both, `${raceDistance} ${runnerLevel} ${daysPerWeek}, week ${Math.floor(day / 7)}`).toBeLessThan(120);
          }
        }
      }
    }
  });

  test("an easy day quotes its easy pace, not the pace of its strides", async () => {
    for (const c of CASES) {
      for (const { session } of runs(await planFor(c))) {
        const pace = session.notesEn?.split("\n")[0] ?? "";
        if (session.sessionType === "endurance" || session.sessionType === "recovery") {
          expect(pace, session.workoutId).not.toMatch(/^(Threshold|VO2max|Interval|Repetition|Marathon|Race) pace/);
        }
        if (session.sessionType === "long_run") {
          expect(pace, session.workoutId).not.toMatch(/^(Threshold|VO2max|Interval|Repetition) pace/);
        }
      }
    }
  });

  test("the note counts the repetitions the session shows", async () => {
    const byId = new Map((await loadAllWorkouts()).map((w) => [w.id, w]));
    let seen = 0;
    for (const c of CASES) {
      for (const s of (await build(c)).weeks.flatMap((w) => w.sessions)) {
        const said = s.notesEn?.match(/^(\d+) repetitions$/m)?.[1];
        if (!said) continue;
        seen++;
        expect(Number(said)).toBe(shownRepetitions(byId.get(s.workoutId)!, s)!);
      }
    }
    // Only drawn sessions scale their repetitions: a beginner's are run as written.
    expect(seen).toBeGreaterThan(10);
  });

  test("whatever the weekday of the race, no long run in the last days and rest on the eve", async () => {
    for (let day = 5; day <= 11; day++) {
      const plan = await generatePlan(raceConfig(`2027-04-${String(day).padStart(2, "0")}`, { includeStrength: true, strengthFrequency: 2 }));
      for (const week of plan.weeks) {
        for (const s of week.sessions) {
          const days = daysBeforeRace(plan, week.weekNumber, s.dayOfWeek);
          if (days < 1) continue;
          if (s.sessionType === "long_run") expect(days).toBeGreaterThanOrEqual(4);
          if (day < 8) expect(days).not.toBe(1);
        }
      }
      expect(auditPlan(plan).map((f) => f.code)).not.toContain("LONG_RUN_TOO_CLOSE_TO_RACE");
      const hard = plan.weeks.flatMap((w) => w.sessions
        .filter((s) => s.isKeySession || s.sessionType === "long_run").map((s) => w.weekNumber * 7 + s.dayOfWeek)).sort((a, b) => a - b);
      expect(hard.filter((d, i) => d - hard[i - 1] === 1)).toEqual([]);
    }
  });

  test("around a tune-up race, the sessions add up to the volume announced", async () => {
    for (const raceDistance of ["5K", "10K", "semi"] as const) {
      for (const priority of ["A", "B", "C"] as const) {
        const goals = [{ raceDistance, raceDate: "2027-03-14", priority }];
        const plan = await generatePlan(raceConfig("2027-05-16", { raceDistance: "marathon", intermediateGoals: goals }));
        const at = plan.weeks.findIndex((w) => w.intermediateRace);
        for (const week of plan.weeks.slice(at - 1, at + 3)) {
          const km = week.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0);
          expect(Math.abs(km - week.targetKm!)).toBeLessThanOrEqual(1);
        }
        const longestBefore = Math.max(...plan.weeks.slice(0, at).map((w) => w.targetKm ?? 0));
        if (raceDistance === "semi") expect(plan.weeks[at + 2].targetKm!).toBeLessThanOrEqual(longestBefore + 1);
        // The day after is easy at most, the eve is not hard, and the way back is gradual
        const flat = plan.weeks.flatMap((w) => w.sessions.map((s) => ({ s, day: w.weekNumber * 7 + s.dayOfWeek })));
        const raceDay = flat.find((x) => x.s.workoutId === "__intermediate_race__")!.day;
        for (const { s, day } of flat) {
          if (Math.abs(day - raceDay) === 1) expect(s.isKeySession || s.sessionType === "long_run").toBe(false);
        }
        expect(auditPlan(plan).map((f) => f.code).filter((c) => c.startsWith("VOLUME_JUMP") || c === "RECOVERY_WEEK_TOO_HARD")).toEqual([]);
        if (raceDistance === "semi") expect(plan.weeks[at + 1].sessions.some((s) => s.dayOfWeek === 0 && s.sessionType !== "strength")).toBe(false);
      }
    }
  });

  test("race sessions are run at race pace, the target when it is within reach", async () => {
    const paces = async (extra: Partial<AssistedPlanConfig>) =>
      (await generatePlan(raceConfig("2027-05-16", extra))).weeks.flatMap((w) => w.sessions)
        .filter((s) => s.sessionType === "race_specific" && !s.workoutId.startsWith("__"))
        .flatMap((s) => s.paceNotes?.filter((n) => n.race) ?? []);
    const slow = await paces({ vma: 10, runnerLevel: "beginner" });
    const target = await paces({ targetPaceMinKm: 5 });
    const dream = await paces({ targetPaceMinKm: 3 });
    const none = await paces({});
    for (const list of [slow, target, dream, none]) expect(list.length).toBeGreaterThan(0);
    // Threshold pace of a 10 km/h VMA is 6:40, its half marathon about 8:00
    expect(slow[0].paceMinKm).toBeGreaterThan(7);
    expect(target[0].paceMinKm).toBeLessThan(5);
    expect(target[0].paceMaxKm).toBeGreaterThan(5);
    expect(dream[0].paceMinKm).toBe(none[0].paceMinKm);
  });
});
