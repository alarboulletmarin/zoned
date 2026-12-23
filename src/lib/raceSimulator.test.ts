import { describe, expect, test } from "bun:test";
import { distanceName, generateRacePlan } from "./raceSimulator";

describe("race simulator: Italian, German and Spanish", () => {
  test("distance names, French and English unchanged", () => {
    expect([21.1, 42.195, 10].map((km) => distanceName(km, "it"))).toEqual(["Mezza maratona", "Maratona", "10K"]);
    expect([21.1, 42.195, 10].map((km) => distanceName(km, "de"))).toEqual(["Halbmarathon", "Marathon", "10K"]);
    expect([21.1, 42.195, 10].map((km) => distanceName(km, "es"))).toEqual(["Medio maratón", "Maratón", "10K"]);
    expect([21.1, 42.195, 12].map((km) => distanceName(km, "fr"))).toEqual(["Semi-marathon", "Marathon", "12 km"]);
    expect(distanceName(21.1, "en")).toBe("Half Marathon");
  });

  test("every generated sentence has its Italian, German and Spanish", () => {
    // Short, middle and very long efforts reach every cue, checkpoint and tip.
    for (const [distanceKm, targetTimeSeconds] of [[5, 1500], [5, 3000], [10, 3000], [21.1, 6000], [42.195, 18000]]) {
      const plan = generateRacePlan({ distanceKm, targetTimeSeconds, startTime: "09:00", strategy: "even" });
      for (const event of plan.timeline) expect(event.labelIt).toBeTruthy();
      for (const event of plan.timeline) expect(event.labelDe).toBeTruthy();
      for (const event of plan.timeline) expect(event.labelEs).toBeTruthy();
      for (const cue of plan.mentalCues) expect(cue.textIt).toBeTruthy();
      for (const cue of plan.mentalCues) expect(cue.textDe).toBeTruthy();
      for (const cue of plan.mentalCues) expect(cue.textEs).toBeTruthy();
      for (const checkpoint of plan.fuelingPlan.timeline) expect(checkpoint.actionIt).toBeTruthy();
      for (const checkpoint of plan.fuelingPlan.timeline) expect(checkpoint.actionDe).toBeTruthy();
      for (const checkpoint of plan.fuelingPlan.timeline) expect(checkpoint.actionEs).toBeTruthy();
      for (const tip of plan.fuelingPlan.tips) expect(tip.textIt).toBeTruthy();
      for (const tip of plan.fuelingPlan.tips) expect(tip.textDe).toBeTruthy();
      for (const tip of plan.fuelingPlan.tips) expect(tip.textEs).toBeTruthy();
      expect(plan.breakfast.descriptionIt).toBeTruthy();
      expect(plan.breakfast.descriptionDe).toBeTruthy();
      expect(plan.breakfast.descriptionEs).toBeTruthy();
    }
  });
});

 test("custom race distances follow the requested language", () => {
   for (const lang of ["fr", "de", "it", "es"]) expect(distanceName(12.5, lang)).toBe("12,5 km");
   expect(distanceName(12.5, "en")).toBe("12.5 km");
 });
