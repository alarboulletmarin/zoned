import type { Exercise } from "@/data/guides/warmup/types";

export { formatReadableTime } from "@/lib/splits";

/** Wall-clock seconds an exercise occupies, recovery included. */
export function exerciseSeconds(ex: Exercise): number | null {
  if (!ex.durationSeconds) return null;
  return ex.durationSeconds * (ex.sets ?? ex.repetitions ?? 1);
}

/** "HH:mm" -> minutes since midnight. */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** minutes since midnight -> "HH:mm" (wraps over 24 h). */
export function minutesToTime(total: number): string {
  const wrapped = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}
