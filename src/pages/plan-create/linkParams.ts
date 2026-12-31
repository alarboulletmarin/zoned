import type { PlanForm } from "@/lib/planCreate";
import { addDaysToDate } from "@/lib/planDates";
import { RACE_DISTANCE_META, type RaceDistance } from "@/types/plan";
import { practiceFromRaceDistance } from "@/types/practice";
import { DAYS_PER_WEEK_OPTIONS } from "./constants";

/** Les réponses qu'un lien peut porter : `/plan/new?distance=10K&date=2027-05-30&days=3`. */
export const LINK_PARAMS = ["distance", "date", "days"] as const;

/**
 * Le parcours, avec les réponses du lien. Chacune est vérifiée seule : une
 * valeur fausse est ignorée, la question reste alors à poser. Une date trop
 * proche est gardée : l'écran de la date dit pourquoi elle ne convient pas.
 */
export function formForLink(form: PlanForm, params: URLSearchParams, today: string): PlanForm {
  const distance = params.get("distance");
  if (!distance || !Object.hasOwn(RACE_DISTANCE_META, distance)) return form;
  const raceDistance = distance as RaceDistance;
  const date = params.get("date") ?? "";
  const days = DAYS_PER_WEEK_OPTIONS.find((n) => String(n) === params.get("days"));
  return {
    ...form,
    planPurpose: "race",
    raceDistance,
    practice: practiceFromRaceDistance(raceDistance),
    ...(isDay(date) && date >= today ? { raceDate: date } : {}),
    ...(days ? { daysPerWeek: days } : {}),
  };
}

/** Un vrai jour du calendrier : le 31 février n'en est pas un. */
function isDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && addDaysToDate(value, 0) === value;
}
