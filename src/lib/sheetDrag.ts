/**
 * Le glisser-pour-fermer d'une bottom sheet, réduit à sa décision.
 *
 * Ici plutôt que dans le composant parce que `bun test` n'a pas de DOM et que
 * PlanWorkoutPanel.tsx tire toute la chaîne i18n, dont `import.meta.glob`, que
 * Vite résout et que bun ne connaît pas. La règle est la seule partie du geste
 * qui se teste sans navigateur ; le reste (la prise sur l'en-tête, la
 * transition coupée tant que le doigt est posé) se mesure au navigateur.
 *
 * Même règle que dans dose, dont le geste se sentait mieux : la course se
 * compte en part de la hauteur (une petite sheet part plus tôt qu'une grande),
 * et l'élan est la vitesse moyenne du geste entier, pas celle du dernier
 * échantillon, que le doigt qui ralentit avant de se lever rendait nulle.
 */

/** Course, en px, en deçà de laquelle un toucher n'est pas encore un glisser. */
export const DRAG_DEAD_ZONE = 6;

/**
 * La sheet se ferme-t-elle sur ce geste ? Au-delà du quart de sa hauteur, ou
 * sur un flick (plus de 0,6 px/ms en moyenne et plus de 40 px de course : le
 * plancher écarte le tremblement du pouce sur la barre de titre).
 *
 * @param dy       course verticale, en px (positive vers le bas)
 * @param height   hauteur du panneau, en px
 * @param velocity vitesse moyenne du geste, en px/ms
 */
export function shouldCloseSheet({ dy, height, velocity }: { dy: number; height: number; velocity: number }): boolean {
  return dy > height * 0.25 || (velocity > 0.6 && dy > 40);
}
