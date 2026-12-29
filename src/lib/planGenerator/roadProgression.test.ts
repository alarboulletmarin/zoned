import { expect, test } from "bun:test";
import { generatePlan } from "./index";
import { stepOf } from "./progressions";
import { applyPlanVma } from "./sessionBuilder";
import { addDaysToDate } from "../planDates";
import type { AssistedPlanConfig, PlanSession, RaceDistance } from "@/types/plan";

const start = "2027-01-04";
const config = (raceDistance: RaceDistance, weeks: number, over: Partial<AssistedPlanConfig>): AssistedPlanConfig => ({
  id: "road-progression", createdAt: start, startDate: start, raceDate: addDaysToDate(start, weeks * 7 - 1), raceDistance,
  runnerLevel: "intermediate", daysPerWeek: 4, longRunDay: 6, currentWeeklyKm: 30, vma: 14, trainingGoal: "time", raceRecovery: false, ...over,
});
const original = (s: PlanSession) => s.standsFor ?? stepOf(s);
const minutes = (s: PlanSession) => {
  const [id, reps] = original(s).split(" x");
  return ({ "RP-017": 3, "RP-031": 5, "RP-018": 5, "RP-025": 8, "THR-002": 8 }[id] ?? 0) * Number(reps);
};

test("5K alternates threshold and speed through the peak, with a growing specific session and a short taper", async () => {
  for (const runnerLevel of ["advanced", "elite"] as const) for (const daysPerWeek of [5, 6]) for (const weeks of [10, 12, 16]) for (const trainingGoal of ["time", "compete"] as const) {
    const plan = await generatePlan(config("5K", weeks, { runnerLevel, daysPerWeek, currentWeeklyKm: daysPerWeek * 12, trainingGoal }));
    const full = plan.weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper");
    const secondary = full.map((w) => w.sessions.find((s) => s.dayOfWeek === 3)!);
    const startsFast = original(secondary[0]).startsWith("VMA-");
    expect(secondary.every((s, i) => original(s).startsWith((i % 2 === 0) === startsFast ? "VMA-" : "THR-"))).toBe(true);
    expect(Math.max(...secondary.filter((s) => original(s).startsWith("THR-")).map(minutes))).toBe(32);
    const main = full.flatMap((w) => w.sessions.filter((s) => s.dayOfWeek === 1 && s.isKeySession));
    const effort = main.map(minutes);
    expect(effort.every((x, i) => x <= 20 && (!i || x >= effort[i - 1]))).toBe(true);
    expect(new Set(effort).size).toBeGreaterThanOrEqual(3);
    const taper = plan.weeks.at(-2)!.sessions.find((s) => s.isKeySession)!;
    expect(minutes(taper)).toBeLessThanOrEqual(12);
    expect(minutes(plan.weeks.at(-1)!.sessions.find((s) => s.isKeySession && !s.workoutId.startsWith("__"))!)).toBe(6);
  }
});

test("race week keeps five and six running days with short jogs and a rest day near the race at the first levels", async () => {
  for (const runnerLevel of ["beginner", "intermediate", "advanced", "elite"] as const) for (const daysPerWeek of [5, 6]) for (const raceDistance of ["5K", "10K", "semi", "marathon"] as const) for (const trainingGoal of ["finish", "time"] as const) {
    const plan = await generatePlan(config(raceDistance, 16, { runnerLevel, daysPerWeek, currentWeeklyKm: 10 * daysPerWeek, trainingGoal }));
    const race = plan.weeks.at(-1)!;
    const runs = race.sessions.filter((s) => s.sessionType !== "strength");
    expect(runs.length, JSON.stringify({runnerLevel,daysPerWeek,raceDistance,trainingGoal})).toBe(daysPerWeek);
    expect(new Set(runs.map((s) => s.dayOfWeek)).size).toBe(daysPerWeek);
    for (const s of runs.filter((s) => !s.isKeySession)) {
      expect(s.estimatedDurationMin).toBeGreaterThanOrEqual(15);
      expect(s.estimatedDurationMin).toBeLessThanOrEqual(raceDistance === "5K" && (runnerLevel === "advanced" || runnerLevel === "elite") ? 35 : 25);
      expect(s.sessionType).not.toBe("long_run");
    }
    if (runnerLevel === "beginner" || runnerLevel === "intermediate") expect([3,4,5].some((d) => !runs.some((s) => s.dayOfWeek === d))).toBe(true);
  }
});

test("timed 10K breaks specific work with speed after a light week and tapers below its peak", async () => {
  for (const runnerLevel of ["intermediate", "advanced", "elite"] as const) for (const daysPerWeek of [3,4,5,6]) for (const weeks of [10,12,16,24]) {
    const plan = await generatePlan(config("10K", weeks, { runnerLevel, daysPerWeek, currentWeeklyKm: daysPerWeek * 10 }));
    let specific = 0;
    for (const w of plan.weeks.slice(0,-1)) {
      for (const hard of w.sessions.filter((s) => s.isKeySession && s.sessionType !== "long_run").sort((a,b) => a.dayOfWeek - b.dayOfWeek)) {
        specific = original(hard).startsWith("RP-") ? specific + 1 : 0;
        expect(specific, `${runnerLevel} ${daysPerWeek} ${weeks} S${w.weekNumber}`).toBeLessThanOrEqual(3);
      }
    }
    const last = plan.weeks.at(-2)!.sessions.find((s) => s.isKeySession)!;
    expect(minutes(last)).toBeLessThanOrEqual(20);
    let peak = 0;
    for (const w of plan.weeks.slice(0,-1)) {
      const duration = w.sessions.find((s) => s.sessionType === "long_run")!.estimatedDurationMin;
      if (peak) expect(duration - peak).toBeLessThanOrEqual(10);
      peak = Math.max(peak,duration);
    }
  }
});

test("a half marathon grows a weekday jog as the long run approaches its peak", async () => {
  for (const runnerLevel of ["intermediate", "advanced", "elite"] as const) for (const daysPerWeek of [4,5,6]) for (const weeks of [12,16,20]) {
    const plan = await generatePlan(config("semi", weeks, { runnerLevel, daysPerWeek, currentWeeklyKm: daysPerWeek * 8 }));
    const full = plan.weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper");
    const first = Math.max(...full[0].sessions.filter((s) => !s.isKeySession && s.sessionType !== "long_run").map((s) => s.estimatedDurationMin));
    const last = Math.max(...full.at(-1)!.sessions.filter((s) => !s.isKeySession && s.sessionType !== "long_run").map((s) => s.estimatedDurationMin));
    const long = Math.max(...full.flatMap((w) => w.sessions.filter((s) => s.sessionType === "long_run").map((s) => s.estimatedDurationMin)));
    if (first <= 40 && long >= 85) expect(last, `${runnerLevel} ${daysPerWeek} ${weeks}`).toBeGreaterThanOrEqual(first + 5);
  }
});

test("race-week frequency respects an early race date and strength leaves a full rest day at the first levels", async () => {
  for (const runnerLevel of ["beginner", "intermediate", "advanced", "elite"] as const) for (const day of [0,2,5,6]) for (const daysPerWeek of [5,6]) {
    const plan = await generatePlan(config("10K", 12, { runnerLevel, daysPerWeek, raceDate: addDaysToDate(start, 11 * 7 + day), includeStrength: true, strengthFrequency: 2 }));
    const week = plan.weeks.find((w) => w.sessions.some((s) => s.workoutId === "__race_day__"))!;
    expect(week.sessions.every((s) => s.dayOfWeek <= day)).toBe(true);
    expect(new Set(week.sessions.filter((s) => s.sessionType !== "strength").map((s) => s.dayOfWeek)).size).toBe(week.sessions.filter((s) => s.sessionType !== "strength").length);
    if (day >= 3 && (runnerLevel === "beginner" || runnerLevel === "intermediate")) expect([day-3,day-2,day-1].some((d) => !week.sessions.some((s) => s.dayOfWeek === d))).toBe(true);
  }
});

test("a shorter taper does not delay the first maximal 10K session in a short performance plan", async () => {
  for (const runnerLevel of ["advanced", "elite"] as const) for (const daysPerWeek of [5,6]) for (const currentWeeklyKm of {advanced:[44,61],elite:[60,83]}[runnerLevel]) {
    const plan = await generatePlan(config("10K", 8, { runnerLevel, daysPerWeek, currentWeeklyKm, trainingGoal: "compete", vma: runnerLevel === "elite" ? 20 : 17 }));
    const first = plan.weeks.find((w) => w.sessions.some((s) => original(s) === "RP-025 x4"));
    expect(first?.weekNumber).toBe(5);
  }
});

test("a half marathon never saves a step of more than a quarter of an hour for its next full week", async () => {
  for (const [weeks, daysPerWeek, trainingGoal] of [[12, 5, "compete"], [18, 5, "compete"], [18, 5, "finish"], [25, 5, "finish"]] as const) {
    const plan = await generatePlan(config("semi", weeks, { daysPerWeek, trainingGoal, currentWeeklyKm: 35, vma: undefined }));
    const long = plan.weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper").map((w) => w.sessions.find((s) => s.sessionType === "long_run")!.estimatedDurationMin);
    expect(Math.max(...long.slice(1).map((min, i) => min - long[i])), `${weeks} weeks, ${daysPerWeek} days, ${trainingGoal}: ${long}`).toBeLessThanOrEqual(15);
  }
});

test("two weeks before a 10K or a half, the easy runs stop growing and the longest run is not done again", async () => {
  for (const raceDistance of ["10K", "semi"] as const) for (const runnerLevel of ["intermediate", "advanced", "elite"] as const) for (const daysPerWeek of [4, 5, 6]) for (const weeks of [12, 14, 16]) {
    const plan = await generatePlan(config(raceDistance, weeks, { runnerLevel, daysPerWeek, currentWeeklyKm: daysPerWeek * 9 }));
    const full = plan.weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper");
    const last = full.at(-1)!;
    if (last.weekNumber !== weeks - 2) continue;
    const easy = (w: typeof last) => Math.max(...w.sessions.filter((s) => !s.isKeySession && s.sessionType !== "long_run").map((s) => s.estimatedDurationMin));
    const long = (w: typeof last) => w.sessions.find((s) => s.sessionType === "long_run")!.estimatedDurationMin;
    const name = `${raceDistance} ${runnerLevel} ${daysPerWeek} ${weeks}`;
    expect(easy(last), name).toBeLessThanOrEqual(easy(full.at(-2)!));
    const longest = Math.max(...full.slice(0, -1).map(long));
    if (raceDistance === "10K" && longest >= 75) expect(long(last), name).toBeLessThanOrEqual(longest);
    expect(long(last) === longest && longest >= 100, name).toBe(false);
  }
});

test("the first jog after a race is slower than an easy run: its stretching covers no ground", async () => {
  for (const [raceDistance, runnerLevel, vma] of [["5K", "beginner", 11], ["5K", "elite", 20], ["10K", "intermediate", 14], ["marathon", "advanced", 16]] as const) {
    const plan = await generatePlan(config(raceDistance, 16, { runnerLevel, vma, raceRecovery: true }));
    const jog = plan.weeks.flatMap((w) => w.sessions).find((s) => s.workoutId === "REC-003")!;
    const easy = plan.weeks[0].sessions.find((s) => s.workoutId === "END-035")!;
    expect((jog.estimatedDurationMin - 5) / jog.targetDistanceKm!, raceDistance).toBeGreaterThanOrEqual(easy.estimatedDurationMin / easy.targetDistanceKm! * 0.95);
  }
});

test("two hard days a week leave the legs their strength, away from the long run and the race", async () => {
  const plan = await generatePlan(config("10K", 14, { runnerLevel: "advanced", daysPerWeek: 5, currentWeeklyKm: 45, vma: 17, includeStrength: true, strengthFrequency: 2 }));
  const legs = plan.weeks.filter((w) => w.sessions.some((s) => s.workoutId === "STR-006")).map((w) => w.weekNumber);
  expect(legs).toEqual([1, 2, 3, 5, 6, 7, 9, 10, 11]);
  for (const w of plan.weeks) for (const s of w.sessions.filter((x) => x.workoutId === "STR-006"))
    expect(w.sessions.some((x) => x.dayOfWeek === s.dayOfWeek + 1 && (x.isKeySession || x.sessionType === "long_run"))).toBe(false);
});

test("the minutes of a 5K plan are faster than the race, with the first VMA as with a new one", async () => {
  const plan = await generatePlan(config("5K", 12, { runnerLevel: "elite", daysPerWeek: 6, currentWeeklyKm: 70, vma: 20, trainingGoal: "compete" }));
  for (const p of [plan, applyPlanVma(plan, 21, start)]) {
    const of = (ids: string[]) => p.weeks.flatMap((w) => w.sessions).filter((s) => ids.includes(s.workoutId)).map((s) => s.paceNotes![0]);
    const race = Math.min(...of(["RP-017", "RP-031"]).map((n) => n.paceMinKm));
    const minutes = of(["VMA-006", "VMA-001"]);
    expect(minutes.length).toBeGreaterThan(0);
    for (const note of minutes) expect(note.paceMaxKm).toBeLessThanOrEqual(race);
  }
});

test("whoever aims at a time without a VMA has one test, in a light week, and a break turns it back into an easy run", async () => {
  for (const [raceDistance, weeks] of [["10K", 14], ["semi", 16], ["marathon", 25]] as const) {
    const tests = (p: Awaited<ReturnType<typeof generatePlan>>) => p.weeks.flatMap((w) => w.sessions.filter((s) => s.workoutId === "ASS-001").map((s) => ({ w, s })));
    const [found, ...others] = tests(await generatePlan(config(raceDistance, weeks, { vma: undefined })));
    expect(others).toEqual([]);
    expect(found.w.isRecoveryWeek, raceDistance).toBe(true);
    expect(found.s).toMatchObject({ standsFor: "END-035", isKeySession: false });
    expect(found.w.sessions.some((s) => s.dayOfWeek === found.s.dayOfWeek + 1 && (s.isKeySession || s.sessionType === "long_run"))).toBe(false);
    for (const over of [{ vma: 14 }, { vma: undefined, trainingGoal: "finish" }, { vma: undefined, runnerLevel: "beginner" }, { vma: undefined, targetPaceMinKm: 5 }] as const)
      expect(tests(await generatePlan(config(raceDistance, weeks, over)))).toEqual([]);
  }
});

test("strides two to four days before the race when nothing else is fast, or for a 5K, and never for whoever wants to finish", async () => {
  const last = async (distance: Parameters<typeof config>[0], weeks: number, over: Parameters<typeof config>[2]) => {
    const plan = await generatePlan(config(distance, weeks, over));
    const week = plan.weeks.find((w) => w.sessions.some((s) => s.workoutId === "__race_day__"))!;
    const race = week.sessions.find((s) => s.workoutId === "__race_day__")!.dayOfWeek;
    return week.sessions.filter((s) => s.workoutId === "END-036").map((s) => race - s.dayOfWeek);
  };
  for (const [distance, weeks] of [["5K", 12], ["trail", 16]] as const) {
    const days = await last(distance, weeks, { runnerLevel: "advanced", daysPerWeek: 5, currentWeeklyKm: 50, trainingGoal: "time" });
    expect(days.length, distance).toBe(1);
    expect(days[0]).toBeGreaterThanOrEqual(2);
    expect(days[0]).toBeLessThanOrEqual(4);
    expect(await last(distance, weeks, { runnerLevel: "beginner", daysPerWeek: 4, trainingGoal: "finish" })).toEqual([]);
  }
  expect(await last("semi", 16, { runnerLevel: "advanced", daysPerWeek: 5, trainingGoal: "time" })).toEqual([]);
});

test("a marathon for a time ends on three blocks of twenty minutes, and never holds four full weeks without an easier one", async () => {
  const plan = await generatePlan(config("marathon", 20, { runnerLevel: "intermediate", daysPerWeek: 5, currentWeeklyKm: 40, vma: 16, trainingGoal: "time" }));
  const long = plan.weeks.flatMap((w) => w.sessions).filter((s) => s.workoutId === "LR-025");
  expect(long.map((s) => s.scaledRepetitions)).toEqual([3]);
  const km = plan.weeks.map((w) => w.sessions.reduce((sum, s) => sum + (s.targetDistanceKm ?? 0), 0));
  const full = plan.weeks.map((w) => !w.isRecoveryWeek && w.phase !== "taper");
  for (let i = 3; i < km.length; i++) if (full[i] && full[i - 1] && full[i - 2] && full[i - 3]) {
    expect([1, 2, 3].some((d) => km[i - d + 1] < km[i - d] * 0.95), `S${i + 1}`).toBe(true);
  }
});

test("an advanced 5K keeps six fast minutes in its taper, away from the other hard session", async () => {
  const plan = await generatePlan(config("5K", 12, { runnerLevel: "elite", daysPerWeek: 6, currentWeeklyKm: 70, vma: 20, trainingGoal: "compete" }));
  const taper = plan.weeks.find((w) => w.sessions.some((s) => s.workoutId === "VMA-006" && s.scaledRepetitions === 6))!;
  expect(taper.phase).toBe("taper");
  const [a, b] = taper.sessions.filter((s) => s.isKeySession).map((s) => s.dayOfWeek);
  expect(b - a).toBeGreaterThanOrEqual(2);
});

test("a form at race pace keeps ten minutes easy and its drills before it", async () => {
  for (const [distance, weeks, over] of [["5K", 12, { runnerLevel: "elite", daysPerWeek: 6, currentWeeklyKm: 70, vma: 20, trainingGoal: "compete" }], ["10K", 14, { runnerLevel: "advanced", daysPerWeek: 5, currentWeeklyKm: 45, vma: 17, trainingGoal: "time" }]] as const) {
    const plan = await generatePlan(config(distance, weeks, over));
    const { loadAllWorkouts } = await import("@/data/workouts");
    const byId = new Map((await loadAllWorkouts()).map((w) => [w.id, w]));
    const { planSessionWorkout } = await import("../planSessionWorkout");
    for (const s of plan.weeks.flatMap((w) => w.sessions).filter((x) => x.workoutId.startsWith("RP-"))) {
      const warm = planSessionWorkout(byId.get(s.workoutId)!, s).warmupStructure!.reduce((sum, x) => sum + ("durationSec" in x ? x.durationSec! : 0), 0) / 60;
      expect([distance, s.workoutId, s.scaledRepetitions, warm >= 14.5]).toEqual([distance, s.workoutId, s.scaledRepetitions, true]);
    }
  }
});

test("a marathon for a time gives one dose to eat, and a beginner who wants to finish a half is told to start at the pace of the long runs", async () => {
  const marathon = await generatePlan(config("marathon", 20, { runnerLevel: "intermediate", daysPerWeek: 5, currentWeeklyKm: 40, trainingGoal: "time" }));
  expect(new Set(marathon.weeks.flatMap((w) => w.sessions).flatMap((s) => s.notesEn?.match(/\d+ to \d+ g/g) ?? [])).size).toBe(1);
  const said = async (over: Parameters<typeof config>[2]) => (await generatePlan(config("semi", 14, { daysPerWeek: 4, ...over }))).weeks.flatMap((w) => w.sessions)
    .filter((s) => s.workoutId.startsWith("RP-")).map((s) => !!s.notesEn?.includes("start at the pace of your long runs"));
  const finishing = await said({ runnerLevel: "beginner", trainingGoal: "finish", vma: undefined });
  expect(finishing.length).toBeGreaterThan(0);
  expect(finishing).not.toContain(false);
  expect(await said({ runnerLevel: "intermediate", trainingGoal: "time" })).not.toContain(true);
});

test("the third time an elite 5K meets six times three minutes, the recovery is shorter", async () => {
  const plan = await generatePlan(config("5K", 12, { runnerLevel: "elite", daysPerWeek: 6, currentWeeklyKm: 70, vma: 20, trainingGoal: "compete" }));
  const steps = plan.weeks.flatMap((w) => w.sessions).filter((s) => s.scaledRepetitions === 6 && /^RP-0(17|32)$/.test(s.workoutId)).map((s) => s.workoutId);
  expect(steps.filter((id) => id === "RP-017").length).toBeLessThanOrEqual(2);
  expect(steps.at(-1)).toBe("RP-032");
});

test("race week of an elite 5K keeps real easy runs, and a marathon block breathes even with threshold beside its marathon pace", async () => {
  const five = await generatePlan(config("5K", 12, { runnerLevel: "elite", daysPerWeek: 6, currentWeeklyKm: 70, vma: 20, trainingGoal: "compete" }));
  const last = five.weeks.findLast((w) => w.sessions.some((s) => s.workoutId === "__race_day__"))!;
  const race = last.sessions.find((s) => s.workoutId === "__race_day__")!.dayOfWeek;
  const jogs = last.sessions.filter((s) => /^END-03[56]$/.test(s.workoutId) && race - s.dayOfWeek > 1);
  expect(jogs.length).toBeGreaterThan(0);
  for (const s of jogs) expect(s.estimatedDurationMin).toBeGreaterThanOrEqual(30);
  const marathon = await generatePlan(config("marathon", 18, { runnerLevel: "advanced", daysPerWeek: 5, currentWeeklyKm: 50, vma: 16, trainingGoal: "compete" }));
  const [before, , after] = marathon.weeks.slice(12, 15);
  expect(marathon.weeks[13].targetKm! / Math.min(before.targetKm!, after.targetKm!)).toBeLessThan(0.93);
});

test("a first marathon tapers by steps, the longest runs shorten the threshold beside them, and a 10K does not grow every run in the same week", async () => {
  const first = await generatePlan(config("marathon", 20, { runnerLevel: "beginner", daysPerWeek: 3, currentWeeklyKm: 20, trainingGoal: "finish", vma: undefined }));
  const at = first.weeks.findIndex((w) => w.phase === "taper");
  const km = (i: number) => first.weeks[at + i].targetKm!;
  expect(km(0) / km(-1)).toBeGreaterThanOrEqual(0.62);
  expect(km(0) / km(-1)).toBeLessThanOrEqual(0.75);
  expect(km(1)).toBeLessThan(km(0));

  const timed = await generatePlan(config("marathon", 25, { runnerLevel: "intermediate", daysPerWeek: 4, currentWeeklyKm: undefined, vma: undefined }));
  let longest = 0;
  for (const week of timed.weeks.filter((w) => !w.isRecoveryWeek && w.phase !== "taper")) {
    const long = week.sessions.find((s) => s.sessionType === "long_run")!.estimatedDurationMin;
    if (long > longest && long >= 150) expect(week.sessions.filter((s) => s.workoutId === "THR-002" && s.scaledRepetitions! > 3 || s.workoutId === "THR-022" && s.scaledRepetitions! > 7)).toEqual([]);
    longest = Math.max(longest, long);
  }

  const ten = await generatePlan(config("10K", 12, { runnerLevel: "intermediate", daysPerWeek: 4, currentWeeklyKm: 30, vma: 14 }));
  const [eight, nine] = ten.weeks.slice(7, 9);
  expect(nine.targetKm! / eight.targetKm!).toBeLessThanOrEqual(1.11);
});
