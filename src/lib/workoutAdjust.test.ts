/** The copy an adjusted catalogue workout is saved into (issue #130): full, and sharing nothing with its source. */

import { describe, expect, test } from "bun:test";

import type { WorkoutTemplate } from "@/types";
import { getStructuredWorkoutDurationMinutes } from "./workoutStructure";
import { createAdjustedCopy } from "./workoutAdjust";

// ── Fixtures ────────────────────────────────────────────────────────

/** `2×(12×30s VMA / 30s récup)`, 3min between sets, 15min warmup, 10min cooldown. */
function vma001(): WorkoutTemplate {
  return {
    id: "VMA-001",
    name: "VMA courte 30/30",
    nameEn: "Short VO2max 30/30",
    description: "Séance de VMA courte",
    descriptionEn: "Short VO2max session",
    category: "vma_intervals",
    sessionType: "vo2max",
    targetSystem: "vo2max",
    difficulty: "intermediate",
    typicalDuration: { min: 45, max: 60 },
    environment: { requiresHills: false, requiresTrack: false },
    warmupTemplate: [],
    mainSetTemplate: [],
    cooldownTemplate: [],
    warmupStructure: [
      {
        kind: "segment",
        description: "15min footing progressif",
        descriptionEn: "15min progressive jog",
        durationSec: 900,
        zone: "Z2",
        role: "effort",
      },
    ],
    mainSetStructure: [
      {
        kind: "repeat",
        count: 2,
        unit: "sets",
        steps: [
          {
            kind: "repeat",
            count: 12,
            unit: "reps",
            steps: [
              {
                kind: "segment",
                description: "30s VMA",
                descriptionEn: "30s VO2max",
                durationSec: 30,
                zone: "Z5",
                role: "effort",
              },
            ],
            between: [
              {
                kind: "segment",
                description: "30s footing Z1",
                descriptionEn: "30s jog Z1",
                durationSec: 30,
                zone: "Z1",
                role: "recovery",
              },
            ],
          },
        ],
        between: [
          {
            kind: "segment",
            description: "3min footing Z1",
            descriptionEn: "3min jog Z1",
            durationSec: 180,
            zone: "Z1",
            role: "recovery",
          },
        ],
      },
    ],
    cooldownStructure: [
      {
        kind: "segment",
        description: "10min retour au calme",
        descriptionEn: "10min cooldown",
        durationSec: 600,
        zone: "Z1",
        role: "effort",
      },
    ],
    coachingTips: [],
    coachingTipsEn: [],
    commonMistakes: [],
    commonMistakesEn: [],
    variationIds: [],
    selectionCriteria: {
      phases: [],
      weekPositions: [],
      relativeLoad: "high",
      tags: [],
      priorityScore: 80,
    },
    scaling: { progressionType: "reps", minValue: 8, maxValue: 14, stepSize: 2 },
  };
}

describe("createAdjustedCopy", () => {
  test("createAdjustedCopy shares no structure with its source", () => {
    const source = vma001();
    const copy = createAdjustedCopy(source, "CUSTOM-test");

    expect(copy.mainSetStructure).not.toBe(source.mainSetStructure);
    expect(copy.selectionCriteria).not.toBe(source.selectionCriteria);

    const before = JSON.stringify(source);
    copy.mainSetStructure![0].kind = "segment";
    expect(JSON.stringify(source)).toBe(before);
  });

  test("mints an id in the custom namespace", () => {
    expect(createAdjustedCopy(vma001()).id).toStartWith("CUSTOM-");
  });

  test("records where it came from", () => {
    expect(createAdjustedCopy(vma001()).sourceWorkoutId).toBe("VMA-001");
  });

  test("keeps both languages populated", () => {
    const copy = createAdjustedCopy(vma001());

    expect(copy.name).toBe("VMA courte 30/30 (ajusté)");
    expect(copy.nameEn).toBe("Short VO2max 30/30 (adjusted)");
    expect(copy.description).toBe("Séance de VMA courte");
    expect(copy.descriptionEn).toBe("Short VO2max session");
  });

  test("stays a full template, so every other surface keeps working on it", () => {
    const copy = createAdjustedCopy(vma001());

    expect(copy.category).toBe("vma_intervals");
    expect(copy.selectionCriteria.priorityScore).toBe(80);
    expect(getStructuredWorkoutDurationMinutes(copy)).toBeCloseTo(51, 5);
  });
});
