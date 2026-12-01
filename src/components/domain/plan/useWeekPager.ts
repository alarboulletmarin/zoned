import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { landingOffset, neighbourWeek, swipeAxis, swipeOffset, swipeTarget } from "@/lib/weekSwipe";

interface WeekPagerOptions {
  week: number;
  total: number;
  /** Faux pendant un glisser de séance. */
  enabled: () => boolean;
  /** Le geste a choisi une autre semaine. */
  onCommit: (week: number) => void;
}

/** Ce qui garde son propre geste horizontal. */
const OWN_GESTURE = ".zn-plansess__grip, input, textarea, select, [role='slider']";

/** Un élément qui défile de côté, entre le point touché et la semaine. */
function scrollsSideways(from: Element, root: Element): boolean {
  for (let el: Element | null = from; el && el !== root; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
}

/** Où la piste est peinte, y compris au milieu d'un glissement. */
const paintedX = (root: HTMLElement) => new DOMMatrix(getComputedStyle(root).transform).m41;

/** La distance d'une semaine à la suivante : la piste, et l'écart posé en CSS. */
const spanOf = (root: HTMLElement) => root.clientWidth + (parseFloat(getComputedStyle(root).columnGap) || 0);

/**
 * Les semaines côte à côte sur une piste : celle qu'on regarde, et la voisine
 * (`ghost`) le temps d'un geste ou d'un glissement. La piste suit le doigt ; au
 * changement de semaine le contenu neuf se pose où la voisine était peinte,
 * l'ancien devient la voisine, et la piste finit sa course. `go` fait de même
 * pour les flèches, la frise et le clavier.
 *
 * `touch-action: pan-y` (plan-page.css) laisse le défilement vertical au
 * navigateur : il reprend alors le pointeur (`pointercancel`).
 */
export function useWeekPager(root: HTMLElement | null, options: WeekPagerOptions) {
  const latest = useRef(options);
  latest.current = options;
  const [ghost, setGhost] = useState<number | null>(null);
  const pending = useRef<{ from: number; to: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const place = useCallback(
    (x: number) => {
      if (!root) return;
      window.clearTimeout(timer.current);
      root.style.transition = "none";
      root.style.transform = x === 0 ? "" : `translateX(${x}px)`;
    },
    [root],
  );
  const glide = useCallback(
    (x: number) => {
      if (!root) return;
      window.clearTimeout(timer.current);
      // La position de départ est peinte avant de glisser.
      void root.offsetWidth;
      root.style.transition = "transform var(--dur-slow) var(--ease-out)";
      root.style.transform = `translateX(${x}px)`;
    },
    [root],
  );
  /** La piste revient à sa place, puis la voisine part. */
  const settle = useCallback(() => {
    if (!root) return;
    glide(0);
    timer.current = window.setTimeout(() => {
      place(0);
      setGhost(null);
    }, parseFloat(getComputedStyle(root).transitionDuration) * 1000 + 30);
  }, [root, place, glide]);

  const go = useCallback((to: number, navigate: () => void) => {
    pending.current = { from: latest.current.week, to };
    navigate();
  }, []);

  useLayoutEffect(() => {
    if (!root) return;
    const move = pending.current;
    pending.current = null;
    if (move?.to !== options.week) {
      place(0);
      setGhost(null);
      return;
    }
    place(landingOffset(paintedX(root), move.from, move.to, spanOf(root)));
    setGhost(move.from);
    settle();
  }, [root, options.week, place, settle]);

  useEffect(() => {
    if (!root) return;
    let gesture: {
      id: number;
      x: number;
      y: number;
      /** Où la piste a été attrapée. */
      base: number;
      locked: boolean;
      samples: { x: number; t: number }[];
    } | null = null;
    let swallowClick = false;
    let forget: number | undefined;

    // Le clic d'un glissé suit le relâcher de près ; après, un clic est un tap.
    const forgetClick = () => {
      window.clearTimeout(forget);
      forget = window.setTimeout(() => (swallowClick = false), 300);
    };
    const abort = () => {
      const moved = gesture && (gesture.locked || gesture.base !== 0);
      gesture = null;
      if (!moved) return;
      settle();
      forgetClick();
    };

    const down = (e: PointerEvent) => {
      swallowClick = false;
      // Un second doigt (pincer pour agrandir) rend la main.
      if (gesture) return abort();
      const { enabled, week, total } = latest.current;
      const target = e.target as Element;
      // Une semaine choisie n'est pas encore montée : rien à attraper.
      if (!enabled() || pending.current || e.pointerType !== "touch" || !e.isPrimary) return;
      if (target.closest(OWN_GESTURE) || scrollsSideways(target, root)) return;
      // Attrapée en plein glissement : la piste s'arrête sous le doigt, et ce
      // toucher n'ouvre rien.
      const painted = paintedX(root);
      place(painted);
      if (painted !== 0) swallowClick = true;
      else setGhost(null);
      // Aux bornes la piste résiste : ce que le doigt avait parcouru pour en être là.
      const base = painted / Math.abs(swipeOffset(Math.sign(painted) || 1, week, total));
      gesture = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        base,
        locked: false,
        samples: [{ x: e.clientX, t: e.timeStamp }],
      };
    };
    const move = (e: PointerEvent) => {
      if (gesture?.id !== e.pointerId) return;
      const { enabled, week, total } = latest.current;
      if (!enabled()) return abort();
      const dx = e.clientX - gesture.x;
      if (!gesture.locked) {
        const axis = swipeAxis(dx, e.clientY - gesture.y);
        if (axis === "y") return abort();
        if (axis !== "x") return;
        gesture.locked = true;
        swallowClick = true;
        window.clearTimeout(forget);
      }
      gesture.samples.push({ x: e.clientX, t: e.timeStamp });
      while (gesture.samples.length > 2 && e.timeStamp - gesture.samples[0].t > 100) gesture.samples.shift();
      const x = gesture.base + dx;
      setGhost(neighbourWeek(x, week, total));
      place(swipeOffset(x, week, total));
    };
    const up = (e: PointerEvent) => {
      if (gesture?.id !== e.pointerId) return;
      const { x, locked, samples } = gesture;
      const { week, total, onCommit } = latest.current;
      // Mesurée jusqu'au relâcher : un doigt qui s'arrête n'a plus d'élan.
      const span = e.timeStamp - samples[0].t;
      const velocity = span > 0 ? (e.clientX - samples[0].x) / span : 0;
      // Le sens de ce geste-ci : attrapée en plein glissement, la piste peut
      // être encore de l'autre côté.
      const target = locked ? swipeTarget(e.clientX - x, velocity, week, total) : week;
      if (target === week) return abort();
      gesture = null;
      forgetClick();
      // La piste part tout de suite, sans attendre que React ait rendu la
      // semaine : elle reprend d'où elle est quand le contenu change.
      setGhost(target);
      glide(target > week ? -spanOf(root) : spanOf(root));
      // La semaine peut ne jamais changer (navigation remplacée par une
      // autre) : la piste ne reste pas de travers.
      timer.current = window.setTimeout(() => {
        pending.current = null;
        settle();
      }, 600);
      onCommit(target);
    };
    const cancel = (e: PointerEvent) => {
      if (gesture?.id === e.pointerId) abort();
    };
    const click = (e: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.preventDefault();
      e.stopPropagation();
    };
    root.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    root.addEventListener("click", click, true);
    return () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(forget);
      root.style.transform = root.style.transition = "";
      root.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      root.removeEventListener("click", click, true);
    };
  }, [root, place, settle, glide]);

  // Une semaine ne se voisine pas elle-même, le temps d'un rendu.
  return { ghost: ghost === options.week ? null : ghost, go };
}
