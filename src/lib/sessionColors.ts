/**
 * Session type → training zone, and the single colour mapping that follows.
 *
 * One source for the whole app: the dots on plan cards, the polarisation bar
 * and the week rhythm chart all resolve to the same `--zone-*` tokens, so a
 * colour carries the same meaning (intensity) wherever it shows up. Types with
 * no aerobic zone (strength, yoga, rest, cross-training) stay neutral, and the
 * cross-discipline sessions keep their discipline hue.
 */

import type { SessionType } from "@/types";

/** Dominant training zone per session type. Absent = no aerobic zone. */
export const SESSION_ZONE: Partial<Record<SessionType, number>> = {
  recovery: 1,
  endurance: 2,
  long_run: 2,
  tempo: 3,
  threshold: 4,
  race_specific: 4,
  fartlek: 4,
  hills: 5,
  vo2max: 5,
  speed: 6,
};

/** Accent colour per session type, zone token, discipline hue, or neutral. */
export const SESSION_COLORS: Record<string, string> = {
  recovery: "var(--zone-1)",
  endurance: "var(--zone-2)",
  long_run: "var(--zone-2)",
  tempo: "var(--zone-3)",
  threshold: "var(--zone-4)",
  race_specific: "var(--zone-4)",
  fartlek: "var(--zone-4)",
  hills: "var(--zone-5)",
  vo2max: "var(--zone-5)",
  speed: "var(--zone-6)",
  cycling: "var(--discipline-cycling)",
  swimming: "var(--discipline-swimming)",
  strength: "var(--muted-foreground)",
  yoga: "var(--muted-foreground)",
  rest_day: "var(--muted-foreground)",
  rest: "var(--muted-foreground)",
  cross_training: "var(--muted-foreground)",
};

/** Fallback for an unknown session type. */
export const SESSION_COLOR_FALLBACK = "var(--muted-foreground)";

export function sessionColor(type: string): string {
  return SESSION_COLORS[type] ?? SESSION_COLOR_FALLBACK;
}

/**
 * Perceived effort (RPE 1-10) on the same zone ramp, so "how hard it felt"
 * and "how hard it was planned" are read with one colour language.
 */
export function rpeColor(value: number): string {
  if (value <= 2) return "var(--zone-1)";
  if (value <= 4) return "var(--zone-2)";
  if (value <= 6) return "var(--zone-3)";
  if (value <= 8) return "var(--zone-4)";
  if (value === 9) return "var(--zone-5)";
  return "var(--zone-6)";
}

/**
 * Le mot qui va avec un RPE, en clé i18n du namespace `common`.
 *
 * Un chiffre nu sur une échelle de dix oblige à se rappeler ce que vaut un 7,
 * et personne ne s'en souvient : la table de Borg CR-10 est ancrée par des
 * mots, pas par des nombres. Le mot est donc rendu À CÔTÉ du chiffre partout
 * où l'échelle se saisit, jamais à sa place, parce que c'est le chiffre qui
 * est enregistré.
 *
 * Les paliers suivent ceux de `rpeColor`, à une exception près : 9 et 10 y
 * partagent une bande de couleur chacun, ici aussi. Deux découpages différents
 * pour la même échelle auraient fait dire au vert ce que le mot contredit.
 */
export function rpeWordKey(value: number): string {
  if (value <= 2) return "feedback.rpeVeryEasy";
  if (value <= 4) return "feedback.rpeEasy";
  if (value <= 6) return "feedback.rpeModerate";
  if (value <= 8) return "feedback.rpeHard";
  if (value === 9) return "feedback.rpeVeryHard";
  return "feedback.rpeMaximal";
}
