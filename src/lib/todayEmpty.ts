/**
 * L'aperçu du cockpit sans plan : une semaine d'EXEMPLE par choix, en minutes
 * par jour, lundi en tête. Rien ici ne vient du stockage.
 */
export const EMPTY_CHOICES = ["plan", "draw", "week"] as const;
export type EmptyChoice = (typeof EMPTY_CHOICES)[number];

const EXAMPLES: Record<"plan" | "week", readonly number[]> = {
  plan: [43, 0, 35, 28, 34, 0, 60],
  week: [0, 40, 0, 45, 0, 0, 70],
};

/** La plus haute barre des exemples, l'échelle commune aux trois. */
export const PREVIEW_MAX_MIN = 70;

/** Lundi 0, dimanche 6. */
export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

/** Courir aujourd'hui ne pose qu'une barre, sur le jour réel. */
export function previewBars(choice: EmptyChoice, today: number): number[] {
  if (choice === "draw") return Array.from({ length: 7 }, (_, day) => (day === today ? 45 : 0));
  return [...EXAMPLES[choice]];
}
