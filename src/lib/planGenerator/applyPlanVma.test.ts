import { getAllPrebuiltPlans } from "@/data/prebuilt-plans";
import { describe, expect, test } from "bun:test";
import { createFreePlan } from "@/lib/createFreePlan";
import type { PlanSession } from "@/types/plan";
import { planPaces, racePaceFor } from "./goalCalibration";
import { calculateTrainingPaces, formatPaceRange } from "./paceEngine";
import { applyPlanVma } from "./sessionBuilder";

describe("applyPlanVma", () => {
  test("updates upcoming running prescriptions and preserves completed, past and cycling sessions", () => {
    const plan = createFreePlan("Test", 2, "2026-11-16");
    plan.config.planMode = "assisted";
    const running: PlanSession = {
      dayOfWeek: 0,
      workoutId: "END-001",
      sessionType: "endurance",
      isKeySession: false,
      estimatedDurationMin: 40,
      notes: "Allure seuil : 4:30 - 5:00/km\n2 répétitions",
      notesEn: "Threshold pace: 4:30 - 5:00/km\n2 repetitions",
      paceNotes: [{ zone: "Z4", paceMinKm: 4.5, paceMaxKm: 5, description: "Allure seuil", descriptionEn: "Threshold pace" }],
    };
    const past = { ...running, dayOfWeek: 1 };
    const planned = { ...running, dayOfWeek: 3, locked: true };
    const completed = { ...running, dayOfWeek: 4, status: "completed" as const, actualDurationMin: 32, userNote: "Done" };
    const cycling = { ...running, dayOfWeek: 5, workoutId: "CYC-001" };
    plan.weeks[0].sessions = [past, planned, completed, cycling];

    const updated = applyPlanVma(plan, 17.5, "2026-11-19");
    const sessions = updated.weeks[0].sessions;
    const threshold = calculateTrainingPaces(17.5, plan.config.runnerLevel).T;
    expect(updated.config.vma).toBe(17.5);
    expect(plan.config.vma).toBeUndefined();
    expect(sessions[0]).toEqual(past);
    expect(sessions[1]).toMatchObject({
      workoutId: planned.workoutId,
      dayOfWeek: planned.dayOfWeek,
      locked: true,
      estimatedDurationMin: 40,
      notes: `Allure seuil : ${formatPaceRange(threshold)}/km\n2 répétitions`,
      notesEn: `Threshold pace: ${formatPaceRange(threshold)}/km\n2 repetitions`,
      paceNotes: [{ zone: "Z4", paceMinKm: threshold.min, paceMaxKm: threshold.max }],
    });
    expect(sessions[2]).toEqual(completed);
    expect(sessions[3]).toEqual(cycling);
  });

  test("adds a prescription to an unscheduled session and preserves a manual instruction", () => {
    const plan = createFreePlan("Test", 1);
    const instruction = "Allure seuil : selon le terrain";
    plan.weeks[0].sessions = [{
      dayOfWeek: 2,
      workoutId: "END-003",
      sessionType: "endurance",
      isKeySession: false,
      estimatedDurationMin: 45,
      notes: instruction,
    }];

    const updated = applyPlanVma(plan, 17.5, "2026-11-19");
    const session = updated.weeks[0].sessions[0];
    const easy = formatPaceRange(calculateTrainingPaces(17.5, plan.config.runnerLevel).E);
    expect(session.notes).toBe(`Allure endurance : ${easy}/km\n${instruction}`);
    expect(session.notesEn).toBe(`Easy pace: ${easy}/km`);
  });

  test("a ready-made plan run by effort gets its paces with the VMA, whatever the distance", () => {
    for (const slug of ["5k-intermediaire", "10k-intermediaire", "semi-marathon", "marathon", "base-building"]) {
      const ready = getAllPrebuiltPlans().find((p) => p.slug === slug)!;
      const plan = { ...createFreePlan("Test", 1), weeks: structuredClone(ready.weeks) };
      plan.config = { ...plan.config, raceDistance: ready.raceDistance, runnerLevel: ready.difficulty };
      const hard = applyPlanVma(plan, 14, "2000-01-01").weeks.flatMap((w) => w.sessions).filter((s) => /^(RP|THR|VMA|LR-02[345])/.test(s.workoutId));
      expect(hard.length).toBeGreaterThan(0);
      for (const s of hard) {
        expect(s.notes).toMatch(/^Allure (course|marathon|seuil|VMA) : \d:\d\d - \d:\d\d\/km/);
        expect(s.notesEn).toMatch(/^(Race|Marathon|Threshold|VO2max) pace: \d:\d\d - \d:\d\d\/km/);
        expect(s.paceNotes).toHaveLength(1);
      }
    }
  });

  test("a race pace that is no longer reachable leaves no stale line behind", () => {
    const plan = createFreePlan("Test", 1);
    Object.assign(plan.config, { raceDistance: "marathon", runnerLevel: "intermediate", targetPaceMinKm: 5.5 });
    plan.weeks[0].sessions = [{
      dayOfWeek: 2, workoutId: "RP-020", sessionType: "race_specific", isKeySession: true, estimatedDurationMin: 60,
      notes: "Allure course : 5:23 - 5:34/km", notesEn: "Race pace: 5:23 - 5:34/km", notesIt: "Ritmo gara: 5:23 - 5:34/km",
    } as PlanSession];
    const session = applyPlanVma(plan, 10, "2026-11-19").weeks[0].sessions[0];
    const config = { ...plan.config, vma: 10 };
    const predicted = formatPaceRange(racePaceFor(planPaces(config), "marathon", "intermediate", 5.5)!);
    expect(predicted).not.toContain("5:");
    expect(session.notes).toBe(`Allure course : ${predicted}/km`);
    expect(session.notesEn).toBe(`Race pace: ${predicted}/km`);
  });
});
