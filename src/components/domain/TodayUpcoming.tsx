import { CategoryIcon } from "@/components/domain/CategoryIcon";
import { useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ArrowRight, Plus } from "@/components/icons";
import { ZoneBar, formatDurationMinutes, toZoneBarBlocks } from "@/components/visualization";
import { useRadioRail } from "@/hooks/useRadioRail";
import { useWorkout } from "@/hooks/useWorkouts";
import { activityKindOf } from "@/lib/activitySession";
import { dateFromIso, sessionHref, type SessionRef, type UpcomingWeek } from "@/lib/cockpit";
import { useDateLocale, usePickLang, usePickLocale } from "@/lib/i18n-utils";
import { SESSION_TYPE_LABELS } from "@/lib/labels";
import { planSessionWorkout } from "@/lib/planSessionWorkout";
import { useSharedTransition } from "@/lib/sharedTransition";
import { convertDistance, getDistanceUnit } from "@/lib/units";
import { isStrengthWorkout } from "@/types";
import type { PlanSession } from "@/types/plan";
import type { UnitSystem } from "@/types/settings";

const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

interface Props {
  week: UpcomingWeek;
  /** Jours d'ici le lundi de la source. */
  daysUntilStart: number;
  isWeek: boolean;
  href: string;
  unit: UnitSystem;
  linkState: (session: PlanSession, ref: SessionRef | undefined) => object;
  /** Ouvrir la feuille Ajouter ; absent, les raccourcis sont éteints dans les réglages. */
  onAdd?: () => void;
}

/**
 * Le cockpit d'un plan, ou d'une semaine, qui n'a pas encore commencé : quand
 * il commence, la première semaine à parcourir, la séance du jour choisi, et
 * le chemin jusqu'à la course. Un seul vermillon, ouvrir le plan.
 *
 * Le compte à rebours vise la première séance, pas le lundi : c'est elle qu'on
 * attend, et le lundi est souvent un jour de repos.
 */
export function TodayUpcoming({ week, daysUntilStart, isWeek, href, unit, linkState, onAdd }: Props) {
  const { t } = useTranslation("today");
  const locale = useDateLocale();
  const [day, setDay] = useState<number>(week.first);
  const railRef = useRef<HTMLDivElement>(null);
  const rail = useRadioRail<number>({ items: DAYS, value: day, onChange: setDay, railRef });

  const letters = t("week.letters").split(",");
  const names = t("week.dayNames").split(",");
  const format = (date: Date, options: Intl.DateTimeFormatOptions) => date.toLocaleDateString(locale, options);
  const kind = isWeek ? "week" : "plan";

  const first = dateFromIso(week.days[week.first].date);
  const monday = dateFromIso(week.days[0].date);
  const sunday = dateFromIso(week.days[6].date);
  // Le lundi de la SOURCE, qui précède celui affiché si la semaine 1 est vide.
  const start = new Date(monday);
  start.setDate(start.getDate() - 7 * (week.weekNumber - 1));

  const title =
    daysUntilStart === 1
      ? t(`upcoming.${kind}.tomorrow`)
      : t(`upcoming.${kind}.${daysUntilStart < 7 ? "weekday" : "date"}`, {
          day: format(start, { weekday: "long" }),
          date: format(start, { day: "numeric", month: "long" }),
        });

  const minutes = week.days.map((d) => d.sessions.reduce((n, s) => n + (s.estimatedDurationMin ?? 0), 0));
  const longest = Math.max(1, ...minutes);
  const peak = Math.max(1, ...week.weeks);
  const chosen = week.days[day];
  const range =
    monday.getMonth() === sunday.getMonth()
      ? t("upcoming.range", { from: monday.getDate(), to: format(sunday, { day: "numeric", month: "long" }) })
      : t("upcoming.range", {
          from: format(monday, { day: "numeric", month: "short" }),
          to: format(sunday, { day: "numeric", month: "short" }),
        });

  return (
    <div className="zn-tup">
      <header className="zn-tup__head">
        <h1 className="zn-display zn-tup__title" data-level="3">
          {title}
        </h1>
        <p className="zn-tup__lede">
          {t("upcoming.first", {
            count: week.daysToFirst,
            day: format(first, { weekday: "long", day: "numeric", ...(daysUntilStart >= 7 ? { month: "long" } : {}) }),
          })}
        </p>
      </header>

      <div className="zn-tup__week">
        <p className="zn-tup__line zn-mono">
          <span>
            {isWeek ? t("resume.inWeek") : t("upcoming.position", { n: week.weekNumber, total: week.weeks.length })}
          </span>
          <span>{range}</span>
        </p>
        <div
          ref={railRef}
          className="zn-tup__days"
          role="radiogroup"
          aria-label={t("upcoming.group")}
          onKeyDown={rail.onKeyDown}
        >
          {week.days.map((d, index) => (
            <button
              key={d.date}
              type="button"
              role="radio"
              aria-checked={index === day}
              tabIndex={index === day ? 0 : -1}
              className="zn-tup__day"
              aria-label={[
                `${names[index]} ${dateFromIso(d.date).getDate()}`,
                d.sessions.length === 0
                  ? t("week.rest")
                  : t("week.day", { count: d.sessions.length, minutes: formatDurationMinutes(minutes[index]) }),
              ].join(", ")}
              onClick={() => setDay(index)}
            >
              <span className="zn-tup__track">
                <span
                  className="zn-tup__bar"
                  data-rest={d.sessions.length === 0 || undefined}
                  style={{ "--part": minutes[index] / longest } as CSSProperties}
                />
              </span>
              <span>{letters[index]}</span>
              <span className="zn-tup__num">{dateFromIso(d.date).getDate()}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="zn-tup__card" aria-live="polite">
        <p className="zn-tup__line zn-mono">
          {format(dateFromIso(chosen.date), { weekday: "long", day: "numeric", month: "long" })}
        </p>
        {chosen.sessions.length === 0 ? (
          <>
            <p className="zn-tup__name">{t("upcoming.rest")}</p>
            <p className="zn-tup__size">{t("upcoming.restLine")}</p>
          </>
        ) : (
          chosen.sessions.map((session, index) => (
            <UpcomingSession
              key={`${chosen.date}-${index}`}
              session={session}
              state={linkState(session, chosen.refs[index])}
              unit={unit}
            />
          ))
        )}
      </div>

      <div className="zn-tup__actions">
        <Button asChild size="lg" className="zn-tup__cta">
          <Link to={href}>
            {t(isWeek ? "resume.openWeek" : "resume.openPlan")}
            <ArrowRight />
          </Link>
        </Button>
        {onAdd && (
          <div className="zn-tup__before">
            <p className="zn-tup__before-title">{t("upcoming.before")}</p>
            <Button type="button" variant="outline" className="zn-cockpit__add" onClick={onAdd}>
              <Plus size={16} />
              {t("add.button")}
            </Button>
          </div>
        )}
      </div>

      {week.weeks.length > 1 && (
        <div className="zn-tup__plan">
          <p className="zn-tup__line zn-mono">
            <span>{t("upcoming.weeks", { count: week.weeks.length })}</span>
            {week.race && (
              <span>
                {t("upcoming.race", {
                  date: format(week.race.date, { weekday: "short", day: "numeric", month: "short" }),
                  days: week.race.days,
                })}
              </span>
            )}
          </p>
          <div className="zn-tup__weeks" aria-hidden="true">
            {week.weeks.map((min, index) => (
              <span
                key={index}
                data-first={index + 1 === week.weekNumber || undefined}
                style={{ "--part": min / peak } as CSSProperties}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Une séance du jour choisi : son nom mène à elle, quand elle a une page. */
function UpcomingSession({ session, state, unit }: { session: PlanSession; state: object; unit: UnitSystem }) {
  const { t } = useTranslation(["today", "plan"]);
  const pickLocale = usePickLocale();
  const pick = usePickLang();
  const { workout } = useWorkout(session.workoutId.startsWith("__") ? undefined : session.workoutId);
  const href = sessionHref(session);
  const origin = useSharedTransition(href, "wk", session.workoutId, ".zn-tup__name", ".zn-tup__session", state);

  const activity = activityKindOf(session.workoutId)?.kind;
  const type = SESSION_TYPE_LABELS[session.sessionType];
  const name = workout
    ? pick(workout, "name")
    : activity
      ? t(`plan:activity.${activity}`)
      : type
        ? pickLocale(type)
        : session.sessionType;
  const km = session.targetDistanceKm ?? 0;
  const size = [
    session.estimatedDurationMin > 0 ? formatDurationMinutes(session.estimatedDurationMin) : null,
    km > 0
      ? t("today:facts.distance", { km: Math.round(convertDistance(km, unit)), unit: getDistanceUnit(unit) })
      : null,
  ].filter(Boolean);
  const blocks = useMemo(
    () => (workout && !isStrengthWorkout(workout) ? toZoneBarBlocks(planSessionWorkout(workout, session)) : []),
    [workout, session],
  );
  const linked = !session.workoutId.startsWith("__");

  return (
    <div className="zn-tup__session">
      <p className="zn-tup__name zn-category-label">
        <span className="zn-category-slot">{workout && <CategoryIcon category={workout.category} size="sm" />}</span>
        {linked ? (
          <Link to={href} state={state} onClick={origin}>
            {name}
          </Link>
        ) : (
          name
        )}
      </p>
      {size.length > 0 && (
        <p className="zn-tup__size">
          {size.map((part) => (
            <span key={part}>{part}</span>
          ))}
        </p>
      )}
      {/* La place du profil est tenue dès le premier rendu, sauf pour ce qui n'en a pas. */}
      {linked && session.sessionType !== "strength" && (
        <div className="zn-tup__profile">{blocks.length > 0 && <ZoneBar blocks={blocks} decorative />}</div>
      )}
    </div>
  );
}
