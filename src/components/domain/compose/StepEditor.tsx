import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronUp, Copy, Minus, Plus, RefreshCw, Trash2 } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ChronoInput, chronoDigits, readChrono } from "@/components/ui/chrono-input";
import { Segmented } from "@/components/ui/segmented";
import { fmtD, fmtP, fmtT, pace, size, zone as zoneOf, RACES, type Step } from "@/lib/compose/phrase";
import { WORDS } from "@/lib/compose/words";
import type { Spot } from "@/lib/compose/tree";
import { useLanguage, usePickLang } from "@/lib/i18n-utils";
import { stepTarget } from "@/lib/sessionFacts";
import { ZONE_META, type RacePace, type ZoneNumber, type ZoneRange } from "@/types";

export type StepAction = "duplicate" | "repeat" | "unroll" | "up" | "down" | "delete";

type Edit = (change: (spot: Spot) => void) => void;

interface Props {
  id: string;
  spot: Spot;
  zones?: ZoneRange[];
  vma: number;
  onEdit: Edit;
  onAct: (action: StepAction) => void;
}

const ZONES = [1, 2, 3, 4, 5, 6] as const;
const RACE_IDS = Object.keys(RACES) as RacePace[];
const blurOnEnter = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } };

/** Les mots du créateur, dans leur groupe de clés. */
export function useWords() {
  const { t } = useTranslation(["calculators", "session", "common"]);
  return { t, c: (key: string, options?: Record<string, unknown>) => t(`calculators:workoutBuilder.compose.${key}`, options ?? {}) as string };
}

/** Un nombre qui n'est écrit qu'en quittant le champ : l'effacer pour le retaper ne casse rien. */
function NumberField({ value, min, max, unit, label, onCommit }: { value: number; min: number; max: number; unit?: string; label: string; onCommit: (n: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = () => {
    const n = Math.round(Number(draft));
    if (!draft.trim() || !Number.isFinite(n) || n < min) return setDraft(String(value));
    const next = Math.min(max, n);
    setDraft(String(next));
    if (next !== value) onCommit(next);
  };
  return (
    <span className="zn-numfield">
      <input type="number" inputMode="numeric" autoComplete="off" className="zn-numfield__input" aria-label={label} value={draft} min={min} max={max}
        onFocus={(e) => e.currentTarget.select()} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={blurOnEnter} />
      {unit && <span className="zn-numfield__unit">{unit}</span>}
    </span>
  );
}

/** Un temps, au masque du chronomètre de l'app, écrit lui aussi en quittant le champ. */
function TimeField({ value, format, min, label, onCommit }: { value: number; format: "ms" | "hms"; min: number; label: string; onCommit: (n: number) => void }) {
  const [draft, setDraft] = useState(() => chronoDigits(format, value));
  useEffect(() => setDraft(chronoDigits(format, value)), [format, value]);
  const commit = () => {
    const n = readChrono(format, draft);
    if (n === undefined || n < min) return setDraft(chronoDigits(format, value));
    setDraft(chronoDigits(format, n));
    if (n !== value) onCommit(n);
  };
  return (
    <span className="zn-numfield">
      <ChronoInput format={format} digits={draft} onDigitsChange={setDraft} keepOnBlur aria-label={label} onFocus={(e) => e.currentTarget.select()} onBlur={commit} onKeyDown={blurOnEnter} className="zn-numfield__input zn-numfield__input--chrono" />
    </span>
  );
}

function Recalls<T extends string | number>({ values, current, label, onPick }: { values: readonly T[]; current: T; label: (n: T) => string; onPick: (n: T) => void }) {
  return (
    <div className="zn-actlog__recalls">
      {values.map((v) => (
        <button key={v} type="button" className="zn-actlog__recall" data-selected={v === current} aria-pressed={v === current} onClick={() => onPick(v)}>{label(v)}</button>
      ))}
    </div>
  );
}

/** Moins, la valeur à taper, plus. Le pas suit la grandeur. */
function Stepper({ value, min, max, step = 1, label, onStep, children }: { value: number; min: number; max: number; step?: number; label: string; onStep: (n: number) => void; children: ReactNode }) {
  const { c } = useWords();
  return (
    <span className="zn-compose-stepper" role="group" aria-label={label}>
      <Button variant="ghost" size="icon" aria-label={c("less", { label })} disabled={value <= min} onClick={() => onStep(Math.max(min, Math.ceil(value / step - 1) * step))}><Minus /></Button>
      {children}
      <Button variant="ghost" size="icon" aria-label={c("more", { label })} disabled={value >= max} onClick={() => onStep(Math.min(max, Math.floor(value / step + 1) * step))}><Plus /></Button>
    </span>
  );
}

/** Le nombre de répétitions se règle dans la ligne même : rien à ouvrir. */
export function CountField({ value, label, onChange }: { value: number; label: string; onChange: (n: number) => void }) {
  return (
    <Stepper value={value} min={1} max={99} label={label} onStep={onChange}>
      <NumberField value={value} min={1} max={99} unit="×" label={label} onCommit={onChange} />
    </Stepper>
  );
}

/** Les réglages d'un bloc, dépliés sous sa ligne, dans la liste. */
export function StepEditor({ id, spot, zones, vma, onEdit, onAct }: Props) {
  const { t, c } = useWords();
  const x = spot.node;
  // La seule récupération d'une boucle n'a ni rang ni voisine.
  const alone = spot.between && spot.list.length === 1;
  return (
    <div id={id} className="zn-compose-edit" role="group" aria-label={c("settings")}>
      {x.k === "s" && <StepFields step={x} inLoop={spot.parent !== null} zones={zones} vma={vma} onEdit={onEdit} />}
      <div className="zn-cluster">
        {!alone && <Button variant="outline" size="sm" onClick={() => onAct("duplicate")}><Copy />{c("duplicate")}</Button>}
        {!spot.between && (x.k === "r"
          ? <Button variant="outline" size="sm" onClick={() => onAct("unroll")}>{c("unroll")}</Button>
          : <Button variant="outline" size="sm" onClick={() => onAct("repeat")}><RefreshCw />{c("repeat")}</Button>)}
        {!alone && (
          <>
            <Button variant="outline" size="icon" data-act="up" aria-label={c("up")} disabled={spot.index === 0} onClick={() => onAct("up")}><ChevronUp /></Button>
            <Button variant="outline" size="icon" data-act="down" aria-label={c("down")} disabled={spot.index === spot.list.length - 1} onClick={() => onAct("down")}><ChevronDown /></Button>
          </>
        )}
        <Button variant="outline-primary" size="sm" onClick={() => onAct("delete")}><Trash2 />{t("calculators:workoutBuilder.delete")}</Button>
      </div>
    </div>
  );
}

function StepFields({ step, inLoop, zones, vma, onEdit }: { step: Step; inLoop: boolean; zones?: ZoneRange[]; vma: number; onEdit: Edit }) {
  const { c } = useWords();
  const lang = useLanguage();
  const pickLang = usePickLang();
  const set = (change: (s: Step) => void) => onEdit(({ node }) => { if (node.k === "s") change(node); });
  const [kind, value] = [step.q[0], step.q[1] ?? 0];
  const mode = step.walk ? "w" : step.tg[0] === "n" ? "z" : step.tg[0];
  const [note, setNote] = useState(step.note);
  useEffect(() => setNote(step.note), [step.note]);

  const switchKind = (next: "t" | "d" | "l") => set((s) => {
    const z = size(s, vma);
    if (next === "l") s.q = ["l"];
    else if (next === "t") s.q = ["t", z.t < 60 ? Math.max(5, Math.round(z.t / 5) * 5) : z.t < 600 ? Math.round(z.t / 15) * 15 : Math.round(z.t / 60) * 60];
    else s.q = ["d", z.d < 1000 ? Math.max(50, Math.round(z.d / 50) * 50) : Math.round(z.d / 100) * 100];
  });
  const switchMode = (next: "z" | "p" | "v" | "r" | "w") => set((s) => {
    const p = pace(s, vma);
    const z = zoneOf(s, vma);
    s.walk = next === "w";
    s.tg = next === "w" ? ["z", 1] : next === "z" ? ["z", z] : next === "p" ? ["p", Math.round(p / 5) * 5]
      : next === "v" ? ["v", Math.round((360000 / p) / vma)] : ["r", z > 4 ? "5k" : z > 3 ? "10k" : "marathon"];
  });
  const times = step.rec ? [30, 45, 60, 90, 120, 180] : inLoop ? [30, 60, 120, 180, 300, 600] : [600, 900, 1200, 1800, 2700, 3600];
  const dists = step.rec ? [100, 200, 400] : inLoop ? [200, 300, 400, 500, 800, 1000, 2000] : [1000, 2000, 3000, 5000, 10000];
  const by = kind === "t" ? (value < 60 ? 5 : value < 180 ? 15 : value < 600 ? 30 : value < 3600 ? 60 : 300) : value < 1000 ? 50 : value < 5000 ? 100 : 500;

  return (
    <>
      <div className="zn-params__row" role="group" aria-label={c("ends")}>
        <div className="zn-compose-line">
          <Segmented label={c("ends")} value={kind} onChange={switchKind} options={[{ value: "t", label: c("time") }, { value: "d", label: c("distance") }, { value: "l", label: c("lap") }]} />
          {kind !== "l" && (
            <Stepper value={value} min={kind === "t" ? 5 : 50} max={kind === "t" ? 35999 : 60000} step={by} label={c(kind === "t" ? "duration" : "distance")} onStep={(v) => set((s) => { s.q = [kind, v]; })}>
              {kind === "t"
                ? <TimeField format="hms" value={value} min={5} label={c("duration")} onCommit={(v) => set((s) => { s.q = ["t", v]; })} />
                : <NumberField value={value} min={30} max={60000} unit="m" label={c("metres")} onCommit={(v) => set((s) => { s.q = ["d", v]; })} />}
            </Stepper>
          )}
        </div>
        {kind === "l"
          ? <p className="zn-params__hint">{c("lapHint")}</p>
          : <Recalls values={kind === "t" ? times : dists} current={value} label={kind === "t" ? fmtT : (m) => fmtD(m, lang)} onPick={(v) => set((s) => { s.q = [kind, v]; })} />}
      </div>

      <div className="zn-params__row" role="group" aria-label={c("intensity")}>
        <Segmented label={c("intensity")} value={mode} onChange={switchMode}
          options={[{ value: "z", label: c("zone") }, { value: "p", label: c("pace") }, { value: "v", label: c("vma") }, { value: "r", label: c("race") }, { value: "w", label: c("walk") }]} />
        {mode === "z" && (
          <div className="zn-compose-zones" role="group" aria-label={c("zone")}>
            {ZONES.map((z) => {
              const target = stepTarget(`Z${z}`, zones, { paces: true });
              // Une plage (Z1-Z2) allume ses deux bornes ; en toucher une la remplace.
              const on = step.tg[0] === "z" && z <= step.tg[1] && z >= (step.tg[2] ?? step.tg[1]);
              return (
                <button key={z} type="button" aria-pressed={on} className="zn-chip zn-lib__zonechip" onClick={() => set((s) => { s.tg = ["z", z]; })}>
                  <span className="zn-zone-swatch" aria-hidden="true"><span data-zone={z} /></span>
                  <b className="zn-lib__zonecode">Z{z}</b>
                  <span>{pickLang(ZONE_META[z as ZoneNumber], "label")}{target && <small className="zn-plist__target">{target}</small>}</span>
                </button>
              );
            })}
          </div>
        )}
        {step.tg[0] === "p" && (
          <div className="zn-params__head">
            <p className="zn-params__label">{c("pacePerKm")}</p>
            <Stepper value={step.tg[1]} min={120} max={900} step={5} label={c("pacePerKm")} onStep={(v) => set((s) => { s.tg = ["p", v]; })}>
              <TimeField format="ms" value={step.tg[1]} min={120} label={c("pacePerKm")} onCommit={(v) => set((s) => { s.tg = ["p", Math.min(900, v)]; })} />
            </Stepper>
          </div>
        )}
        {step.tg[0] === "v" && (
          <div className="zn-params__head">
            <p className="zn-params__label">{c("vmaShare")}{zones && <span className="zn-params__context">{c("vmaPace", { pace: fmtP(pace(step, vma)) })}</span>}</p>
            <Stepper value={step.tg[1]} min={40} max={140} label={c("vmaShare")} onStep={(v) => set((s) => { s.tg = ["v", v]; })}>
              <NumberField value={step.tg[1]} min={40} max={140} unit="%" label={c("vmaShare")} onCommit={(v) => set((s) => { s.tg = ["v", v]; })} />
            </Stepper>
          </div>
        )}
        {step.tg[0] === "r" && <Recalls values={RACE_IDS} current={step.tg[1]} label={(id) => WORDS[lang].races[id]} onPick={(id) => set((s) => { s.tg = ["r", id]; })} />}
        <input className="zn-contrib-input" aria-label={c("cue")} maxLength={60} placeholder={c("cuePlaceholder")} value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={blurOnEnter}
          onBlur={() => { const v = note.replace(/[()]/g, "").trim(); if (v !== step.note) set((s) => { s.note = v; }); }} />
      </div>
    </>
  );
}
