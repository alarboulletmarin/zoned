import { LANGUAGES, type SupportedLanguage } from "@/i18n/languages";
import { pickField, pickLocaleValue } from "@/lib/i18n-utils";
/**
 * La structure d'une séance en phrases, la vue Texte de la page de séance.
 *
 * Les libellés du catalogue sont libres : la préposition (`de`, `à`) n'est
 * écrite que devant les mots où elle est sûre, ailleurs la taille et le
 * libellé sont séparés par deux points.
 */

import { PHASES, stepSize } from "@/lib/sessionSteps";
import { stepTarget, zoneCode } from "@/lib/sessionFacts";
import { parseLeadingDuration, stripLeadingDuration } from "@/lib/stepLabel";
import { flattenWorkoutSegments, getWorkoutPhaseSteps } from "@/lib/workoutStructure";
import type {
  WorkoutPhaseKey,
  WorkoutRepeatUnit,
  WorkoutStep,
  WorkoutStepRepeat,
  WorkoutStepSegment,
  WorkoutTemplate,
  ZoneRange,
} from "@/types";

type Lang = SupportedLanguage;

export interface Sentence {
  /** Le compte d'une répétition, en gras, devant la suite. */
  strong?: string;
  text: string;
}

export interface PhaseText {
  key: WorkoutPhaseKey;
  seconds: number;
  sentences: Sentence[];
}

interface Options {
  lang: Lang;
  userZones?: readonly ZoneRange[];
}

interface Words {
  colon: string;
  then: string;
  zone: string;
  with: string;
  between: { reps: string; sets: string; blocks: string };
  /** Labels that already open on a preposition. */
  direct: RegExp;
  at?: RegExp;
  atWord: string;
  of: RegExp;
}

const WORDS: Record<Lang, Words> = {
  fr: {
    colon: "\u00a0: ",
    then: ", puis ",
    zone: " en ",
    with: ", avec ",
    between: { reps: "entre chaque", sets: "entre les séries", blocks: "entre les blocs" },
    direct: /^(à|au|aux|en)\s/iu,
    at: /^(vma)(?=\s|$)/iu,
    atWord: "à",
    of: /^(allure|échauffement|footing|gammes|marche|nage|pédalage|récup|récupération|repos|trot)(?=\s|$)/iu,
  },
  en: {
    colon: ": ",
    then: ", then ",
    zone: " in ",
    with: ", with ",
    between: { reps: "between reps", sets: "between sets", blocks: "between blocks" },
    direct: /^(at|in|on)\s/i,
    at: /^(vo2max|vma)(?=\s|$)/i,
    atWord: "at",
    of: /^((easy|light|slow|recovery) )?(drills|jog|jogging|recovery|rest|running|spinning|swimming|walk|walking)(?=\s|$)/i,
  },
  it: {
    colon: ": ",
    then: ", poi ",
    zone: " in ",
    with: ", con ",
    between: { reps: "tra una ripetizione e l'altra", sets: "tra le serie", blocks: "tra i blocchi" },
    direct: /^(a|al|alla|di|in|per)\s/iu,
    at: /^(vam)(?=\s|$)/iu,
    atWord: "a",
    of: /^(andature|camminata|corsa|corsetta|defaticamento|recupero|riposo|riscaldamento|stretching)(?=\s|$)/iu,
  },
  de: {
    colon: ": ",
    then: ", dann ",
    zone: " in ",
    with: ", mit ",
    between: { reps: "zwischen den Wiederholungen", sets: "zwischen den Serien", blocks: "zwischen den Blöcken" },
    direct: /^(an|auf|bei|im|in|mit)\s/iu,
    atWord: "bei",
    of: /^(auslaufen|einlaufen|erholung|erholungsjoggen|erholungstraben|gehen|joggen|lauf-abc|laufen|pause|traben)(?=\s|$)/iu,
  },
  es: {
    colon: ": ",
    then: ", después ",
    zone: " en ",
    with: ", con ",
    between: { reps: "entre repeticiones", sets: "entre las series", blocks: "entre los bloques" },
    direct: /^(a|al|de|en|por)\s/iu,
    at: /^(vam)(?=\s|$)/iu,
    atWord: "a",
    of: /^(calentamiento|caminata|carrera|descanso|ejercicios|estiramientos|recuperación|rodaje|técnica|trote)(?=\s|$)/iu,
  },
  pt: {
    colon: ": ",
    then: ", depois ",
    zone: " em ",
    with: ", com ",
    between: { reps: "entre as repetições", sets: "entre as séries", blocks: "entre os blocos" },
    direct: /^(a|à|ao|de|em|na|no|por)\s/iu,
    atWord: "a",
    of: /^(alongamento|aquecimento|caminhada|corrida|desaquecimento|descanso|educativos|recuperação|rodagem|trote)(?=\s|$)/iu,
  },
};

function plural(count: number, one: string, many: string): string {
  return `${count}\u00a0${count > 1 ? many : one}`;
}

function countLabel(count: number, unit: WorkoutRepeatUnit | undefined, lang: Lang): string {
  if (unit === "sets") return plural(count, pickLocaleValue({ fr: "série", en: "set", it: "serie", de: "Serie", es: "serie", pt: "série" }, lang), pickLocaleValue({ fr: "séries", en: "sets", it: "serie", de: "Serien", es: "series", pt: "séries" }, lang));
  if (unit === "blocks") return plural(count, pickLocaleValue({ fr: "bloc", en: "block", it: "blocco", de: "Block", es: "bloque", pt: "bloco" }, lang), pickLocaleValue({ fr: "blocs", en: "blocks", it: "blocchi", de: "Blöcke", es: "bloques", pt: "blocos" }, lang));
  return pickLocaleValue({
    fr: `${count}\u00a0fois`,
    en: count > 1 ? `${count}\u00a0times` : "once",
    it: plural(count, "volta", "volte"),
    de: count > 1 ? `${count}-mal` : "einmal",
    es: plural(count, "vez", "veces"),
    pt: plural(count, "vez", "vezes"),
  }, lang);
}

function capitalize(text: string, lang: Lang): string {
  return text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);
}

/** Minuscule en tête, sauf pour un sigle (`VMA`, `Z1`, `CSS`) et en allemand, où seule une préposition la perd. */
function uncapitalize(text: string, lang: Lang): string {
  if (lang === "de" && !WORDS.de.direct.test(text)) return text;
  if (/^\p{Lu}[\p{Lu}\d]/u.test(text)) return text;
  return text.charAt(0).toLocaleLowerCase(lang) + text.slice(1);
}

/** Le libellé sans la durée ni la distance que la taille dit déjà. */
function bareLabel(step: WorkoutStepSegment, lang: Lang): string {
  const raw = ((pickField(step, "description", lang) as string) || step.description).trim().replace(/[\s.;,:]+$/, "");
  const duration = parseLeadingDuration(raw);
  if (duration && duration.length >= raw.length && duration.seconds === step.durationSec) return "";
  let label = stripLeadingDuration(raw, step.durationSec);
  if (!step.durationSec) {
    const distance = /^(\d+(?:[.,]\d+)?)\s*(km|m)(?=\s|$)/i.exec(label);
    if (distance) {
      const value = Number(distance[1].replace(",", "."));
      const own = distance[2].toLowerCase() === "km" ? step.distanceKm : step.distanceM;
      if (value === own) label = label.slice(distance[0].length).trim();
    }
  }
  return label;
}

/** Une étape en une proposition, sans majuscule imposée ni point. */
function clause(step: WorkoutStepSegment, { lang, userZones }: Options, paces: boolean): string {
  const words = WORDS[lang];
  let size = stepSize(step);
  if (size && LANGUAGES[lang].decimalComma) size = size.replace(".", ",");

  let label = bareLabel(step, lang);
  const code = zoneCode(step.zone);
  let zone = code;
  if (code && /\bZ[1-6]/.test(label)) {
    const trimmed = label.replace(new RegExp(`\\s*(?:\\b(?:en|in|di|em)\\s+)?\\(?\\b${code}\\)?$`, "i"), "");
    if (trimmed === label) zone = null;
    else label = trimmed;
  }
  label = uncapitalize(label, lang);

  let head: string;
  if (!size) head = label;
  else if (!label) head = size;
  else if (words.direct.test(label)) head = `${size} ${label}`;
  else if (words.at?.test(label)) head = `${size} ${words.atWord} ${label}`;
  else if (words.of.test(label)) {
    head = pickLocaleValue({
      fr: /^[aeéiou]/i.test(label) ? `${size} d'${label}` : `${size} de ${label}`,
      en: `${size} of ${label}`,
      it: `${size} di ${label}`,
      de: `${size} ${label}`,
      es: `${size} de ${label}`,
      pt: `${size} de ${label}`,
    }, lang);
  } else head = `${size}${words.colon}${label}`;

  if (zone) head = head ? `${head}${words.zone}${zone}` : zone;

  const target = stepTarget(step.zone, userZones, { paces });
  if (target) {
    const range = /^(\S+) → (\S+) \/km$/.exec(target);
    if (range) head += pickLocaleValue({ fr: `, de ${range[1]} à ${range[2]} /km`, en: `, from ${range[1]} to ${range[2]} /km`, it: `, da ${range[1]} a ${range[2]} /km`, de: `, ${range[1]} bis ${range[2]} /km`, es: `, de ${range[1]} a ${range[2]} /km`, pt: `, de ${range[1]} a ${range[2]} /km` }, lang);
    else head += `, ${words.atWord} ${target}`;
  }
  if (step.elevationGainM != null && step.elevationGainM > 0) head += `, +${step.elevationGainM}\u00a0m D+`;
  return head;
}

/** Le compte d'une répétition et ce qu'il répète. `2 séries de 12 fois` d'un seul tenant. */
function repeatParts(step: WorkoutStepRepeat, options: Options, paces: boolean) {
  const { lang } = options;
  const words = WORDS[lang];
  const only = step.steps.length === 1 ? step.steps[0] : undefined;
  const merged = step.unit === "sets" && only?.kind === "repeat" && only.unit === "reps" ? only : null;
  let lead = countLabel(step.count, step.unit, lang);
  if (merged) {
    lead +=
      pickLocaleValue({ fr: ` de ${countLabel(merged.count, "reps", lang)}`, en: ` of ${plural(merged.count, "rep", "reps")}`, it: ` di ${plural(merged.count, "ripetizione", "ripetizioni")}`, de: ` mit ${plural(merged.count, "Wiederholung", "Wiederholungen")}`, es: ` de ${plural(merged.count, "repetición", "repeticiones")}`, pt: ` de ${plural(merged.count, "repetição", "repetições")}` }, lang);
  }
  const inner = merged ?? step;
  const grouped = step.unit === "sets" || step.unit === "blocks";
  // Entre deux tours : rien à dire quand il n'y a qu'un tour.
  const reps = merged ? merged : grouped ? null : step;
  const recovery = reps && reps.count > 1 ? (reps.between ?? []) : [];
  let body = [...inner.steps, ...recovery].map((child) => inline(child, options, paces)).join(words.then);
  // Said once per round it reads as one more after the last: the session is that much shorter
  if (recovery.length && !/entre |between |(tra|fra) |zwischen /i.test(recovery.map((child) => inline(child, options, paces)).join())) body += ` ${words.between.reps}`;

  let between: string | null = null;
  if (grouped && step.count > 1 && step.between?.length) {
    between = step.between.map((child) => inline(child, options, paces)).join(words.then);
    const suffix = words.between[step.unit as "sets" | "blocks"];
    if (!/entre (les |las |los )?(séries|blocs|series|bloques)|between (sets|blocks)|(tra|fra) (le serie|i blocchi)|zwischen den (Serien|Blöcken)/i.test(between)) between += ` ${suffix}`;
  }
  return { lead, body, between };
}

/** Une étape à l'intérieur d'une phrase : une répétition imbriquée se met entre parenthèses. */
function inline(step: WorkoutStep, options: Options, paces: boolean): string {
  if (step.kind === "segment") return clause(step, options, paces);
  const { lead, body, between } = repeatParts(step, options, paces);
  return `${lead} (${body}${between ? `${WORDS[options.lang].with}${between}` : ""})`;
}

export function sessionText(workout: WorkoutTemplate, options: Options): PhaseText[] {
  const { lang } = options;
  const paces = (workout.discipline ?? "running") === "running";
  const segments = flattenWorkoutSegments(workout);
  const sentence = (text: string) => `${capitalize(text, lang)}.`;

  return PHASES.map((key) => ({
    key,
    seconds: segments.filter((s) => s.phase === key).reduce((sum, s) => sum + s.durationSec, 0),
    sentences: getWorkoutPhaseSteps(workout, key).flatMap((step): Sentence[] => {
      if (step.kind === "segment") return [{ text: sentence(clause(step, options, paces)) }];
      const { lead, body, between } = repeatParts(step, options, paces);
      return [
        { strong: lead, text: `${WORDS[lang].colon}${body}.` },
        ...(between ? [{ text: sentence(between) }] : []),
      ];
    }),
  })).filter((phase) => phase.sentences.length > 0);
}
