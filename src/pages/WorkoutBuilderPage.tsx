import { useCallback, useEffect, useMemo, useRef, useState, type ClipboardEvent, type CSSProperties } from "react";
import { useLocation, useNavigate, useParams, useSearchParams, type Location } from "react-router-dom";
import { ArrowLeft, Check, Plus, Redo2, Share, Undo2, X } from "@/components/icons";
import { CategoryIcon } from "@/components/domain/CategoryIcon";
import { OtherSport } from "@/components/domain/compose/OtherSport";
import { Shelf } from "@/components/domain/compose/Shelf";
import { WorkoutTextFields } from "@/components/domain/compose/WorkoutTextFields";
import { useWords, type StepAction } from "@/components/domain/compose/StepEditor";
import { StepList } from "@/components/domain/compose/StepList";
import { useAutosave } from "@/components/domain/compose/useAutosave";
import { ZonePersonalizationCTA } from "@/components/domain/ZonePersonalizationCTA";
import { PageLine } from "@/components/layout/PageLine";
import { SEOHead } from "@/components/seo";
import { ShareDialog } from "@/components/share/ShareDialog";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/page-loader";
import { toast } from "@/components/ui/toast";
import { ZoneBar, toZoneBarBlocks } from "@/components/visualization/ZoneBar";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import { getWorkoutById } from "@/data/workouts";
import { useUndoRedo } from "@/hooks/useUndoRedo";
import { loadLexicons } from "@/lib/compose/lexicon";
import type { Lexicon } from "@/lib/compose/lexicon/types";
import { fmtQ, parse, write, zone, type Item, type Loop } from "@/lib/compose/phrase";
import { FALLBACK_VMA, editorDetails, fromTemplate, phasesOf, stepName, stepsSeconds, toTemplate } from "@/lib/compose/template";
import { closingRest, copy, easyMinute, isUnder, leaves, merge, removeAt, runOrder, spotAt, type Spot } from "@/lib/compose/tree";
import type { WorkoutDetails } from "@/lib/customWorkout";
import { createCustomWorkoutId, getCustomWorkout, getCustomWorkouts } from "@/lib/customWorkoutStorage";
import { AppFailure } from "@/lib/failure";
import { useLanguage } from "@/lib/i18n-utils";
import { peakOf } from "@/lib/sessionFacts";
import { createAdjustedCopy } from "@/lib/workoutAdjust";
import { getStructuredWorkoutDurationMinutes } from "@/lib/workoutStructure";
import { isRunningWorkout } from "@/lib/workoutTemplate";
import { getWorkoutDiscipline } from "@/types";
import { calculateAllZones, loadUserZonePrefs } from "@/lib/zones";
import type { WorkoutCategory, WorkoutTemplate } from "@/types";

/** La semaine et le jour où poser la séance, quand on vient d'une semaine. */
interface PlaceOnWeek { weekId: string; day: number }
export const placeOnOf = (location: Location) => (location.state as { placeOn?: PlaceOnWeek } | null)?.placeOn ?? null;

interface Draft { text: string; tree: Item[]; details: WorkoutDetails }

const EXAMPLES = ["intervals", "easy", "short", "threshold"] as const;
const BLOCKS: { key: string; category: WorkoutCategory }[] = [
  { key: "easy", category: "endurance" },
  { key: "intervals", category: "vma_intervals" },
  { key: "threshold", category: "threshold" },
  { key: "tempo", category: "tempo" },
  { key: "hills", category: "hills" },
  { key: "strides", category: "fartlek" },
];
const calm = (minutes: number): Item => ({ k: "s", q: ["t", minutes * 60], tg: ["z", 1], rec: false, walk: false, hill: false, note: "" });

export function WorkoutBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const { key } = useLocation();
  // Relire la séance enregistrée quand une autre fenêtre l'a changée.
  const [version, setVersion] = useState(0);
  return <Gate key={`${key}-${version}`} id={id ?? null} from={params.get("from")} onReload={() => setVersion((v) => v + 1)} />;
}

/** Une séance à soi, la copie d'une séance du catalogue (`?from=`), ou une page blanche. */
function Gate({ id, from, onReload }: { id: string | null; from: string | null; onReload: () => void }) {
  const [stored] = useState(() => (id ? getCustomWorkout(id) : undefined));
  const [base, setBase] = useState<WorkoutTemplate | null | undefined>(() => stored ?? (from ? undefined : null));
  useEffect(() => {
    if (base !== undefined || !from) return;
    let gone = false;
    getWorkoutById(from)
      .then((w) => { if (!gone) setBase(w && isRunningWorkout(w) ? createAdjustedCopy(w, id ?? undefined) : null); })
      // Hors ligne et jamais chargée : une page blanche, avec la raison.
      .catch((err) => { if (!gone) { toast.failure(t("common:failure.offline"), err); setBase(null); } });
    return () => { gone = true; };
  }, [base, from, id]);
  const { t } = useWords();

  if (base === undefined) return <PageLoader />;
  if (base && getWorkoutDiscipline(base) !== "running") return <OtherSport workout={base} stored={stored !== undefined} />;
  return <Editor id={id} base={base ?? undefined} stored={stored ?? null} onReload={onReload} />;
}

function Editor({ id, base, stored, onReload }: { id: string | null; base?: WorkoutTemplate; stored: WorkoutTemplate | null; onReload: () => void }) {
  const { t, c } = useWords();
  const lang = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const placeOn = placeOnOf(location);
  const workoutId = useRef(id ?? createCustomWorkoutId()).current;

  const [prefs, setPrefs] = useState(loadUserZonePrefs);
  const vma = prefs?.vma ?? FALLBACK_VMA;
  const zones = useMemo(() => (prefs ? calculateAllZones(prefs) : undefined), [prefs]);

  const [seed] = useState<Draft>(() => {
    const tree = base ? fromTemplate(base) : [];
    return { tree, text: write(tree, lang), details: editorDetails(base, vma) };
  });
  const { present: draft, set, replace, undo, redo, canUndo, canRedo } = useUndoRedo<Draft>(seed, { capacity: 60 });
  const { tree } = draft;
  const composing = tree.length > 0;
  const [bad, setBad] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [sharing, setSharing] = useState(false);
  const [spoken, setSpoken] = useState("");

  const workout = useMemo(
    () => ({ ...toTemplate(tree, { base, details: draft.details === seed.details ? undefined : draft.details, vma }), id: workoutId }),
    [tree, draft.details, base, seed.details, workoutId, vma],
  );
  const blocks = useMemo(() => toZoneBarBlocks(workout), [workout]);
  const order = useMemo(() => runOrder(tree), [tree]);
  const phases = useMemo(() => phasesOf(tree, vma), [tree, vma]);
  const minutes = getStructuredWorkoutDurationMinutes(workout);
  const peak = composing ? peakOf(workout) : null;
  const lit = useMemo(() => new Set(order.flatMap((path, i) => (hovered !== null ? (i === hovered ? [i] : []) : selected && isUnder(path, selected) ? [i] : []))), [order, selected, hovered]);

  // Ouvrir une séance ne la réécrit pas : seule une modification le fait.
  const touched = tree !== seed.tree || draft.details !== seed.details;
  const { save, trouble, resolve, discard } = useAutosave(workout, { stored, composing, touched });

  // ── la phrase ──
  const field = useRef<HTMLTextAreaElement>(null);
  const lastKey = useRef(0);
  const [lexicons, setLexicons] = useState<Lexicon[] | null>(null);
  /** La séance telle qu'elle était avant de reprendre la phrase, et ce qu'on relit de sa phrase. */
  const origin = useRef<{ tree: Item[]; was: Item[]; last: Item[] } | null>(null);
  const type = useCallback((text: string, words = lexicons) => {
    if (!words) return replace((p) => ({ ...p, text })); // relue dès que les mots sont là
    if (origin.current?.last !== tree) origin.current = { tree, was: parse(write(tree, lang), lang, words).tree, last: tree };
    const read = parse(text, lang, words);
    const next = merge(origin.current.tree, origin.current.was, read.tree);
    origin.current.last = next;
    const change = (p: Draft) => ({ ...p, text, tree: next });
    if (Date.now() - lastKey.current > 900) set(change); else replace(change);
    lastKey.current = Date.now();
    setSelected(null);
    setBad(read.bad);
  }, [lexicons, tree, lang, set, replace]);
  const [readLang, setReadLang] = useState(lang);
  useEffect(() => {
    let gone = false;
    void loadLexicons(lang).then((list) => {
      if (gone) return;
      if (!list.length) toast.failure(c("phraseUnavailable"), new AppFailure("offline"));
      setLexicons(list);
    });
    return () => { gone = true; };
    // `c` change à chaque rendu ; seule la langue compte.
  }, [lang]);
  useEffect(() => {
    // Tapé avant que les mots n'arrivent.
    if (lexicons && draft.text.trim() && !tree.length) type(draft.text, lexicons);
  }, [lexicons]);
  useEffect(() => {
    if (readLang === lang) return;
    setReadLang(lang);
    setBad([]);
    if (tree.length) replace((p) => ({ ...p, text: write(p.tree, lang) }));
  }, [lang, readLang, tree.length, replace]);

  const [saidBad, setSaidBad] = useState<string[]>([]);
  useEffect(() => { const timer = setTimeout(() => setSaidBad(bad), bad.length ? 700 : 0); return () => clearTimeout(timer); }, [bad]);
  useEffect(() => {
    const el = field.current;
    if (!el) return;
    const fit = () => { el.style.height = "auto"; el.style.height = `${el.scrollHeight + 2}px`; };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [draft.text, composing]);

  const paste = (e: ClipboardEvent) => {
    const link = /workout\/shared\?d=([\w-]+)/.exec(e.clipboardData.getData("text"));
    if (link) { e.preventDefault(); navigate(`/workout/shared?d=${link[1]}`); }
  };
  const clear = () => {
    origin.current = null;
    set((p) => ({ ...p, text: "", tree: [] }));
    setBad([]);
    setSelected(null);
    field.current?.focus();
  };
  const back = (step: () => void) => { step(); setBad([]); setSelected(null); };

  // ── les blocs ──
  const edit = useCallback((change: (tree: Item[]) => void) => {
    const next = copy(tree);
    change(next);
    set((p) => ({ ...p, tree: next, text: write(next, lang) }));
    setBad([]);
  }, [tree, set, lang]);
  const editAt = (path: string, change: (spot: Spot) => void) => edit((x) => { const s = spotAt(x, path); if (s) change(s); });
  const spot = spotAt(tree, selected);

  const list = useRef<HTMLDivElement>(null);
  /** Où poser le focus une fois la liste redessinée. */
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    if (selected === null) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      setSelected(null);
      list.current?.querySelector<HTMLElement>(`[data-path="${selected}"]`)?.focus();
    };
    addEventListener("keydown", close);
    list.current?.querySelector(`[data-path="${selected}"]`)?.scrollIntoView({ block: "nearest" });
    return () => removeEventListener("keydown", close);
  }, [selected]);
  useEffect(() => {
    if (!focusNext.current) return;
    list.current?.querySelector<HTMLElement>(focusNext.current)?.focus({ preventScroll: true });
    focusNext.current = null;
  }, [tree, selected]);
  const row = (path: string) => `[data-path="${path}"]`;

  const move = (path: string, to: number, by?: "up" | "down") => {
    const at = spotAt(tree, path);
    if (!at || to < 0 || to >= at.list.length) return;
    editAt(path, (s) => { s.list.splice(to, 0, ...s.list.splice(s.index, 1)); });
    setSelected(selected === path ? at.base + to : null);
    const editor = `[id="edit-${at.base + to}"]`;
    focusNext.current = by ? `${editor} [data-act="${by}"]:not(:disabled), ${editor} [data-act="${by === "up" ? "down" : "up"}"]:not(:disabled)` : row(at.base + to);
    setSpoken(c("moved", { name: nameOf(at.node, at.between), n: to + 1, total: at.list.length }));
  };
  const act = (action: StepAction) => {
    if (!spot || selected === null) return;
    if (action === "up" || action === "down") return move(selected, spot.index + (action === "up" ? -1 : 1), action);
    if (action === "duplicate") {
      editAt(selected, (s) => { s.list.splice(s.index + 1, 0, copy(s.node)); });
      focusNext.current = row(spot.base + (spot.index + 1));
      return setSelected(spot.base + (spot.index + 1));
    }
    if (action === "repeat") {
      focusNext.current = row(selected);
      return editAt(selected, (s) => {
        if (s.node.k !== "s") return;
        const { ph, ...body } = { ...copy(s.node), rec: false };
        if (body.tg[0] === "z" && body.tg[1] === 1 && !body.walk) body.tg = ["z", 5];
        s.list[s.index] = { k: "r", n: 4, b: [body], r: [easyMinute()], ...(ph ? { ph } : {}) };
      });
    }
    setSelected(null);
    if (action === "unroll") {
      focusNext.current = row(selected);
      return editAt(selected, (s) => { const { ph } = s.node; s.list.splice(s.index, 1, ...(s.node as Loop).b.map((x) => (ph ? { ...x, ph } : x))); });
    }
    edit((x) => removeAt(x, selected));
    focusNext.current = `${row(spot.base + spot.index)}, ${row(spot.base + (spot.index - 1))}`;
    toast.success(c("deleted"), { action: { label: c("undo"), onClick: () => back(undo) } });
  };
  const insert = (node: Item | undefined, index: number) => {
    if (!node) return;
    edit((x) => { x.splice(index, 0, node); });
    focusNext.current = row(String(index));
    setSelected(String(index));
  };
  const addInside = (path: string) => {
    const at = spotAt(tree, path)?.node;
    if (at?.k !== "r") return;
    const n = at.b.length - closingRest(at).length;
    editAt(path, ({ node }) => { if (node.k === "r") node.b.splice(n, 0, copy(node.b[n - 1])); });
    focusNext.current = row(`${path}.b.${n}`);
    setSelected(`${path}.b.${n}`);
  };
  const nameOf = (x: Item, between: boolean) => (x.k === "s"
    ? stepName(x, vma, between, lang)
    : t(`session:page.repeatName.${x.unit ?? (x.b.some((e) => e.k === "r") ? "sets" : "reps")}`, { count: x.n }));

  // ── sortir ──
  const finish = () => {
    if (!save({ always: true })) return window.scrollTo({ top: 0 });
    if (placeOn) navigate(`/weeks/${placeOn.weekId}`, { state: { placeWorkoutId: workoutId, day: placeOn.day } });
    else navigate(`/workout/${workoutId}`);
  };
  // La séance s'enregistre en quittant l'écran, d'où qu'on parte.
  const toList = () => navigate("/workout/builder", { state: location.state });

  const steps = leaves(tree);
  const cold = composing && zone(steps[0], vma) >= 3 && steps.some((s) => zone(s, vma) > 3);
  const focus = hovered !== null ? order[hovered] : selected;
  const read = focus ? spotAt(tree, focus) : null;

  const actions = (
    <div className="zn-session__actions">
      <Button size="lg" onClick={finish}><Check />{c(placeOn ? "place" : "finish")}</Button>
      <Button variant="outline" size="icon" aria-label={c("undo")} title={c("undo")} disabled={!canUndo} onClick={() => back(undo)}><Undo2 /></Button>
      <Button variant="outline" size="icon" aria-label={c("redo")} title={c("redo")} disabled={!canRedo} onClick={() => back(redo)}><Redo2 /></Button>
      <Button variant="outline" size="icon" aria-label={t("common:share.trigger")} title={t("common:share.trigger")} onClick={() => setSharing(true)}><Share /></Button>
    </div>
  );
  const readout = !read ? [t("session:page.readAll"), formatDurationMinutes(minutes)]
    : [nameOf(read.node, read.between), read.node.k === "s" ? fmtQ(read.node.q, lang) : formatDurationMinutes(stepsSeconds([read.node], vma) / 60)];

  return (
    <>
      <SEOHead noindex title={t("calculators:workoutBuilder.builderTitle")} canonical="/workout/builder" />
      <div className={composing ? "zn-session zn-session--run zn-compose" : "zn-disc zn-compose"}>
        {composing && (
          <>
            <div className="zn-session__trail">
              <button type="button" className="zn-back" onClick={toList}><ArrowLeft />{t("calculators:workoutBuilder.myWorkouts")}</button>
            </div>
            <div className="zn-session__bar">
              <Button variant="ghost" size="icon" aria-label={t("calculators:workoutBuilder.myWorkouts")} onClick={toList}><ArrowLeft /></Button>
              <CategoryIcon category={workout.category} size="sm" />
              <span className="zn-session__bar-meta">{!trouble && c("saved")}</span>
            </div>
          </>
        )}
        <div className={composing ? "zn-session__column" : "zn-disc__head zn-stack"} style={composing ? undefined : ({ "--gap": "var(--sp-8)" } as CSSProperties)}>
          {composing ? (
            <header className="zn-session__header">
              <h1 className="sr-only">{t("calculators:workoutBuilder.builderTitle")}</h1>
              <WorkoutTextFields workout={workout} details={draft.details} onChange={(details) => replace((p) => ({ ...p, details }))} />
              <p className="zn-sfacts"><strong>{formatDurationMinutes(minutes)}</strong>{peak && `, ${t("session:page.peakFor", { zone: peak.zone, duration: formatDurationMinutes(peak.seconds / 60) })}`}</p>
              {actions}
            </header>
          ) : (
            <>
              <PageLine><span className="zn-kicker">{t("calculators:workoutBuilder.listKicker", { count: getCustomWorkouts().length })}</span></PageLine>
              <h1 className="zn-display" data-level="2">{t("calculators:workoutBuilder.builderTitle")}</h1>
              <p className="zn-body zn-body--lead zn-disc__lede">{c("lede")}</p>
            </>
          )}

          <div className={composing ? "zn-session__structure" : "zn-compose-start"}>
            {composing && (
              <div className="zn-session__stick" role="group" aria-label={c("profile")}>
                <div className="zn-session__graph">
                  <p className="zn-sread">
                    <span className="zn-sread__name">{readout[0]}</span>
                    <span className="zn-sread__info">{readout[1]}</span>
                  </p>
                  {/* À la souris et au doigt seulement : au clavier, la liste dessous donne les mêmes blocs. */}
                  <div
                    className="zn-session__profile"
                    onPointerMove={(e) => { if (e.pointerType === "mouse") setHovered(barAt(e)); }}
                    onPointerLeave={() => setHovered(null)}
                    onClick={(e) => { const i = barAt(e); if (order[i]) setSelected(order[i]); setHovered(null); }}
                  >
                    <ZoneBar blocks={blocks} lit={lit.size ? lit : undefined} />
                  </div>
                </div>
              </div>
            )}

            <div ref={list} className="zn-compose-body zn-stack" style={{ "--gap": "var(--sp-8)" } as CSSProperties}>
              {trouble && (
                trouble.kind === "failed"
                  ? <Alert kind="error" title={t("calculators:workoutBuilder.saveFailed")} action={<Button variant="outline" size="sm" onClick={() => save()}>{c("retry")}</Button>}>{t(`common:failure.${trouble.reason}`)}</Alert>
                  : (
                    <Alert
                      kind="error"
                      title={c(trouble.kind === "gone" ? "gone.title" : "conflict.title")}
                      action={(
                        <span className="zn-cluster">
                          <Button variant="outline" size="sm" onClick={resolve}>{c("conflict.keep")}</Button>
                          <Button variant="ghost" size="sm" onClick={() => { discard(); if (trouble.kind === "gone") navigate("/workout/builder"); else onReload(); }}>{c(trouble.kind === "gone" ? "gone.leave" : "conflict.take")}</Button>
                        </span>
                      )}
                    >
                      {c(trouble.kind === "gone" ? "gone.body" : "conflict.body")}
                    </Alert>
                  )
              )}
              <div className="zn-compose-say">
                <label htmlFor="compose-phrase" className="sr-only">{c("field")}</label>
                <textarea ref={field} id="compose-phrase" className="zn-contrib-input" rows={1} enterKeyHint="done" autoCapitalize="off" autoComplete="off" spellCheck={false}
                  placeholder={c("add.intervals.phrase")} value={draft.text} onChange={(e) => type(e.target.value)} onPaste={paste}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); } }} />
                {draft.text && <Button variant="ghost" size="icon" aria-label={c("clear")} onClick={clear}><X /></Button>}
              </div>
              {saidBad.length > 0 && <Alert kind="warning" title={c("misread", { words: saidBad.slice(0, 4).join(", ") })}>{composing && c("misreadBody")}</Alert>}

              {composing ? (
                <>
                  {cold && <Alert kind="info" title={c("cold")} action={<Button variant="outline" size="sm" onClick={() => insert(calm(15), 0)}><Plus />{c("coldAdd")}</Button>} />}
                  <StepList tree={tree} selected={selected} isLit={(path) => (hovered !== null ? order[hovered] === path : selected !== null && isUnder(path, selected))} zones={zones} vma={vma}
                    onPick={(path) => setSelected((p) => (p === path ? null : path))} onEdit={editAt} onAct={act} onMove={move} onAddInside={addInside} />
                  <p className="sr-only" aria-live="polite">{spoken}</p>
                  <div className="zn-cluster" role="group" aria-label={t("calculators:workoutBuilder.addBlock")}>
                    {!phases.warmup.length && !cold && <AddButton label={t("session:structure.warmup")} category="recovery" onClick={() => insert(calm(15), 0)} />}
                    {BLOCKS.map((b) => (
                      <AddButton key={b.key} label={c(`add.${b.key}.label`)} category={b.category}
                        onClick={() => insert(lexicons ? parse(c(`add.${b.key}.phrase`), lang, lexicons).tree[0] : undefined, tree.length - phases.cooldown.length)} />
                    ))}
                    {!phases.cooldown.length && <AddButton label={t("session:structure.cooldown")} category="recovery" onClick={() => insert(calm(10), tree.length)} />}
                  </div>
                  <ZonePersonalizationCTA className="zn-session__zone-cta" current={prefs} onSaved={() => setPrefs(loadUserZonePrefs())} />
                </>
              ) : (
                <div className="zn-cluster">
                  {EXAMPLES.map((key) => <Button key={key} variant="outline" size="sm" className="zn-compose-example" onClick={() => type(c(`examples.${key}`))}>{c(`examples.${key}`)}</Button>)}
                </div>
              )}
            </div>
          </div>
        </div>
        {!composing && <Shelf />}
        {composing && <div className="zn-session__dock">{actions}</div>}
      </div>
      <ShareDialog workout={workout} open={sharing} onOpenChange={setSharing} />
    </>
  );
}

const barAt = (e: { currentTarget: EventTarget & HTMLElement; clientX: number }) => {
  const bars = [...e.currentTarget.querySelectorAll(".zn-zonebar__block")];
  const i = bars.findIndex((el) => e.clientX < el.getBoundingClientRect().right);
  return i < 0 ? bars.length - 1 : i;
};

function AddButton({ label, category, onClick }: { label: string; category: WorkoutCategory; onClick: () => void }) {
  return <Button variant="outline" size="sm" onClick={onClick}><CategoryIcon category={category} size="sm" />{label}</Button>;
}
