import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";
import { ArrowRight, Check } from "@/components/icons";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { buildComposeTimeline, openingRows, overlapWeeks, shortSourceName } from "@/lib/todayComposeTimeline";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useQuietInitialFocus } from "@/hooks/useQuietInitialFocus";
import { getPlanMonday, isoDateOnly } from "@/lib/planDates";
import { mergeWeekIntoPlan, type MergeWeekMode } from "@/lib/planStorage";
import {
  byNewest,
  layerFor,
  mondayOf,
  placeWeek,
  planWeekAt,
  removeLayer,
  resolveTodaySources,
  sourcePosition,
  toggleFollow,
  type TodayComposition,
  type TodayLayer,
  type TodaySource,
} from "@/lib/todayComposition";
import { getDateLocale, inReaderLanguage, usePickLang } from "@/lib/i18n-utils";
import type { TrainingPlan } from "@/types/plan";
import { raceDateOf } from "@/lib/planUtils";

/** Plans and weeks share the calendar, while keeping their own follow actions. */
export function TodayComposePanel({
  open,
  onOpenChange,
  plans,
  composition,
  onChange,
  onPlansChanged,
  lookedAt,
  today,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plans: readonly TrainingPlan[];
  composition: TodayComposition;
  onChange: (next: TodayComposition) => void;
  /** Un plan a été réécrit (fusion) : l'appelant relit ses plans. */
  onPlansChanged?: () => void;
  /** Le jour regardé dans le cockpit : une semaine se pose sur SA semaine. */
  lookedAt: Date;
  today: Date;
}) {
  const pickLang = usePickLang();
  const { t } = useTranslation("today");
  const desk = useMediaQuery("(min-width: 900px)");

  /* La semaine dont la fusion est en train de se décider, ajouter ou
     remplacer : la question ne se pose qu'une fois le geste demandé. */
  const [merging, setMerging] = useState<string | null>(null);
  const active = useMemo(
    () => new Set(resolveTodaySources(plans, composition, today).map((s) => s.plan.id)),
    [plans, composition, today],
  );

  const lookedMonday = useMemo(() => mondayOf(lookedAt), [lookedAt]);
  const lookedIso = isoDateOnly(lookedMonday);

  /* Les plans qui ont encore quelque chose à montrer : en cours ou à venir.
     Un plan terminé n'a plus rien à poser dans le cockpit, il n'est pas dans
     la liste, sa page reste sous Mes plans. */
  const planRows = useMemo(() => {
    const rows: TrainingPlan[] = [];
    const midnight = new Date(today);
    midnight.setHours(0, 0, 0, 0);
    for (const plan of [...plans].filter((p) => p.config.isSingleWeek !== true).sort(byNewest)) {
      const source: TodaySource = { plan, isWeek: false, monday: getPlanMonday(plan), explicit: false };
      const position = sourcePosition(source, midnight);
      if (position || source.monday > midnight) rows.push(plan);
    }
    return rows;
  }, [plans, today]);

  const weekRows = useMemo(
    () => [...plans].filter((p) => p.config.isSingleWeek === true).sort(byNewest),
    [plans],
  );

  /* Le plan sur lequel une semaine POSÉE tombe, et sa semaine à lui : c'est
     là qu'elle peut se fusionner. Une semaine posée hors de tout plan n'a
     rien où se fondre, et le geste ne s'affiche pas. */
  const mergeTarget = (anchor: string): { plan: TrainingPlan; weekNumber: number } | null => {
    const [y, m, d] = anchor.split("-").map(Number);
    return planWeekAt(planRows.filter(plan => active.has(plan.id)), new Date(y, m - 1, d));
  };

  const handleMerge = (week: TrainingPlan, mode: MergeWeekMode) => {
    const layer = layerFor(composition, week.id);
    const target = mergeTarget(layer?.anchor ?? isoDateOnly(getPlanMonday(week)));
    if (!target) return;
    const name = pickLang(week, "name");
    const ok = mergeWeekIntoPlan(target.plan.id, target.weekNumber, week.id, mode, {
      label: t("today:compose.mergeLabel", { week: name, n: target.weekNumber, lng: "fr" }),
      labelEn: t("today:compose.mergeLabel", { week: name, n: target.weekNumber, lng: "en" }),
      ...inReaderLanguage("label", t("today:compose.mergeLabel", { week: name, n: target.weekNumber })),
    });
    setMerging(null);
    if (!ok) {
      toast.error(t("today:compose.mergeFailed"));
      return;
    }
    // Fusionnée, la semaine n'a plus à se lire à côté : elle est DANS le plan.
    onChange(removeLayer(composition, week.id));
    onPlansChanged?.();
    toast.success(t("today:compose.mergeDone"));
  };

  const formatMonday = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(getDateLocale(), {
      day: "numeric",
      month: "short",
    });
  };

  const rows = [...planRows, ...weekRows];
  const timeline = buildComposeTimeline(rows.map(plan => {
    const followed = active.has(plan.id);
    const anchor = layerFor(composition, plan.id)?.anchor;
    return {
      plan,
      followed,
      monday: plan.config.isSingleWeek
        ? followed
          ? anchor ? new Date(`${anchor}T00:00:00`) : getPlanMonday(plan)
          : lookedMonday
        : undefined,
    };
  }), today);

  /* L'ordre de la liste se lit à l'ouverture et tient jusqu'à la fermeture :
     la ligne que l'on vient de basculer reste sous le doigt. */
  const [list, setList] = useState(() => ({ open: false, rows: openingRows(timeline) }));
  if (list.open !== open) setList({ open, rows: open ? openingRows(timeline) : list.rows });
  const listed = list.rows.flatMap(({ id, count }) => {
    const interval = timeline.intervals.find(row => row.plan.id === id);
    return interval ? [{ ...interval, count }] : [];
  });

  /* La couche de chaque ligne avant sa dernière bascule, oubliée à l'ouverture. */
  const previous = useRef(new Map<string, { layer: TodayLayer | undefined }>());
  useLayoutEffect(() => {
    if (open) previous.current.clear();
  }, [open]);

  const toggle = (plan: TrainingPlan, button: HTMLElement) => {
    const next = toggleFollow(plans, composition, plan, !active.has(plan.id), lookedMonday, today, previous.current.get(plan.id));
    previous.current.set(plan.id, { layer: layerFor(composition, plan.id) });
    const top = button.getBoundingClientRect().top;
    flushSync(() => onChange(next));
    // La frise peut gagner une ligne : le défilement rend le bouton à sa place.
    const sheet = button.closest("dialog");
    if (sheet) sheet.scrollTop += button.getBoundingClientRect().top - top;
  };

  /* Et quand la frise perd une ligne, en haut de la feuille, il n'y a rien à
     défiler : sa hauteur ne redescend pas avant la prochaine ouverture. */
  // ponytail: la hauteur retenue survit à un redimensionnement, à relâcher au `resize` si cela se voit.
  const header = useRef<HTMLDivElement>(null);
  useQuietInitialFocus(header, open);
  const overview = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = overview.current;
    if (element) element.style.minBlockSize = `${element.getBoundingClientRect().height}px`;
  });

  const formatDate = (date: Date) => formatMonday(isoDateOnly(date));
  const sourceName = (plan: TrainingPlan) => pickLang(plan, "name").replace(/^Plan\s+/i, "");
  const shortName = (plan: TrainingPlan) => shortSourceName(plan, pickLang(plan, "name"),
    distance => t(`today:compose.distance.${distance}`));
  const followed = timeline.intervals.filter(row => row.followed);
  const meta = (plan: TrainingPlan) => {
    const interval = timeline.intervals.find(row => row.plan.id === plan.id)!;
    if (plan.config.isSingleWeek) {
      const count = plan.weeks.reduce((sum, week) => sum + week.sessions.length, 0);
      return t("today:compose.weekSummary", {
        period: active.has(plan.id) ? t("today:compose.weekOf", { date: formatDate(interval.start) }) : t("today:compose.week"),
        sessions: t("today:compose.sessions", { count }),
      });
    }
    return t("today:compose.planStarts", { count: plan.totalWeeks, date: formatDate(interval.start) });
  };
  const sample = (plan?: TrainingPlan) => <i aria-hidden="true" className="zn-compose__sample" data-kind={plan ? plan.config.isSingleWeek ? "week" : "plan" : "empty"} />;
  const cumulative = timeline.cumulativeWeeks[0];
  const summary = [
    cumulative ? t(isoDateOnly(cumulative.monday) === isoDateOnly(timeline.start) ? "today:compose.cumulativeCurrent" : "today:compose.cumulative", { date: formatDate(cumulative.monday), count: cumulative.sources.length }) : null,
    timeline.followedEnd && isoDateOnly(timeline.followedEnd) >= isoDateOnly(today) ? t("today:compose.followedUntil", { date: formatDate(timeline.followedEnd) }) : null,
  ].filter(Boolean).join(" ");
  const figureLabel = timeline.columns.map(column => t("today:compose.column", {
    date: column.monday.toLocaleDateString(getDateLocale(), { day: "numeric", month: "long", year: "numeric" }),
    sources: column.sources.length ? column.sources.map(source => sourceName(source.plan)).join(", ") : t("today:compose.nothingFollowed"),
  })).join(". ");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {/* Le focus se pose sur la tête : sur le premier bouton, son anneau
          désignait une ligne que personne n'avait choisie. */}
      <SheetContent side={desk ? "right" : "bottom"} className="zn-compose" initialFocus={header}>
        <SheetHeader ref={header} tabIndex={-1}>
          <SheetTitle>{t("today:compose.title")}</SheetTitle>
          <SheetDescription>{t("today:compose.body")}</SheetDescription>
        </SheetHeader>

        <div ref={overview}>
          <figure className="zn-compose__timeline" role="img" aria-label={figureLabel}>
            <div className="zn-compose__timeline-heading" aria-hidden="true">
              <h3 className="zn-kicker zn-kicker--xs">{t("today:compose.nextWeeks", { count: timeline.columns.length })}</h3>
              <span className="zn-mono">{t("today:compose.mondays")}</span>
            </div>
            <div className="zn-compose__columns" aria-hidden="true">
              {timeline.columns.map((column, index) => (
                <div className="zn-compose__column" key={isoDateOnly(column.monday)}>
                  <span className="zn-compose__month">
                    {column.month && column.month.toLocaleDateString(getDateLocale(), { month: "short" })}
                  </span>
                  <div className="zn-compose__week" data-current={index === 0 || undefined}>
                    <span className="zn-compose__stack">
                      {column.sources.length ? column.sources.map(source => <span key={source.plan.id}>{sample(source.plan)}</span>) : sample()}
                    </span>
                    <span className="zn-compose__day">{column.monday.getDate()}</span>
                  </div>
                </div>
              ))}
            </div>
            <figcaption className="zn-compose__legend" aria-hidden="true">
              {followed.map(source => <span key={source.plan.id}>{sample(source.plan)}{shortName(source.plan)}</span>)}
              <span>{sample()}{t("today:compose.nothingFollowed")}</span>
            </figcaption>
          </figure>
          {summary && <p className="zn-compose__summary">{summary}</p>}
        </div>

        <section className="zn-compose__group">
          <h3 className="zn-kicker zn-kicker--xs">{t("today:compose.listTitle")}</h3>
          {listed.length === 0 ? <p className="zn-body zn-muted">{t("today:compose.emptyGroup")}</p> : (
            <ul className="zn-compose__list">
              {listed.map(row => {
                const { plan } = row;
                const on = row.followed;
                const name = sourceName(plan);
                const isWeek = plan.config.isSingleWeek === true;
                const layer = layerFor(composition, plan.id);
                const anchor = layer?.anchor ?? isoDateOnly(row.start);
                const target = isWeek && on ? mergeTarget(anchor) : null;
                const position = !isWeek ? sourcePosition({ plan, isWeek: false, monday: row.start, explicit: false }, today) : null;
                const progress = on && position ? t("today:compose.progress", { n: position.weekNumber, total: plan.totalWeeks }) : null;
                return (
                  <li key={plan.id} className="zn-compose__row" data-followed={on}>
                    <div className="zn-compose__row-head">
                      {sample(plan)}
                      <div className="zn-compose__label">
                        <span className="zn-compose__name">{name}</span>
                        <span className="zn-compose__status">{meta(plan)}</span>
                        {row.count > 1 && <span className="zn-compose__status">{t("today:compose.identicalPlans", { count: row.count })}</span>}
                        {!on && followed.map(source => {
                          const count = overlapWeeks(row, source);
                          return count > 0 && <span className="zn-compose__overlap" key={source.plan.id}>{t("today:compose.overlap", { name: shortName(source.plan), count })}</span>;
                        })}
                      </div>
                      <Button variant="outline" size="sm" className="zn-compose__follow" aria-pressed={on} aria-label={t("today:compose.switchPlan", { name })} onClick={event => toggle(plan, event.currentTarget)}>
                        {/* Les trois libellés occupent la même case : la largeur ne saute pas. */}
                        <span data-label="follow">{t("today:compose.follow")}</span>
                        <span data-label="following"><Check size={16} />{t("today:compose.following")}</span>
                        <span data-label="unfollow">{t("today:compose.unfollow")}</span>
                      </Button>
                    </div>
                    {progress && <>
                      <div className="zn-compose__progress" role="img" aria-label={progress}>
                        {Array.from({ length: plan.totalWeeks }, (_, index) => <span key={index} className="zn-compose__cell" data-state={index + 1 < position!.weekNumber ? "past" : index + 1 === position!.weekNumber ? "current" : "future"} />)}
                      </div>
                      <div className="zn-compose__progress-labels">
                        <span>{progress}</span>
                        {raceDateOf(plan) && <span>{t("today:compose.raceOn", { date: formatMonday(raceDateOf(plan)!) })}</span>}
                      </div>
                    </>}
                    {on && isWeek && anchor !== lookedIso && <Button variant="link" size="sm" className="zn-compose__action" onClick={() => onChange(placeWeek(composition, plan.id, lookedMonday))}>{t("today:compose.moveHere", { date: formatDate(lookedMonday) })}</Button>}
                    {target && <div className="zn-compose__merge">
                      {merging === plan.id ? <>
                        <Button variant="outline" size="sm" onClick={() => handleMerge(plan, "add")}>{t("today:compose.mergeAdd")}</Button>
                        <Button variant="outline" size="sm" onClick={() => handleMerge(plan, "replace")}>{t("today:compose.mergeReplace")}</Button>
                        <Button variant="outline" size="sm" onClick={() => setMerging(null)}>{t("today:compose.mergeCancel")}</Button>
                      </> : <Button variant="link" size="sm" className="zn-compose__action" onClick={() => setMerging(plan.id)}>{t("today:compose.merge", { plan: shortName(target.plan), n: target.weekNumber })}</Button>}
                    </div>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Deux sorties, vers les ateliers : une semaine composée depuis ici
            se pose d'elle-même sur la semaine regardée, c'est ce que `placeOn`
            transporte. */}
        <nav className="zn-compose__exits">
          <Link
            to="/weeks/new"
            state={{ placeOn: lookedIso }}
            className="zn-compose__exit"
            onClick={() => onOpenChange(false)}
          >
            {t("today:compose.newWeek")}
            <ArrowRight />
          </Link>
          <Link to="/plan/new" className="zn-compose__exit" onClick={() => onOpenChange(false)}>
            {t("today:compose.newPlan")}
            <ArrowRight />
          </Link>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
