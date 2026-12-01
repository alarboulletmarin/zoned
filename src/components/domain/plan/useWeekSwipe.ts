import { useEffect, useLayoutEffect, useRef } from "react";
import { swipeAxis, swipeOffset, swipeTarget } from "@/lib/weekSwipe";

interface WeekSwipeOptions {
  week: number;
  total: number;
  /** Faux pendant un glisser de séance. */
  enabled: boolean;
  /** Une semaine validée, et le décalage où le contenu a été lâché. */
  onCommit: (week: number, offset: number) => void;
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

/**
 * Glisser la semaine au doigt. `touch-action: pan-y` (plan-page.css) laisse
 * le défilement vertical au navigateur : il reprend alors le pointeur
 * (`pointercancel`) et rien ne bouge. La souris n'est pas concernée.
 */
export function useWeekSwipe(root: HTMLElement | null, options: WeekSwipeOptions) {
  const latest = useRef(options);
  latest.current = options;

  // La semaine lâchée a fait place à la suivante : elle se lit à sa place,
  // avant que la transition ne la capture.
  useLayoutEffect(() => {
    if (root) root.style.transform = root.style.transition = "";
  }, [root, options.week]);

  useEffect(() => {
    if (!root) return;
    let gesture: {
      id: number;
      x: number;
      y: number;
      locked: boolean;
      samples: { x: number; t: number }[];
    } | null = null;
    let swallowClick = false;
    let rescue: number | undefined;
    let forget: number | undefined;

    const settle = () => {
      root.style.transition = "transform var(--dur-base) var(--ease-out)";
      root.style.transform = "";
    };
    const abort = () => {
      const moved = gesture?.locked;
      gesture = null;
      if (!moved) return;
      settle();
      forgetClick();
    };
    // Le clic d'un glissé suit le relâcher de près ; après, un clic est un tap.
    const forgetClick = () => {
      forget = window.setTimeout(() => (swallowClick = false), 300);
    };

    const down = (e: PointerEvent) => {
      swallowClick = false;
      // Un second doigt (pincer pour agrandir) rend la main.
      if (gesture) return abort();
      const { enabled } = latest.current;
      const target = e.target as Element;
      if (!enabled || e.pointerType !== "touch" || !e.isPrimary) return;
      if (target.closest(OWN_GESTURE) || scrollsSideways(target, root)) return;
      gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, locked: false, samples: [{ x: e.clientX, t: e.timeStamp }] };
    };
    const move = (e: PointerEvent) => {
      if (gesture?.id !== e.pointerId) return;
      if (!latest.current.enabled) return abort();
      const dx = e.clientX - gesture.x;
      if (!gesture.locked) {
        const axis = swipeAxis(dx, e.clientY - gesture.y);
        if (axis === "y") gesture = null;
        if (axis !== "x" || !gesture) return;
        gesture.locked = true;
        swallowClick = true;
        window.clearTimeout(rescue);
        window.clearTimeout(forget);
        root.style.transition = "";
      }
      gesture.samples.push({ x: e.clientX, t: e.timeStamp });
      while (gesture.samples.length > 2 && e.timeStamp - gesture.samples[0].t > 100) gesture.samples.shift();
      root.style.transform = `translateX(${swipeOffset(dx, latest.current.week, latest.current.total)}px)`;
    };
    const up = (e: PointerEvent) => {
      if (gesture?.id !== e.pointerId) return;
      const { x, locked, samples } = gesture;
      if (!locked) {
        gesture = null;
        return;
      }
      const { week, total, onCommit } = latest.current;
      const dx = e.clientX - x;
      // Mesurée jusqu'au relâcher : un doigt qui s'arrête n'a plus d'élan.
      const span = e.timeStamp - samples[0].t;
      const velocity = span > 0 ? (e.clientX - samples[0].x) / span : 0;
      const target = swipeTarget(dx, velocity, week, total);
      if (target === week) return abort();
      gesture = null;
      forgetClick();
      onCommit(target, dx);
      // Une transition remplacée par une autre peut ne jamais changer la
      // semaine : le contenu ne reste pas de travers.
      rescue = window.setTimeout(settle, 600);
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
      window.clearTimeout(rescue);
      window.clearTimeout(forget);
      root.style.transform = root.style.transition = "";
      root.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      root.removeEventListener("click", click, true);
    };
  }, [root]);
}
