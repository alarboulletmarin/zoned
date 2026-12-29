import { describe, expect, test } from "bun:test";
import { searchSurfaces } from "@/data/command-surfaces";
import { collections } from "@/data/collections/data";
import { isWelcomingPick } from "@/lib/landing-stats";
import { byNearestDuration, durationQuery } from "@/lib/unified-search";
import { createEmptyWeekPlan, findUntouchedWeek } from "@/lib/weekToPlan";
import { preparePlanForStorage } from "@/lib/planSchema";
import { EMPTY_COMPOSITION, placeWeek } from "@/lib/todayComposition";
import { DEFAULT_WEEK_SETTINGS, withLevels } from "@/types/week";
import type { WorkoutTemplate } from "@/types";

describe("search, a beginner's words", () => {
  test.each([
    "commencer à courir", "débuter", "perdre du poids", "start running",
    "iniziare a correre", "empezar a correr", "abnehmen",
  ])("%s leads to the zero to 30 minutes plan", (q) => {
    expect(searchSurfaces(q).map((s) => s.id)).toContain("beginner-start");
  });

  test.each(["essoufflé", "essouffle", "Außer Atem"])("%s leads to the easy pace", (q) => {
    expect(searchSurfaces(q).map((s) => s.id)).toContain("out-of-breath");
  });

  test("reads a length, and nothing else, as one", () => {
    expect(["40 min", "40min", " 90 minutes "].map(durationQuery)).toEqual([40, 40, 90]);
    expect(["40", "min", "30/30", "1000 min", "40 min tempo"].map(durationQuery)).toEqual([null, null, null, null, null]);
  });

  test("puts the nearest length first", () => {
    const of = (min: number, max: number) => ({ typicalDuration: { min, max } });
    const [a, b, c, d] = [of(70, 70), of(45, 45), of(30, 60), of(40, 40)];
    expect(byNearestDuration([a, b, c, d], 40)).toEqual([d, c, b, a]);
  });
});

test("the home picks skip advanced sessions and plan steps", () => {
  const w = (difficulty: string, tags?: string[]) =>
    ({ difficulty, selectionCriteria: tags && { tags } }) as unknown as WorkoutTemplate;
  expect([w("beginner"), w("intermediate", []), w("advanced"), w("elite"), w("beginner", ["program-step"])].map(isWelcomingPick))
    .toEqual([true, true, false, false, false]);
});

test("the beginner collection opens on the walk-run steps, in order", () => {
  const ids = collections.find((c) => c.id === "debuter-le-running")!.workoutIds;
  expect(ids.slice(0, 11)).toEqual([
    "END-025", "END-026", "END-027", "END-028", "END-029", "END-030", "END-031", "END-032", "END-033", "END-034", "REC-002",
  ]);
});

describe("findUntouchedWeek", () => {
  const monday = new Date(2026, 11, 21);
  const stored = () => preparePlanForStorage(createEmptyWeekPlan("Ma semaine"));
  const find = (plan: ReturnType<typeof stored>, on = monday) =>
    findUntouchedWeek([plan], placeWeek(EMPTY_COMPOSITION, plan.id, monday), on, "Ma semaine");

  test("gives back the empty week of that Monday, from any day of it", () => {
    const plan = stored();
    expect(find(plan)?.id).toBe(plan.id);
    expect(find(plan, new Date(2026, 11, 27))?.id).toBe(plan.id);
  });

  test("leaves a touched, moved or unplaced week alone", () => {
    const session = stored();
    session.weeks[0].sessions = [{ dayOfWeek: 0, workoutId: "END-001", sessionType: "endurance", isKeySession: false, estimatedDurationMin: 40 }];
    const renamed = stored();
    renamed.config.planName = renamed.name = "Vacances";
    const aimed = stored();
    aimed.config.targetVolumeH = 4;
    expect([find(session), find(renamed), find(aimed)]).toEqual([undefined, undefined, undefined]);
    expect(find(stored(), new Date(2026, 11, 28))).toBeUndefined();
    expect(findUntouchedWeek([stored()], EMPTY_COMPOSITION, monday, "Ma semaine")).toBeUndefined();
  });
});

describe("withLevels", () => {
  test("sets an unchosen volume from the highest level", () => {
    expect(withLevels(DEFAULT_WEEK_SETTINGS, ["beginner"]).targetVolumeH).toBe(3);
    expect(withLevels(DEFAULT_WEEK_SETTINGS, ["beginner", "elite"]).targetVolumeH).toBe(9);
    expect(withLevels(withLevels(DEFAULT_WEEK_SETTINGS, ["beginner"]), []).targetVolumeH).toBe(6);
  });

  test("keeps a chosen volume", () => {
    expect(withLevels({ ...DEFAULT_WEEK_SETTINGS, targetVolumeH: 8, volumeChosen: true }, ["beginner"]).targetVolumeH).toBe(8);
  });
});
