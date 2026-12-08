import { type SupportedLanguage } from "@/i18n/languages";
import { pickLocaleValue } from "@/lib/i18n-utils";
/**
 * Human sentences for import issues, French, English and Italian.
 *
 * They live here and not in the i18n bundles because their first reader is
 * an agent, through the page's "copy for your assistant" report or, later,
 * an MCP tool result: both need the text without i18next. The page chrome
 * around them is translated the usual way (`plan.json`, `import.*`).
 */

import type { ImportIssue } from "./importPayload";

export type IssueLang = SupportedLanguage;

const DAYS = {
  fr: ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
  en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  it: ["lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato", "domenica"],
};

// The preview is read by the runner: labels, not the link's keys and values.
// The report for the assistant keeps the keys, in `at <path>`.
const DEFAULTED: Record<string, Partial<Record<IssueLang, string>>> = {
  level: { fr: "Niveau non précisé", en: "Level not given", it: "Livello non indicato" },
  longrun: { fr: "Jour de la sortie longue non précisé", en: "Long run day not given", it: "Giorno del lungo non indicato" },
};

const VALUES: Record<string, Partial<Record<IssueLang, string>>> = {
  intermediate: { fr: "intermédiaire", en: "intermediate", it: "intermedio" },
  sun: { fr: DAYS.fr[6], en: DAYS.en[6], it: DAYS.it[6] },
};

const DISTANCES: Record<string, Partial<Record<IssueLang, string>>> = {
  "5K": { fr: "5 km", en: "5K", it: "5 km" },
  "10K": { fr: "10 km", en: "10K", it: "10 km" },
  semi: { fr: "semi-marathon", en: "half marathon", it: "mezza maratona" },
  marathon: { fr: "marathon", en: "marathon", it: "maratona" },
  trail_short: { fr: "trail court", en: "short trail", it: "trail corto" },
  trail: { fr: "trail", en: "trail", it: "trail" },
  ultra: { fr: "ultra", en: "ultra", it: "ultra" },
};

/**
 * "week 3, session 1: " when the issue sits inside a week. Read from the
 * params when the validator set them, from the path otherwise, so every
 * issue under `weeks[2].sessions[0]` is placed, whatever its code.
 */
function where(issue: ImportIssue, lang: IssueLang): string {
  const fromPath = /^weeks\[(\d+)\](?:\.sessions\[(\d+)\])?/.exec(issue.path);
  const week = issue.params.week ?? (fromPath ? Number(fromPath[1]) + 1 : undefined);
  const session = issue.params.session ?? (fromPath?.[2] !== undefined ? Number(fromPath[2]) + 1 : undefined);
  if (week === undefined) return "";
  return pickLocaleValue({
    fr: session !== undefined ? `semaine ${week}, séance ${session} : ` : `semaine ${week} : `,
    en: session !== undefined ? `week ${week}, session ${session}: ` : `week ${week}: `,
    it: session !== undefined ? `settimana ${week}, seduta ${session}: ` : `settimana ${week}: `,
  }, lang);
}

export function describeIssue(issue: ImportIssue, lang: IssueLang): string {
  const p = issue.params;
  const at = where(issue, lang);
  const field = String(p.field ?? issue.path);

  switch (issue.code) {
    case "not_object":
      return pickLocaleValue({ fr: `Le payload doit être un objet JSON, reçu : ${p.got}.`, en: `The payload must be a JSON object, got ${p.got}.`, it: `Il payload deve essere un oggetto JSON, ricevuto: ${p.got}.` }, lang);
    case "unsupported_version":
      return pickLocaleValue({ fr: `version ${p.value} non prise en charge, attendu "version": ${p.expected}.`, en: `Unsupported version ${p.value}, expected "version": ${p.expected}.`, it: `versione ${p.value} non supportata, atteso "version": ${p.expected}.` }, lang);
    case "unknown_kind":
      return pickLocaleValue({ fr: `kind ${p.value} inconnu, attendu "config" ou "plan".`, en: `Unknown kind ${p.value}, expected "config" or "plan".`, it: `kind ${p.value} sconosciuto, atteso "config" o "plan".` }, lang);
    case "unknown_field":
      return pickLocaleValue({ fr: `${at}champ ${issue.path} inconnu. Champs acceptés ici : ${p.allowed}.`, en: `${at}unknown field ${issue.path}. Allowed here: ${p.allowed}.`, it: `${at}campo ${issue.path} sconosciuto. Campi accettati qui: ${p.allowed}.` }, lang);
    case "missing_field":
      return pickLocaleValue({ fr: `${at}champ obligatoire ${issue.path} absent.`, en: `${at}required field ${issue.path} is missing.`, it: `${at}campo obbligatorio ${issue.path} assente.` }, lang);
    case "invalid_type":
      return pickLocaleValue({ fr: `${at}${issue.path || field} doit être de type ${p.expected}, reçu : ${p.got}.`, en: `${at}${issue.path || field} must be ${p.expected}, got ${p.got}.`, it: `${at}${issue.path || field} deve essere di tipo ${p.expected}, ricevuto: ${p.got}.` }, lang);
    case "invalid_enum":
      return pickLocaleValue({ fr: `${at}${issue.path} vaut ${p.value}, valeurs acceptées : ${p.allowed}.`, en: `${at}${issue.path} is ${p.value}, allowed values: ${p.allowed}.`, it: `${at}${issue.path} vale ${p.value}, valori accettati: ${p.allowed}.` }, lang);
    case "invalid_date":
      return pickLocaleValue({ fr: `${issue.path} vaut ${p.value}, attendu une date réelle au format AAAA-MM-JJ.`, en: `${issue.path} is ${p.value}, expected a real date as YYYY-MM-DD.`, it: `${issue.path} vale ${p.value}, attesa una data reale nel formato AAAA-MM-GG.` }, lang);
    case "date_in_past":
      return pickLocaleValue({ fr: `${issue.path} (${p.value}) est passée, aujourd'hui est le ${p.today}.`, en: `${issue.path} (${p.value}) is in the past, today is ${p.today}.`, it: `${issue.path} (${p.value}) è passata, oggi è il ${p.today}.` }, lang);
    case "out_of_range":
      return pickLocaleValue({ fr: `${at}${issue.path} vaut ${p.value}, attendu ${p.integer ? "un entier " : ""}entre ${p.min} et ${p.max}.`, en: `${at}${issue.path} is ${p.value}, expected ${p.integer ? "an integer " : ""}between ${p.min} and ${p.max}.`, it: `${at}${issue.path} vale ${p.value}, atteso ${p.integer ? "un intero " : ""}tra ${p.min} e ${p.max}.` }, lang);
    case "race_before_start":
      return pickLocaleValue({ fr: `${issue.path || "raceDate"} (${p.raceDate}) doit tomber après la date de début (${p.startDate}).`, en: `${issue.path || "raceDate"} (${p.raceDate}) must fall after the start date (${p.startDate}).`, it: `${issue.path || "raceDate"} (${p.raceDate}) deve cadere dopo la data di inizio (${p.startDate}).` }, lang);
    case "weeks_out_of_range":
      if (issue.path === "weeks") {
        return pickLocaleValue({ fr: `Le plan compte ${p.count} semaines, attendu entre ${p.min} et ${p.max}.`, en: `The plan has ${p.count} weeks, expected between ${p.min} and ${p.max}.`, it: `Il piano conta ${p.count} settimane, attese tra ${p.min} e ${p.max}.` }, lang);
      }
      return pickLocaleValue({ fr: `Entre ${p.from} et ${issue.path || "raceDate"} il y a ${p.count} semaines, le générateur en accepte entre ${p.min} et ${p.max}.`, en: `There are ${p.count} weeks between ${p.from} and ${issue.path || "raceDate"}, the generator accepts ${p.min} to ${p.max}.`, it: `Tra ${p.from} e ${issue.path || "raceDate"} ci sono ${p.count} settimane, il generatore ne accetta tra ${p.min} e ${p.max}.` }, lang);
    case "weeks_below_recommended": {
      const distance = pickLocaleValue(DISTANCES[String(p.distance)], lang, String(p.distance));
      return pickLocaleValue({ fr: `${p.count} semaines avant la course, Zoned en recommande au moins ${p.min} pour cette distance (${distance}). Le plan est construit, mais court : la progression est resserrée.`, en: `${p.count} weeks before the race, Zoned recommends at least ${p.min} for this distance (${distance}). The plan is built, but short: the progression is compressed.`, it: `${p.count} settimane prima della gara, Zoned ne consiglia almeno ${p.min} per questa distanza (${distance}). Il piano è costruito, ma corto: la progressione è compressa.` }, lang);
    }
    case "text_too_long":
      return pickLocaleValue({ fr: `${at}${issue.path} fait ${p.length} caractères, maximum ${p.max}.`, en: `${at}${issue.path} is ${p.length} characters long, maximum ${p.max}.`, it: `${at}${issue.path} conta ${p.length} caratteri, massimo ${p.max}.` }, lang);
    case "unknown_workout": {
      const hint = p.suggestion
        ? pickLocaleValue({ fr: ` Vouliez-vous dire ${p.suggestion} ?`, en: ` Did you mean ${p.suggestion}?`, it: ` Intendevi ${p.suggestion}?` }, lang)
        : pickLocaleValue({ fr: " Les ids valides sont listés dans https://zoned.run/api/v1/workouts.json.", en: " Valid ids are listed in https://zoned.run/api/v1/workouts.json.", it: " Gli id validi sono elencati in https://zoned.run/api/v1/workouts.json." }, lang);
      return pickLocaleValue({ fr: `${at}séance ${p.workoutId} inconnue.${hint}`, en: `${at}unknown workout ${p.workoutId}.${hint}`, it: `${at}seduta ${p.workoutId} sconosciuta.${hint}` }, lang);
    }
    case "custom_workout":
      return pickLocaleValue({ fr: `${at}${p.workoutId} est une séance personnelle, propre à un navigateur. Utilisez une séance du catalogue.`, en: `${at}${p.workoutId} is a personal workout stored in one browser. Use a catalogue workout.`, it: `${at}${p.workoutId} è una seduta personale, salvata in un solo browser. Usa una seduta del catalogo.` }, lang);
    case "too_many_sessions_day": {
      const day = DAYS[pickLocaleValue({ fr: "fr", en: "en", it: "it" }, lang) as keyof typeof DAYS][Number(p.day)] ?? String(p.day);
      return pickLocaleValue({ fr: `${at}${p.count} séances le ${day} (day ${p.day}), maximum ${p.max} par jour.`, en: `${at}${p.count} sessions on ${day} (day ${p.day}), at most ${p.max} per day.`, it: `${at}${p.count} sedute ${day} (day ${p.day}), al massimo ${p.max} al giorno.` }, lang);
    }
    case "empty_plan":
      return pickLocaleValue({ fr: "Aucune semaine ne contient de séance.", en: "No week contains a session.", it: "Nessuna settimana contiene una seduta." }, lang);
    case "start_moved_to_monday":
      return pickLocaleValue({ fr: `La date de début ${p.from} n'est pas un lundi, le plan commence le lundi ${p.to}.`, en: `The start date ${p.from} is not a Monday, the plan starts on Monday ${p.to}.`, it: `La data di inizio ${p.from} non è un lunedì, il piano inizia lunedì ${p.to}.` }, lang);
    case "empty_week":
      return pickLocaleValue({ fr: `${at}aucune séance, semaine de repos.`, en: `${at}no session, a rest week.`, it: `${at}nessuna seduta, settimana di riposo.` }, lang);
    case "invalid_format":
      return pickLocaleValue({ fr: `${issue.path} vaut ${p.value}, format attendu : ${p.expected}.`, en: `${issue.path} is ${p.value}, expected ${p.expected}.`, it: `${issue.path} vale ${p.value}, formato atteso: ${p.expected}.` }, lang);
    case "conflicting_fields":
      return pickLocaleValue({ fr: `${issue.path} et ${p.other} sont donnés tous les deux. Gardez l'un des deux.`, en: `Both ${issue.path} and ${p.other} are given. Keep one of them.`, it: `${issue.path} e ${p.other} sono indicati entrambi. Tienine solo uno.` }, lang);
    case "time_needs_road_distance":
      return pickLocaleValue({ fr: `${issue.path} demande une distance sur route (5K, 10K, semi, marathon), pas ${p.distance}. Utilisez pace, ou rien.`, en: `${issue.path} needs a road distance (5K, 10K, semi, marathon), not ${p.distance}. Use pace instead, or nothing.`, it: `${issue.path} richiede una distanza su strada (5K, 10K, semi, marathon), non ${p.distance}. Usa pace, oppure niente.` }, lang);
    case "default_applied": {
      const label = pickLocaleValue(DEFAULTED[issue.path], lang, issue.path);
      const value = pickLocaleValue(VALUES[String(p.value)], lang, String(p.value));
      return pickLocaleValue({ fr: `${label}, valeur par défaut : ${value}.`, en: `${label}, defaulting to ${value}.`, it: `${label}, valore predefinito: ${value}.` }, lang);
    }
  }
}

/** Plain-text report an agent can act on, one issue per line, English. */
export function formatIssueReport(errors: readonly ImportIssue[], warnings: readonly ImportIssue[] = []): string {
  const lines = [
    "Zoned rejected the /plan/import payload. Fix every error below and send a new link.",
    ...errors.map((e) => `- error ${e.code}${e.path ? ` at ${e.path}` : ""}: ${describeIssue(e, "en")}`),
    ...warnings.map((w) => `- warning ${w.code}${w.path ? ` at ${w.path}` : ""}: ${describeIssue(w, "en")}`),
  ];
  return lines.join("\n");
}
