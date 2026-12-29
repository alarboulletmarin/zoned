/**
 * La séance telle que le plan la prescrit.
 *
 * Le plan n'écrit qu'une durée totale (`estimatedDurationMin`), calculée sur le
 * volume de la semaine ou la sortie longue visée, et parfois un nombre de
 * répétitions. Le gabarit du catalogue garde ses propres durées. Sans cette
 * fonction, une sortie de 59 min s'affichait 10 + 70 + 10.
 *
 * La règle : le continu du corps de séance prend l'écart, sans descendre sous
 * la moitié de sa durée ; puis l'échauffement et le retour au calme, entre la
 * moitié et une fois et demie la leur ; une répétition n'est jamais raccourcie,
 * c'est leur nombre qui change, et seulement quand le reste ne suffit pas.
 */

import { copyLanguages } from "@/lib/i18n-utils";
import { stepSize } from "@/lib/sessionSteps";
import { getWorkoutPhaseSteps, getStructuredWorkoutDurationSeconds, replaceWorkoutPhaseSteps } from "@/lib/workoutStructure";
import type { PlanSession } from "@/types/plan";
import type { WorkoutPhaseKey, WorkoutStep, WorkoutStepRepeat, WorkoutStepSegment, WorkoutTemplate } from "@/types";

const PHASES: WorkoutPhaseKey[] = ["warmup", "main", "cooldown"];
const FLOOR = 0.5;
const CEILING = 1.5;

/** En tête de libellé, la durée ou la plage de durées d'un bloc qui a changé de taille. */
const LEADING_DURATION = /^\s*\d+(?:[.,]\d+)?(?:\s*-\s*\d+(?:[.,]\d+)?)?\s*(?:min|mn|h|')(?:\s+|\s*[,:]\s*)(?:de\s+|d'|of\s+|di\s+)?/i;

function relabel(text: string): string {
  const rest = text.replace(LEADING_DURATION, "");
  return rest ? rest.charAt(0).toLocaleUpperCase("fr") + rest.slice(1) : text;
}

function resize(step: WorkoutStepSegment, seconds: number): WorkoutStepSegment {
  if (seconds === step.durationSec) return step;
  return {
    ...step,
    durationSec: seconds,
    // Le dénivelé du catalogue vaut pour la durée du catalogue : le plan donne le sien
    elevationGainM: undefined,
    description: relabel(step.description),
    ...Object.fromEntries(Object.entries(copyLanguages(step, "description", "description", Boolean))
      .map(([key, text]) => [key, relabel(text as string)])),
  };
}

/** La répétition qui porte le nombre de fois : celle des séries, sinon elle-même. */
function innerRepeat(step: WorkoutStepRepeat): WorkoutStepRepeat {
  const only = step.steps.length === 1 ? step.steps[0] : null;
  return step.unit === "sets" && only?.kind === "repeat" ? only : step;
}

function withCount(step: WorkoutStepRepeat, count: number): WorkoutStepRepeat {
  const inner = innerRepeat(step);
  return inner === step ? { ...step, count } : { ...step, steps: [{ ...inner, count }] };
}

const recount = (steps: WorkoutStep[], reps: number): WorkoutStep[] =>
  steps.map((s) => s.kind === "repeat" && innerRepeat(s).unit === "reps" && innerRepeat(s).count !== reps ? withCount(s, reps) : s);

/** Le gabarit avec le nombre de répétitions que le plan lui donne. */
export function withRepetitions(workout: WorkoutTemplate, reps: number | undefined): WorkoutTemplate {
  return reps ? replaceWorkoutPhaseSteps(workout, "main", recount(getWorkoutPhaseSteps(workout, "main"), reps)) : workout;
}

type Sized = Pick<PlanSession, "estimatedDurationMin" | "scaledRepetitions">;

export function planSessionWorkout(workout: WorkoutTemplate, session: Sized): WorkoutTemplate {
  const target = Math.round(session.estimatedDurationMin) * 60;
  const original = Object.fromEntries(
    PHASES.map((phase) => [phase, getWorkoutPhaseSteps(workout, phase)]),
  ) as Record<WorkoutPhaseKey, WorkoutStep[]>;
  const steps = { ...original };
  const total = () =>
    getStructuredWorkoutDurationSeconds({
      ...workout,
      warmupStructure: steps.warmup,
      mainSetStructure: steps.main,
      cooldownStructure: steps.cooldown,
    });
  const base = total();
  if (!(target > 0) || base <= 0) return workout;

  // Les autres mises à l'échelle comptaient des minutes dans les anciens plans.
  const reps = session.scaledRepetitions;
  if (reps && (workout.scaling?.progressionType ?? "reps") === "reps") steps.main = recount(steps.main, reps);
  // À la minute près, les durées se valent : rien à redire au gabarit.
  if (Math.abs(total() - target) < 60) return apply(workout, original, steps);

  // Le continu, hors répétitions : c'est lui qui s'étire.
  const flex = PHASES.flatMap((phase) =>
    steps[phase].flatMap((s, index) =>
      s.kind === "segment" && s.durationSec != null && s.durationSec > 0
        ? [{ phase, index, base: s.durationSec, main: phase === "main" }]
        : [],
    ),
  );
  const flexTotal = flex.reduce((sum, f) => sum + f.base, 0);
  const hasMainFlex = flex.some((f) => f.main);
  const least = flexTotal * FLOOR;
  const most = hasMainFlex ? Infinity : flexTotal * CEILING;

  // Le nombre de répétitions ne bouge que si le continu ne peut pas suivre.
  for (let guard = 0; guard < 200; guard++) {
    const room = target - (total() - flexTotal);
    const direction = room < least ? -1 : room > most ? 1 : 0;
    if (direction === 0) break;
    const candidates = steps.main.flatMap((s, index) =>
      s.kind === "repeat" && innerRepeat(s).count + direction >= 1 ? [{ s, index, count: innerRepeat(s).count }] : [],
    );
    if (candidates.length === 0) break;
    const pick = candidates.reduce((a, b) => (b.count > a.count ? b : a));
    const before = steps.main;
    const beforeTotal = total();
    steps.main = steps.main.map((s, i) => (i === pick.index ? withCount(pick.s, pick.count + direction) : s));
    // Un tour de plus dépasserait davantage qu'il ne comble : on s'arrête.
    const gap = (t: number) => Math.abs(target - t);
    if (flexTotal === 0 && gap(total()) >= gap(beforeTotal)) {
      steps.main = before;
      break;
    }
  }

  if (flex.length > 0) {
    const size = new Map(flex.map((f) => [f, f.base]));
    let rest = target - total();
    const spread = (group: typeof flex, low: number, high: number) => {
      const sum = group.reduce((n, f) => n + f.base, 0);
      if (sum === 0 || rest === 0) return;
      const ratio = Math.min(high, Math.max(low, (sum + rest) / sum));
      for (const f of group) {
        // À la minute : une consigne ne se lit pas à la seconde.
        const next = Math.max(60, Math.round((f.base * ratio) / 60) * 60);
        const value = f.base < 60 ? f.base : next;
        size.set(f, value);
        rest -= value - f.base;
      }
    };
    const main = flex.filter((f) => f.main);
    spread(main, FLOOR, Infinity);
    // Moins d'une minute par bloc : des arrondis, le plus long bloc les prend.
    if (Math.abs(rest) >= 60 * Math.max(1, main.length)) spread(flex.filter((f) => !f.main), FLOOR, CEILING);
    for (const f of [...flex].sort((a, b) => Number(b.main) - Number(a.main) || b.base - a.base)) {
      if (rest === 0) break;
      const value = size.get(f)!;
      const next = Math.max(Math.min(60, f.base), value + rest);
      size.set(f, next);
      rest -= next - value;
    }
    for (const [f, seconds] of size) {
      steps[f.phase] = steps[f.phase].map((s, i) =>
        i === f.index && s.kind === "segment" ? resize(s, seconds) : s,
      );
    }
  }
  return apply(workout, original, steps);
}

/** Seules les phases qui ont changé sont réécrites. */
function apply(
  workout: WorkoutTemplate,
  original: Record<WorkoutPhaseKey, WorkoutStep[]>,
  steps: Record<WorkoutPhaseKey, WorkoutStep[]>,
): WorkoutTemplate {
  return PHASES.reduce(
    (next, phase) => (steps[phase] === original[phase] ? next : replaceWorkoutPhaseSteps(next, phase, steps[phase])),
    workout,
  );
}

/**
 * Ce que la séance répète, `null` si elle n'a pas une seule série : le nombre,
 * et de quoi le lire, "4 fois 3 min" quand l'effort a une taille.
 */
export function shownRepetitions(workout: WorkoutTemplate, session: Sized) {
  const repeats = getWorkoutPhaseSteps(planSessionWorkout(workout, session), "main").filter((s) => s.kind === "repeat");
  if (repeats.length !== 1) return null;
  const { count, steps } = innerRepeat(repeats[0]);
  const size = repeats[0] === innerRepeat(repeats[0]) && steps.length === 1 && steps[0].kind === "segment" && stepSize(steps[0]);
  const text = size
    ? { fr: `${count} fois ${size}`, en: `${count} times ${size}`, it: `${count} volte ${size}`, es: `${count} veces ${size}`, de: `${count}-mal ${size}` }
    : { fr: `${count} répétitions`, en: `${count} repetitions`, it: `${count} ripetute`, es: `${count} repeticiones`, de: `${count} Wiederholungen` };
  const sets = repeats[0] !== innerRepeat(repeats[0]) ? repeats[0].count : 1;
  if (sets > 1) {
    text.fr = `${sets} séries de ${text.fr}`;
    text.en = `${sets} sets of ${text.en}`;
    text.it = `${sets} serie di ${text.it}`;
    text.es = `${sets} series de ${text.es}`;
    text.de = `${sets} Serien mit ${text.de}`;
  }
  return { count, text };
}
