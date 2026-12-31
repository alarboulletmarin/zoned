import { useRef, type PointerEvent, type ReactNode } from "react";
import { ChevronDown, Menu, Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ZoneChip } from "@/components/domain/session/ZoneChip";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import { fmtP, fmtQ, pace, type Item, type Step } from "@/lib/compose/phrase";
import { phasesOf, stepName, stepsSeconds, toSegment } from "@/lib/compose/template";
import { closingRest, spotAt, toggleClosingRest, type Spot } from "@/lib/compose/tree";
import { useLanguage } from "@/lib/i18n-utils";
import { stepTarget } from "@/lib/sessionFacts";
import type { WorkoutPhaseKey, ZoneRange } from "@/types";
import { CountField, StepEditor, useWords, type StepAction } from "./StepEditor";

const PHASES = ["warmup", "main", "cooldown"] as const satisfies readonly WorkoutPhaseKey[];

interface Props {
  tree: Item[];
  selected: string | null;
  isLit: (path: string) => boolean;
  zones?: ZoneRange[];
  vma: number;
  onPick: (path: string) => void;
  onEdit: (path: string, change: (spot: Spot) => void) => void;
  onAct: (action: StepAction) => void;
  onMove: (path: string, to: number) => void;
  onAddInside: (path: string) => void;
}

/**
 * La liste de la page de séance (`zn-plist`), rendue modifiable : toucher une
 * ligne déplie ses réglages dessous, le nombre de répétitions se règle dans la
 * ligne, la poignée la déplace dans sa liste. Les flèches des réglages font la
 * même chose sans glisser (WCAG 2.5.7).
 */
export function StepList({ tree, selected, isLit, zones, vma, onPick, onEdit, onAct, onMove, onAddInside }: Props) {
  const { t, c } = useWords();
  const lang = useLanguage();
  const phases = phasesOf(tree, vma);
  const drag = useRowDrag(onMove, onPick);

  const grip = (path: string) => (
    <span className="zn-compose-grip" aria-hidden="true" onPointerDown={(e) => drag(e, path)}><Menu size={18} /></span>
  );
  const editor = (path: string) => {
    const spot = selected === path ? spotAt(tree, path) : null;
    return spot && <StepEditor id={`edit-${path}`} spot={spot} zones={zones} vma={vma} onEdit={(change) => onEdit(path, change)} onAct={onAct} />;
  };
  const opens = (path: string) => ({ "aria-expanded": selected === path, "aria-controls": selected === path ? `edit-${path}` : undefined, "data-path": path, onClick: () => onPick(path) });

  const row = (s: Step, path: string, { movable = true, between = false } = {}) => {
    const { zone } = toSegment(s, vma, between);
    const target = s.walk || s.tg[0] === "p" ? null
      : s.tg[0] === "z" ? stepTarget(zone, zones, { paces: true })
      : s.tg[0] !== "n" && zones ? `${fmtP(pace(s, vma))} /km` : null;
    return (
      <div key={path} data-row={path} data-open={selected === path || undefined}>
        <div className="zn-compose-row">
          <button type="button" className="zn-plist__step" data-recovery={s.rec || undefined} data-lit={isLit(path) || undefined} {...opens(path)}>
            <ZoneChip zone={zone} />
            <span className="zn-plist__label">
              <span className="zn-plist__name">{stepName(s, vma, between, lang)}</span>
              {target && <span className="zn-plist__target">{target}</span>}
            </span>
            <span className="zn-plist__size">{fmtQ(s.q, lang)}</span>
          </button>
          {movable ? grip(path) : <span className="zn-compose-grip" aria-hidden="true" />}
        </div>
        {editor(path)}
      </div>
    );
  };

  const item = (x: Item, path: string, between = false): ReactNode => {
    if (x.k === "s") return row(x, path, { between });
    const unit = x.unit ?? (x.b.some((e) => e.k === "r") ? "sets" : "reps");
    const closing = closingRest(x);
    const body = x.b.slice(0, x.b.length - closing.length);
    return (
      <div key={path} className="zn-plist__repeat" data-row={path}>
        <div className="zn-compose-row">
          <div className="zn-compose-count">
            <CountField value={x.n} label={c(`count.${unit}`)} onChange={(n) => onEdit(path, ({ node }) => { if (node.k === "r") node.n = n; })} />
            <button type="button" className="zn-plist__counter" aria-label={c("moreActions", { name: t(`session:page.repeatName.${unit}`, { count: x.n }) })} {...opens(path)}>
              <span className="zn-plist__unit">{t(`session:page.counterLabel.${unit}`, { count: x.n })}</span>
              <ChevronDown size={16} />
            </button>
          </div>
          {grip(path)}
        </div>
        {editor(path)}
        <div>{body.map((e, i) => item(e, `${path}.b.${i}`))}</div>
        <Button variant="link" size="sm" className="zn-compose-inside" onClick={() => onAddInside(path)}><Plus size={14} />{c("inside")}</Button>
        {(closing.length > 0 || x.r) && (
          <>
            <span className="zn-plist__between">{closing.length ? c(`after.${unit}`) : t(`session:structure.between.${unit}`)}</span>
            {closing.length
              ? closing.map((e, i) => (e.k === "s" ? row(e, `${path}.b.${body.length + i}`, { movable: false }) : item(e, `${path}.b.${body.length + i}`)))
              : x.r!.map((e, i) => (e.k === "s" ? row(e, `${path}.r.${i}`, { movable: x.r!.length > 1, between: true }) : item(e, `${path}.r.${i}`, true)))}
            <label className="zn-compose-last">
              <Switch checked={closing.length > 0} onCheckedChange={() => onEdit(path, ({ node }) => { if (node.k === "r") toggleClosingRest(node); })} />
              {c("restLast")}
            </label>
          </>
        )}
      </div>
    );
  };

  let at = 0;
  return (
    <ol className="zn-plist">
      {PHASES.filter((p) => phases[p].length > 0).map((phase) => {
        const items = phases[phase];
        const from = at;
        at += items.length;
        return (
          <li key={phase} className="zn-plist__phase">
            <div className="zn-plist__head">
              <h2 className="zn-plist__title">{t(`session:structure.${phase}`)}</h2>
              {!(items.length === 1 && items[0].k === "s") && <span className="zn-plist__dur">{formatDurationMinutes(stepsSeconds(items, vma) / 60)}</span>}
            </div>
            <div>{items.map((x, i) => item(x, String(from + i)))}</div>
          </li>
        );
      })}
    </ol>
  );
}

/** Glisser au sein d'une même liste, à la souris comme au doigt. */
function useRowDrag(onMove: (path: string, to: number) => void, onPick: (path: string) => void) {
  const busy = useRef(false);
  return (e: PointerEvent, path: string) => {
    if (busy.current || e.button !== 0) return;
    e.preventDefault();
    busy.current = true;
    const root = (e.currentTarget as HTMLElement).closest(".zn-plist")!;
    const level = path.replace(/\d+$/, "");
    const rows = [...root.querySelectorAll<HTMLElement>("[data-row]")].filter((el) => /^\d+$/.test(el.dataset.row!.slice(level.length)) && el.dataset.row!.startsWith(level));
    const from = rows.findIndex((el) => el.dataset.row === path);
    const rects = rows.map((el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; });
    const el = rows[from];
    const start = e.clientY + scrollY;
    let to = from;
    el.dataset.dragging = "true";
    const move = (ev: globalThis.PointerEvent) => {
      const dy = ev.clientY + scrollY - start;
      const top = rects[from].top + dy;
      to = from;
      rects.forEach((r, i) => {
        const mid = r.top + r.h / 2;
        if (i < from && top < mid) to = Math.min(to, i);
        if (i > from && top + rects[from].h > mid) to = Math.max(to, i);
      });
      rows.forEach((other, i) => {
        other.style.transform = other === el ? `translateY(${dy}px)` : i >= to && i < from ? `translateY(${rects[from].h}px)` : i <= to && i > from ? `translateY(${-rects[from].h}px)` : "";
      });
      if (ev.clientY > innerHeight - 90) scrollBy(0, 8);
      else if (ev.clientY < 220) scrollBy(0, -8);
    };
    const end = (ev: globalThis.PointerEvent) => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", end);
      removeEventListener("pointercancel", end);
      rows.forEach((other) => { other.style.transform = ""; });
      delete el.dataset.dragging;
      busy.current = false;
      if (ev.type !== "pointerup") return;
      if (to !== from) onMove(path, Number(rows[to].dataset.row!.slice(level.length)));
      else if (Math.abs(ev.clientY + scrollY - start) < 5) onPick(path);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
  };
}
