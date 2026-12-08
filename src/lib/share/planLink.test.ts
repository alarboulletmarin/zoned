import { describe, expect, test } from "bun:test";
import type { PlanConfig, TrainingPlan } from "@/types/plan";
import { planLink } from "./planLink";

// `shareUrl` reads the origin.
globalThis.window ??= { location: { origin: "https://zoned.run" } } as typeof window;

const plan = (config: Partial<PlanConfig>) =>
  ({
    config: { daysPerWeek: 4, raceDistance: "10K", raceDate: "2027-05-01", ...config },
    weeks: [{ weekNumber: 1, sessions: [] }],
  }) as unknown as TrainingPlan;

const link = (config: Partial<PlanConfig>) => planLink(plan(config), "Name");

describe("planLink", () => {
  test("an assisted plan links its settings", () => {
    expect(link({ planMode: "assisted" })).toHaveProperty("url", expect.stringContaining("/plan/shared"));
    // Plans saved before `planMode` existed are assisted ones.
    expect(link({})).toHaveProperty("url");
  });

  test("a standalone week links its sessions, even though it is a free plan", () => {
    expect(link({ planMode: "free", isSingleWeek: true, raceDate: undefined })).toHaveProperty(
      "url",
      expect.stringContaining("/weeks/shared"),
    );
  });

  test("a plan without a link says why", () => {
    expect(link({ planMode: "free" })).toEqual({ reason: "free" });
    expect(link({ planMode: "prebuilt" })).toEqual({ reason: "prebuilt" });
    expect(link({ planMode: "assisted", raceDate: undefined })).toEqual({ reason: "noRaceDate" });
  });
});
