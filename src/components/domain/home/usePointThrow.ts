import { useRef, useState, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { FLIGHT_STEP, flightOf, weekAt, type Spot } from "@/lib/pointFlight";

/** Les pieds dans le cadre des poses, en part de sa largeur et de sa hauteur (home-weeks.css). */
const FOOT = { x: 0.53, y: 0.072 };
/** En dessous, c'est un clic sur la barre que le Point cache, pas un glissé. */
const SLOP = 4;
/** L'élan se lit sur la fin du geste : une main qui s'arrête ne lance pas. */
const PUSH_MS = 80;

/** Le Point en main ou en vol : la semaine visée, et le sens où il regarde. */
export interface Held {
  over: number;
  to: "left" | "right";
}

interface Grip {
  pointer: number;
  /** Où sont les pieds du Point au repos, dans le graphique. */
  rest: Spot;
  /** Du doigt aux pieds du Point, pour qu'il ne saute pas dans la main. */
  hold: Spot;
  start: Spot;
  at: Spot;
  trail: (Spot & { t: number })[];
  moved: boolean;
}

/**
 * Attraper le Point et le poser, ou le lancer, sur une semaine. Le geste
 * s'ajoute aux barres et aux flèches, qui font la même chose au clavier.
 *
 * La position suit la main par `translate`, sans rendu React ; React ne sait
 * que la semaine visée.
 */
export function usePointThrow({ total, onCatch, onTap, onLand }: {
  total: number;
  /** La main se pose dessus : une course en cours s'arrête. */
  onCatch: () => void;
  /** Un simple clic : la semaine de la barre que le Point cachait. */
  onTap: (week: number) => void;
  /** Le Point est posé sur cette semaine, il n'a plus à y courir. */
  onLand: (week: number) => void;
}) {
  const [held, setHeld] = useState<Held | null>(null);
  const grip = useRef<Grip | null>(null);
  const flight = useRef<Animation | null>(null);

  const plotOf = (point: HTMLElement) => {
    const plot = point.parentElement as HTMLElement;
    return {
      box: plot.getBoundingClientRect(),
      tops: Array.from(plot.querySelectorAll<HTMLElement>(".zn-hweeks__bar"), (bar) => bar.offsetHeight),
    };
  };

  const aim = (over: number, to: Held["to"]) =>
    setHeld((h) => (h?.over === over && h.to === to ? h : { over, to }));

  const place = (point: HTMLElement, { rest, at }: Grip) => {
    point.style.translate = `${at.x - rest.x}px ${rest.y - at.y}px`;
  };

  /* La semaine change, le Point est déjà dessus : sa place de repos le rejoint
     sans transition, puis les transitions reviennent. */
  const land = (point: HTMLElement, week: number) => {
    flushSync(() => onLand(week));
    point.style.translate = "";
    void point.offsetWidth;
    grip.current = null;
    flight.current = null;
    setHeld(null);
  };

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const point = e.currentTarget;
    const { box } = plotOf(point);
    // Attrapé en pleine course ou en plein vol : il reste là où on l'a pris.
    const painted = point.getBoundingClientRect();
    flight.current?.cancel();
    flight.current = null;
    point.style.transition = "none";
    point.style.translate = "";
    const still = point.getBoundingClientRect();
    point.style.transition = "";

    const foot = { x: still.width * FOOT.x, y: still.height * FOOT.y };
    const rest = { x: still.left + foot.x - box.left, y: box.bottom - (still.bottom - foot.y) };
    const at = { x: rest.x + painted.left - still.left, y: rest.y - (painted.top - still.top) };
    const start = { x: e.clientX - box.left, y: box.bottom - e.clientY };
    grip.current = {
      pointer: e.pointerId,
      rest,
      hold: { x: at.x - start.x, y: at.y - start.y },
      start,
      at,
      trail: [{ ...at, t: e.timeStamp }],
      moved: false,
    };
    point.setPointerCapture(e.pointerId);
    onCatch();
    if (held || Math.hypot(at.x - rest.x, at.y - rest.y) > 1) {
      grip.current.moved = true;
      aim(weekAt(at.x, box.width, total), held?.to ?? "right");
      place(point, grip.current);
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const g = grip.current;
    if (g?.pointer !== e.pointerId) return;
    const point = e.currentTarget;
    const { box } = plotOf(point);
    const hand = { x: e.clientX - box.left, y: box.bottom - e.clientY };
    if (!g.moved && Math.hypot(hand.x - g.start.x, hand.y - g.start.y) < SLOP) return;
    g.moved = true;
    const at = {
      x: Math.min(box.width, Math.max(0, hand.x + g.hold.x)),
      y: Math.min(box.height, Math.max(0, hand.y + g.hold.y)),
    };
    const across = at.x - g.at.x;
    g.at = at;
    g.trail = [...g.trail.filter((p) => e.timeStamp - p.t <= PUSH_MS), { ...at, t: e.timeStamp }];
    place(point, g);
    aim(weekAt(at.x, box.width, total), across === 0 ? (held?.to ?? "right") : across > 0 ? "right" : "left");
  };

  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    const g = grip.current;
    if (g?.pointer !== e.pointerId) return;
    const point = e.currentTarget;
    const { box, tops } = plotOf(point);
    if (!g.moved) {
      grip.current = null;
      onTap(weekAt(g.start.x, box.width, total));
      return;
    }
    const recent = g.trail.filter((p) => e.timeStamp - p.t <= PUSH_MS);
    const seconds = recent.length > 1 ? (e.timeStamp - recent[0].t) / 1000 : 0;
    const push = seconds > 0
      ? { x: (g.at.x - recent[0].x) / seconds, y: (g.at.y - recent[0].y) / seconds }
      : { x: 0, y: 0 };
    const { path, week } = flightOf(g.at, push, box.width, tops);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      land(point, week);
      return;
    }
    grip.current = null;
    aim(week, path[path.length - 1].x >= g.at.x ? "right" : "left");
    const fly = point.animate(
      path.map((p) => ({ translate: `${p.x - g.rest.x}px ${g.rest.y - p.y}px` })),
      { duration: path.length * FLIGHT_STEP * 1000, fill: "forwards" },
    );
    flight.current = fly;
    fly.onfinish = () => {
      land(point, week);
      fly.cancel();
    };
  };

  /* Geste interrompu par le système : le Point revient à sa semaine. */
  const onPointerCancel = (e: PointerEvent<HTMLElement>) => {
    if (grip.current?.pointer !== e.pointerId) return;
    grip.current = null;
    e.currentTarget.style.translate = "";
    setHeld(null);
  };

  return { held, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel } };
}
