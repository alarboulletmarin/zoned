import type { SessionType, TrainingPhase } from "@/types";

// Hard cap: key sessions + long run must stay spaceable over 7 days. Four
// hard days cannot be spread without two of them landing back to back, so
// "compete" buys ambition through volume and long-run progression instead.
const MAX_KEY_SESSIONS_BY_DAYS: Record<number, number> = { 3: 1, 4: 2, 5: 2, 6: 2, 7: 2 };

/**
 * The most key sessions a week may hold, whatever the goal asks: what the
 * days leave spaceable, one in base up to five days a week (Seiler's 80/20),
 * never every day. The Add a session sheet
 * reads it too (`daySuggestions.ts`).
 */
export function keySessionCap(phase: TrainingPhase, daysPerWeek: number): number {
  const spacingCap = MAX_KEY_SESSIONS_BY_DAYS[daysPerWeek] ?? 2;
  const phaseCap = phase === "base" && daysPerWeek <= 5 ? 1 : 2;
  return Math.min(spacingCap, phaseCap, daysPerWeek - 1);
}

// ── Types ──────────────────────────────────────────────────────────

export type SlotType = "long_run" | "key_quality" | "easy" | "recovery";

export interface WeekSlot {
  dayOfWeek: number; // 0=Mon ... 6=Sun
  slotType: SlotType;
  sessionTypes?: SessionType[]; // Preferred types, in priority order: only "another session" picks by type
  /** Long run slot: easy throughout, or with a block above easy pace */
  longRunIntent?: "easy" | "quality";
  /** The session of this slot, as progressions.ts writes it */
  workoutId?: string;
  /** How many times that session repeats its effort, when it is not the template's count */
  repetitions?: number;
}

