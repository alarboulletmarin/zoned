import { LANGUAGES, LANGUAGE_CODES, type SupportedLanguage } from "@/i18n/languages";
import { createEmptyWorkout } from "@/lib/customWorkoutStorage";
import { readWorkoutDetails, withWorkoutDetails, type WorkoutDetails } from "@/lib/customWorkout";
import { pickField } from "@/lib/i18n-utils";
import { stripLeadingDuration } from "@/lib/stepLabel";
import { flattenWorkoutSegments, getStepsDurationSeconds, getStructuredWorkoutDurationMinutes, getWorkoutPhaseSteps, replaceWorkoutPhaseSteps } from "@/lib/workoutStructure";
import { getZoneNumber, parseZoneSpan, type WorkoutBlock, type WorkoutPhaseKey, type WorkoutStep, type WorkoutStepSegment, type WorkoutTemplate } from "@/types";
import { RACES, fmtP, fmtQ, fmtT, writeItem, zone, type Item, type Loop, type Step, type Target } from "./phrase";
import { closingRest, leaves, same, seconds } from "./tree";
import { WORDS } from "./words";

/** VMA prise quand la personne n'a pas donné la sienne : elle ne sert qu'à ranger une allure dans une zone. */
export const FALLBACK_VMA = 15;

const PHASES = ["warmup", "main", "cooldown"] as const satisfies readonly WorkoutPhaseKey[];
const BLOCKS = { warmup: "warmupTemplate", main: "mainSetTemplate", cooldown: "cooldownTemplate" } as const;

/** Un texte par langue enregistrée, sous les noms de champs du catalogue. */
const inEveryLanguage = (field: string, text: (lang: SupportedLanguage) => string) =>
  Object.fromEntries(LANGUAGE_CODES.map((lang) => [`${field}${LANGUAGES[lang].suffix}`, text(lang)]));

// ── Du format de Zoned à l'arbre ──

function targetOf(s: WorkoutStepSegment): Target {
  if (s.paceSecPerKm) return ["p", s.paceSecPerKm];
  if (s.racePace) return ["r", s.racePace];
  if (s.vmaPercent) return ["v", s.vmaPercent];
  const span = parseZoneSpan(s.zone);
  if (span) return span.min === span.max ? ["z", span.max] : ["z", span.max, span.min];
  return s.walk ? ["z", 1] : ["n"];
}

/** Ce que l'écran montre d'un segment. Durée d'abord quand il porte aussi une distance, comme `stepSize`. */
function readSegment(s: WorkoutStepSegment, between: boolean): Step {
  const metres = s.distanceM ?? (s.distanceKm != null ? Math.round(s.distanceKm * 1000) : 0);
  return {
    k: "s",
    q: s.lapButton ? ["l"] : s.durationSec ? ["t", s.durationSec] : metres ? ["d", metres] : ["l"],
    tg: targetOf(s),
    rec: between || s.role === "recovery",
    walk: s.walk === true,
    hill: s.uphill === true || (s.gradientPercent ?? 0) > 0,
    note: s.cue ?? "",
  };
}

function readStep(s: WorkoutStep, between: boolean): Item {
  if (s.kind === "segment") return { ...readSegment(s, between), src: s };
  return {
    k: "r", n: s.count, unit: s.unit ?? null,
    b: s.steps.map((x) => readStep(x, false)),
    r: s.between?.length ? s.between.map((x) => readStep(x, true)) : null,
  };
}

/** N'importe quelle séance de course de Zoned, prête à être modifiée. Chaque étape garde son segment d'origine. */
export const fromTemplate = (workout: WorkoutTemplate): Item[] =>
  PHASES.flatMap((ph) => getWorkoutPhaseSteps(workout, ph).map((s) => ({ ...readStep(s, false), ph })));

// ── De l'arbre au format de Zoned ──

/** Ce que l'étape dit d'elle-même, dans la liste et dans tous les exports. */
export function stepLabel(s: Step, lang: SupportedLanguage): string {
  const say = WORDS[lang].label;
  const base = s.walk ? say.walk
    : s.tg[0] === "p" ? say.pace(fmtP(s.tg[1]))
    : s.tg[0] === "v" ? say.vma(s.tg[1])
    : s.tg[0] === "r" ? say.race(WORDS[lang].races[s.tg[1]])
    : s.rec ? say.rec
    : s.tg[0] === "n" ? say.free : say.zones[s.tg[1] as 1];
  return [base, s.hill ? say.hill : "", s.q[0] === "l" ? say.lap : "", s.note].filter(Boolean).join(", ");
}

/** Le segment a-t-il été écrit par le créateur, ou laissé sans texte par l'ancien ? */
const isGenerated = (s: WorkoutStepSegment) => {
  if (!s.description) return true;
  const [asBody, asGap] = [readSegment(s, false), readSegment(s, true)];
  return s.description === stepLabel(asBody, "fr") || s.description === stepLabel(asGap, "fr");
};

function targetFields(s: Step, vma: number): Partial<WorkoutStepSegment> {
  const tg = s.tg;
  if (tg[0] === "n") return {};
  if (tg[0] === "z") return { zone: tg[2] ? `Z${tg[2]}-Z${tg[1]}` : `Z${tg[1]}` };
  return {
    zone: `Z${zone(s, vma)}`,
    ...(tg[0] === "p" ? { paceSecPerKm: tg[1] } : tg[0] === "v" ? { vmaPercent: tg[1] } : { racePace: tg[1], vmaPercent: RACES[tg[1]][0] }),
  };
}

const without = <T extends object>(x: T, ...keys: (keyof T)[]): T => {
  const out = { ...x };
  for (const key of keys) delete out[key];
  return out;
};

/** Ne réécrit que ce que la personne a changé : le reste du segment d'origine passe tel quel. */
export function toSegment(s: Step, vma: number, between: boolean): WorkoutStepSegment {
  const old = s.src ? readSegment(s.src, between) : null;
  if (old && same(old, { k: s.k, q: s.q, tg: s.tg, rec: s.rec || between, walk: s.walk, hill: s.hill, note: s.note })) return s.src!;

  let out: WorkoutStepSegment = s.src ? { ...s.src } : { kind: "segment", description: "" };
  if (!old || !same(old.q, s.q)) {
    out = without(out, "durationSec", "distanceM", "distanceKm", "lapButton");
    if (s.q[0] === "t") out.durationSec = s.q[1];
    else if (s.q[0] === "d") out.distanceM = s.q[1];
    else Object.assign(out, { durationSec: 60, lapButton: true }); // une minute, pour que la durée totale compte quelque chose
  }
  if (!old || !same(old.tg, s.tg)) {
    out = without(out, "zone", "vmaPercent", "paceSecPerKm", "racePace", "intensityType");
    Object.assign(out, targetFields(s, vma));
  }
  if (!old || (old.rec !== s.rec && !between)) out.role = s.rec || between ? "recovery" : "effort";
  if (old?.walk !== s.walk) { out = without(out, "walk"); if (s.walk) out.walk = true; }
  if (old?.hill !== s.hill) { out = without(out, "uphill", "gradientPercent"); if (s.hill) out.uphill = true; }
  if (old?.note !== s.note) { out = without(out, "cue"); if (s.note) out.cue = s.note; }

  // Un texte d'auteur reste tant qu'il est encore vrai : changer l'intensité, la côte ou la marche le contredirait.
  const contradicted = !old || !same([old.tg, old.walk, old.hill], [s.tg, s.walk, s.hill]) || (old.rec !== s.rec && !between);
  if (contradicted || isGenerated(s.src!)) {
    return { ...out, ...inEveryLanguage("description", (lang) => stepLabel({ ...s, rec: s.rec || between }, lang)) };
  }
  if (old.note !== s.note) { // la consigne suit le texte d'auteur, dans chaque langue où il existe
    const texts = out as unknown as Record<string, string>;
    for (const lang of LANGUAGE_CODES) {
      const key = `description${LANGUAGES[lang].suffix}`;
      const text = texts[key];
      if (text == null) continue;
      const bare = old.note && text.endsWith(`, ${old.note}`) ? text.slice(0, -old.note.length - 2) : text;
      texts[key] = [bare, s.note].filter(Boolean).join(", ");
    }
  }
  return out;
}

/** Ce que la liste écrit sur la ligne : ce qui sera enregistré, sans la durée que la ligne donne déjà. */
export function stepName(s: Step, vma: number, between: boolean, lang: SupportedLanguage): string {
  const text = pickField(toSegment(s, vma, between), "description", lang) as string | undefined;
  return stripLeadingDuration(text || stepLabel({ ...s, rec: s.rec || between }, lang), s.q[0] === "t" ? s.q[1] : null);
}

function toStep(x: Item, vma: number, between = false): WorkoutStep {
  if (x.k === "s") return toSegment(x, vma, between);
  const unit = x.unit === undefined ? (x.b.some((e) => e.k === "r") ? "sets" : "reps") : x.unit;
  return {
    kind: "repeat",
    count: x.n,
    ...(unit ? { unit } : {}),
    steps: x.b.map((e) => toStep(e, vma)),
    ...(x.r?.length ? { between: x.r.map((e) => toStep(e, vma, true)) } : {}),
  };
}

/** Durée courue, en secondes, comptée comme partout ailleurs dans Zoned. */
export const stepsSeconds = (items: Item[], vma: number) => getStepsDurationSeconds(items.map((x) => toStep(x, vma)));

/**
 * Où ranger chaque élément du premier niveau. Une étape reprise d'une séance
 * reste dans sa phase ; une nouvelle suit ses voisines, et n'est un
 * échauffement ou un retour au calme que si elle est facile et au bord.
 */
export function phasesOf(tree: Item[], vma: number): Record<WorkoutPhaseKey, Item[]> {
  const easy = (x: Item | undefined) => x?.k === "s" && !x.ph && !x.rec && x.tg[0] !== "n" && zone(x, vma) < 3;
  const run = (list: Item[], ph: WorkoutPhaseKey) => {
    let end = 0;
    for (let i = 0; i < list.length; i++) {
      if (list[i].ph === ph) end = i + 1;
      else if (list[i].ph) break;
    }
    return end || (easy(list[0]) ? 1 : 0);
  };
  let from = run(tree, "warmup");
  let tail = tree.length > from ? run(tree.slice(from).reverse(), "cooldown") : 0;
  // Le corps n'est jamais vide : sans lui, ni lien ni page de séance.
  if (from + tail === tree.length && tree.length) { if (from) from--; else tail--; }
  return { warmup: tree.slice(0, from), main: tree.slice(from, tree.length - tail), cooldown: tree.slice(tree.length - tail) };
}

type Kind = Pick<WorkoutTemplate, "category" | "sessionType" | "targetSystem">;
function classify(workout: WorkoutTemplate): Kind {
  const run = flattenWorkoutSegments(workout).filter((x) => x.role !== "recovery");
  const all = leaves(fromTemplate(workout)).filter((s) => !s.rec);
  const peak = Math.max(0, ...run.map((x) => (x.zone ? getZoneNumber(x.zone) : 0)));
  const total = run.reduce((sum, x) => sum + x.durationSec, 0);
  if (all.some((s) => s.hill && getZoneNumber(s.src?.zone ?? "") > 2)) return { category: "hills", sessionType: "hills", targetSystem: "vo2max" };
  if (all.some((s) => s.tg[0] === "r")) return { category: "race_pace", sessionType: "race_specific", targetSystem: "lactate_threshold" };
  if (peak >= 5) return { category: "vma_intervals", sessionType: "vo2max", targetSystem: "vo2max" };
  if (peak === 4) return { category: "threshold", sessionType: "threshold", targetSystem: "lactate_threshold" };
  if (peak === 3) return { category: "tempo", sessionType: "tempo", targetSystem: "lactate_threshold" };
  if (peak === 1) return { category: "recovery", sessionType: "recovery", targetSystem: "aerobic_base" };
  if (total >= 80 * 60) return { category: "long_run", sessionType: "long_run", targetSystem: "aerobic_base" };
  return { category: "endurance", sessionType: "endurance", targetSystem: "aerobic_base" };
}

/** Le nom que la séance porte tant que personne ne lui en donne un. */
export function autoName(tree: Item[], vma: number, lang: SupportedLanguage): string {
  const say = WORDS[lang];
  const lab = (x: Item): string =>
    x.k === "s" ? fmtQ(x.q, lang) : x.b.length === 1 ? `${x.n} × ${x.b[0].k === "r" ? `(${lab(x.b[0])})` : lab(x.b[0])}` : say.name.rounds(x.n);
  const loops = tree.filter((x): x is Loop => x.k === "r").map((x) => ({ ...x, b: x.b.slice(0, x.b.length - closingRest(x).length) }));
  if (loops.length) return loops.slice(0, 2).map(lab).join(" + ");
  const hard = tree.find((x): x is Step => x.k === "s" && zone(x, vma) > 2);
  if (hard) return `${fmtQ(hard.q, lang)} ${say.phrase.zones[zone(hard, vma) as 1]}`;
  return say.name.easy(fmtT(Math.max(60, Math.round(seconds(tree, vma) / 60) * 60)));
}

/** Les noms automatiques restent des indications, jamais du texte saisi. */
export function editorDetails(workout: WorkoutTemplate | undefined, vma: number): WorkoutDetails {
  const details = readWorkoutDetails(workout);
  if (!workout) return details;
  const tree = fromTemplate(workout);
  const generated = LANGUAGE_CODES.every((code) => {
    const name = details.name[code];
    return name ? name === autoName(tree, vma, code) : !LANGUAGES[code].required;
  });
  if (generated) details.name = {};
  return details;
}

/**
 * Remet la mesure dans les blocs qu'impriment le PDF, l'agenda et le texte
 * Strava. Un libellé du créateur ne la porte pas ("Vite") : la liste et la page
 * de séance la montrent à côté. Un texte d'auteur, lui, reste ce qu'il est.
 * À l'export seulement : la lecture du stockage reconstruit ces blocs.
 */
export function readableBlocks(workout: WorkoutTemplate): WorkoutTemplate {
  let next = workout;
  for (const phase of PHASES) {
    const steps = getWorkoutPhaseSteps(workout, phase);
    const blocks = (workout[BLOCKS[phase]] ?? []).map((block, i): WorkoutBlock => {
      const item = steps[i] && readStep(steps[i], false);
      if (!item || !leaves([item]).every((x) => isGenerated(x.src!))) return block;
      // La ligne dit déjà les tours et leur récupération : les laisser à côté les ferait imprimer deux fois.
      const { repetitions: _n, sets: _s, recovery: _r, rest: _p, restBetweenSets: _b, ...line } = block;
      return {
        ...line,
        ...inEveryLanguage("description", (lang) => writeItem(item, false, lang)),
        durationMin: getStepsDurationSeconds([steps[i]]) / 60,
      } as WorkoutBlock;
    });
    next = { ...next, [BLOCKS[phase]]: blocks };
  }
  return next;
}

/** Une séance reçue par lien ne porte qu'une langue et aucune catégorie : les libellés du créateur sont réécrits dans toutes. */
export function received(workout: WorkoutTemplate): WorkoutTemplate {
  const relabel = (s: WorkoutStep, between = false): WorkoutStep => (s.kind === "segment"
    ? isGenerated(s) ? { ...s, ...inEveryLanguage("description", (lang) => stepLabel(readSegment(s, between), lang)) } : s
    : { ...s, steps: s.steps.map((x) => relabel(x)), ...(s.between ? { between: s.between.map((x) => relabel(x, true)) } : {}) });
  const out = PHASES.reduce((next, phase) => replaceWorkoutPhaseSteps(next, phase, getWorkoutPhaseSteps(next, phase).map((s) => relabel(s))), workout);
  return { ...out, ...classify(out), typicalDuration: spanOf(out) };
}

/** Durée affichée dans les listes : le total, à cinq minutes près. */
function spanOf(workout: WorkoutTemplate) {
  const total = Math.round(getStructuredWorkoutDurationMinutes(workout));
  return { min: Math.max(1, total - 5), max: total + 5 };
}

export interface ToTemplate {
  /** La séance ouverte : tout ce que le créateur ne montre pas vient d'elle. */
  base?: WorkoutTemplate;
  /** Sans nom saisi, la séance reçoit un nom automatique dans chaque langue. */
  details?: WorkoutDetails;
  vma: number;
}

/** L'arbre édité, dans le format que tout Zoned sait lire. */
export function toTemplate(tree: Item[], { base, details, vma }: ToTemplate): WorkoutTemplate {
  const start = base ?? createEmptyWorkout();
  const phases = phasesOf(tree, vma);
  let out = start;
  let changed = !base;
  for (const phase of PHASES) {
    const steps = phases[phase].map((x) => toStep(x, vma));
    if (base && same(steps, getWorkoutPhaseSteps(base, phase))) continue;
    changed = true;
    out = replaceWorkoutPhaseSteps(out, phase, steps);
  }
  if (changed) {
    const kind = classify(out);
    // Une séance reprise garde sa catégorie tant qu'elle reste du même genre. L'ancien créateur rangeait tout en endurance.
    const unsorted = !base || (base.category === "endurance" && !base.sourceWorkoutId);
    if (unsorted || !same(kind, classify(start))) out = { ...out, ...kind };
    out = { ...out, typicalDuration: spanOf(out) };
  }
  if (details) out = withWorkoutDetails(out, details);
  const names = details?.name ?? editorDetails(base, vma).name;
  if (Object.values(names).some((name) => name.trim())) return out;
  return { ...out, ...inEveryLanguage("name", (lang) => autoName(tree, vma, lang)) };
}
