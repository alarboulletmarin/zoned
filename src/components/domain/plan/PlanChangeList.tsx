import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import { getWorkoutById } from "@/data/workouts";
import { withSport } from "@/data/race-recovery";
import { activityKindOf } from "@/lib/activitySession";
import { formatDate, usePickLang } from "@/lib/i18n-utils";
import { addDaysToDate, getPlanMonday, isoDateOnly } from "@/lib/planDates";
import type { AnyWorkoutTemplate } from "@/types";
import type { AutoChange, TrainingPlan } from "@/types/plan";

/** "jeu. 5 févr.", with the year when it is not this one. */
export function formatChangeDate(date: string): string {
  const year = date.slice(0, 4) === String(new Date().getFullYear()) ? undefined : "numeric";
  return formatDate(date, { weekday: "short", day: "numeric", month: "short", year });
}

/** Names of the sessions `ids` stand for, an ellipsis while they load. */
function useSessionNames(ids: string[]): (id: string) => string {
  const { t } = useTranslation("plan");
  const pick = usePickLang();
  const [templates, setTemplates] = useState<Record<string, AnyWorkoutTemplate | null>>({});
  const key = [...new Set(ids)].sort().join(" ");

  useEffect(() => {
    let cancelled = false;
    const wanted = key.split(" ").filter((id) => id && !activityKindOf(id));
    Promise.all(wanted.map(async (id) => [id, (await getWorkoutById(id)) ?? null] as const))
      .then((pairs) => {
        if (!cancelled) setTemplates(Object.fromEntries(pairs));
      })
      .catch((error) => console.error("Session names failed to load", error));
    return () => {
      cancelled = true;
    };
  }, [key]);

  return (id) => {
    const activity = activityKindOf(id);
    if (activity) return t(`activity.${activity.kind}`);
    const workout = templates[id];
    if (workout === undefined) return "\u2026";
    // "Recovery ride" alone does not say it is a bike: the sport comes first.
    const sport = id.startsWith("CYC-") ? "cycling" : id.startsWith("SWM-") ? "swimming" : undefined;
    return withSport(workout ? pick(workout, "name") : id, sport, t);
  };
}

/** What differs in the sessions, week by week, each change dated. */
export function PlanChangeList({ plan, changes }: { plan: TrainingPlan; changes: AutoChange[] }) {
  const { t } = useTranslation("plan");
  const nameOf = useSessionNames(changes.flatMap((c) => [c.workoutId ?? "", c.toWorkoutId ?? ""]));
  const monday = isoDateOnly(getPlanMonday(plan));
  const dayOf = (week: number, day: number) => formatChangeDate(addDaysToDate(monday, (week - 1) * 7 + day));
  const weeks = [...new Set(changes.map((c) => c.weekNumber))].sort((a, b) => a - b);

  function lines(change: AutoChange): string[] {
    const from = nameOf(change.workoutId ?? "");
    const day = dayOf(change.weekNumber, change.toDay ?? 0);
    const duration = formatDurationMinutes(change.toDurationMin ?? 0);
    const resized = () =>
      t("adaptPlan.change.resized", { from, duration, was: formatDurationMinutes(change.fromDurationMin ?? 0) });
    switch (change.kind) {
      case "removed":
        return [t("adaptPlan.change.removed", { from })];
      case "moved": {
        const moved = t("adaptPlan.change.moved", { from, day });
        return change.toDurationMin === change.fromDurationMin ? [moved] : [moved, resized()];
      }
      case "swapped": {
        const key = change.toDay === change.fromDay ? "swapped" : "swappedMoved";
        return [t(`adaptPlan.change.${key}`, { from, to: nameOf(change.toWorkoutId ?? ""), duration, day })];
      }
      default:
        return [resized()];
    }
  }

  return (
    <div className="zn-changes">
      {weeks.map((week) => (
        <section key={week}>
          <h4 className="zn-kicker zn-kicker--xs zn-changes__week">{t("adaptation.weekN", { week })}</h4>
          <ul className="zn-changes__list">
            {changes
              .filter((c) => c.weekNumber === week)
              .map((change, i) => (
                <li key={i} className="zn-changes__item">
                  <span className="zn-changes__day">{dayOf(week, change.fromDay ?? 0)}</span>
                  {lines(change).map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
