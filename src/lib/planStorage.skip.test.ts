import { beforeEach, describe, expect, test } from "bun:test";

import type { TrainingPlan } from "@/types/plan";
import { normalizeStoredPlan } from "./planSchema";
import { getPlan, savePlan, updateSessionCompletion } from "./planStorage";

class MemoryStorage {
  private store = new Map<string, string>();
  get length(): number {
    return this.store.size;
  }
  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }
  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  clear(): void {
    this.store.clear();
  }
}

function seed(): void {
  const plan: TrainingPlan = {
    id: "p",
    config: { id: "p", daysPerWeek: 1, createdAt: "2026-09-01T10:00:00.000Z", startDate: "2026-08-31", isSingleWeek: true },
    weeks: [
      {
        weekNumber: 1,
        phase: "base",
        isRecoveryWeek: false,
        volumePercent: 100,
        sessions: [{ dayOfWeek: 0, workoutId: "A", sessionType: "endurance", isKeySession: false, estimatedDurationMin: 45 }],
      },
    ],
    totalWeeks: 1,
    phases: [{ phase: "base", startWeek: 1, endWeek: 1 }],
    name: "p",
    nameEn: "p",
    version: 2,
  };
  savePlan(plan);
}

const stored = () => getPlan("p")!.weeks[0].sessions[0];

describe("why a session was skipped", () => {
  beforeEach(() => {
    (globalThis as { localStorage: Storage }).localStorage = new MemoryStorage() as unknown as Storage;
    seed();
  });

  test("a skipped session keeps its reason", () => {
    updateSessionCompletion("p", 1, 0, { status: "skipped", skipReason: "pain" });
    expect(stored().skipReason).toBe("pain");
  });

  test("closing it again under another status drops the reason", () => {
    updateSessionCompletion("p", 1, 0, { status: "skipped", skipReason: "weather" });
    updateSessionCompletion("p", 1, 0, { status: "completed", skipReason: "weather" });
    expect(stored().skipReason).toBeUndefined();
  });

  test("an unknown reason read back from storage is dropped", () => {
    const plan = structuredClone(getPlan("p")!) as unknown as { weeks: { sessions: Record<string, unknown>[] }[] };
    plan.weeks[0].sessions[0].skipReason = "aliens";
    const read = normalizeStoredPlan(plan);
    expect(read?.weeks[0].sessions[0].skipReason).toBeUndefined();
  });
});
