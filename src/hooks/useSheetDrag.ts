/**
 * Le glisser-pour-fermer d'une bottom sheet, en un seul endroit.
 *
 * Le panneau est lu dans `e.currentTarget` et jamais par une ref : dans un
 * gestionnaire tactile, c'est exactement l'élément qui porte le geste, ce qui
 * évite de faire remonter une ref à travers NativeDialog.
 *
 * La prise n'est PAS toute la surface. Un panneau défile, et si le doigt posé
 * sur la liste tirait la sheet, on ne pourrait plus la parcourir. Trois entrées
 * seulement : ce qui se déclare `data-sheet-handle`, l'en-tête d'une sheet de
 * la primitive, et la bande de tête qui porte la poignée dessinée.
 *
 * Repris de dose : une zone morte de quelques pixels avant de saisir le
 * panneau (un toucher n'est pas un glisser), un premier mouvement vers le haut
 * qui rend la main au défilement, et `touchcancel` qui remet tout en place.
 *
 * Un seul doigt mène : celui qui a saisi, suivi par son `identifier`. Un
 * second doigt posé pendant le geste est ignoré ; le laisser repartir de zéro
 * abandonnait le panneau là où le premier l'avait mené.
 */
import { useCallback, useEffect, useRef } from "react";

import { DRAG_DEAD_ZONE, shouldCloseSheet } from "@/lib/sheetDrag";

/**
 * Hauteur de la bande de tête qui vaut prise, poignée comprise. Elle existe
 * pour les sheets sans en-tête, SessionCompletionPanel est la seule, et pour
 * la poignée elle-même, qui est un ::before et qu'aucun sélecteur ne peut
 * atteindre depuis un événement.
 */
const GRIP_BAND = 64;

/** Un toucher qui commence ici tire le panneau ; ailleurs il le fait défiler. */
function estUnePrise(cible: HTMLElement, panneau: HTMLElement, y: number): boolean {
  if (cible.closest("[data-sheet-handle]")) return true;
  if (cible.closest('[data-slot="sheet-header"]')) return true;
  // Le panneau défile en entier, en-tête compris : défilé, sa bande de tête
  // est du contenu, et le doigt qui y descend veut remonter la liste.
  if (panneau.scrollTop > 0) return false;
  return y - panneau.getBoundingClientRect().top < GRIP_BAND;
}

/** Le toucher qui porte ce numéro, ou rien s'il ne fait pas partie de la liste. */
function trouve(liste: React.TouchList, id: number): React.Touch | undefined {
  for (let i = 0; i < liste.length; i++) if (liste[i].identifier === id) return liste[i];
  return undefined;
}

/** Rend le panneau à sa place, avec la transition de retour de sheet.css. */
function relache(panneau: HTMLElement | null) {
  panneau?.style.removeProperty("transition");
  panneau?.style.removeProperty("transform");
}

/**
 * @param actif  faux pour une sheet qui n'est pas hincée en bas, ou en mode
 *               inline : les gestionnaires sont alors des coquilles vides.
 * @param onClose ce que le geste appelle quand il aboutit.
 */
export function useSheetDrag(actif: boolean, onClose: () => void) {
  const geste = useRef<{ id: number; y0: number; t0: number; dy: number; enRoute: number; saisi: boolean } | null>(null);
  const panneau = useRef<HTMLElement | null>(null);

  // Une sheet fermée par le geste garde sa position de lâcher pour sa sortie.
  // Rouverte avant la fin de celle-ci, le même nœud revient : on l'y efface.
  useEffect(() => {
    if (actif) relache(panneau.current);
  }, [actif]);

  const onTouchStart = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      if (geste.current?.saisi) return;
      geste.current = null;
      if (!actif || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (!estUnePrise(e.target as HTMLElement, e.currentTarget, t.clientY)) return;
      panneau.current = e.currentTarget;
      geste.current = { id: t.identifier, y0: t.clientY, t0: e.timeStamp, dy: 0, enRoute: 0, saisi: false };
    },
    [actif],
  );

  const onTouchMove = useCallback((e: React.TouchEvent<HTMLElement>) => {
    const g = geste.current;
    const t = g && trouve(e.touches, g.id);
    if (!g || !t) return;
    const el = e.currentTarget;
    let dy = t.clientY - g.y0;
    if (!g.saisi) {
      // Vers le haut d'abord : le doigt voulait faire défiler, pas tirer.
      if (dy <= -DRAG_DEAD_ZONE) geste.current = null;
      if (dy < DRAG_DEAD_ZONE) return;
      g.saisi = true;
      // Saisi pendant son entrée, le panneau est pris là où il se trouve :
      // l'animation, qui passe devant le style en ligne, est menée à son terme
      // et le geste repart de la position qu'elle avait atteinte.
      g.enRoute = new DOMMatrixReadOnly(getComputedStyle(el).transform).m42;
      el.getAnimations().forEach((a) => a.finish());
      g.y0 -= g.enRoute;
      dy += g.enRoute;
      // Tant que le doigt est posé, le panneau colle au toucher : une
      // transition animerait chaque position et le ferait traîner derrière lui.
      el.style.transition = "none";
    }
    // Vers le haut, rien : une sheet ne monte pas au-dessus de son bord.
    g.dy = Math.max(0, dy);
    el.style.transform = `translateY(${g.dy}px)`;
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      const g = geste.current;
      // Un autre doigt qui se lève ne termine rien.
      if (!g || !trouve(e.changedTouches, g.id)) return;
      geste.current = null;
      if (!g.saisi) return;
      const el = e.currentTarget;
      const ferme = shouldCloseSheet({
        dy: g.dy,
        height: el.offsetHeight,
        // L'élan est celui du doigt, pas la distance que l'entrée restait à faire.
        velocity: (g.dy - g.enRoute) / Math.max(1, e.timeStamp - g.t0),
      });
      // Un geste qui ferme laisse le panneau où le doigt l'a lâché : la
      // sortie (sheet.css) repart de là vers le bas, au lieu de remonter
      // d'abord au bord pour redescendre.
      if (ferme) {
        el.style.removeProperty("transition");
        navigator.vibrate?.(8);
        onClose();
        return;
      }
      relache(el);
    },
    [onClose],
  );

  const onTouchCancel = useCallback((e: React.TouchEvent<HTMLElement>) => {
    geste.current = null;
    relache(e.currentTarget);
  }, []);

  return { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel };
}
