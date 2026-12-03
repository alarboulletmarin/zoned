import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";
import { ArrowRight, ChevronDown } from "@/components/icons";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { buildComposeTimeline, visibleTimelineMonths } from "@/lib/todayComposeTimeline";
import { Switch } from "@/components/ui/switch";
import { addDaysToDate, getPlanMonday, isoDateOnly } from "@/lib/planDates";
import { mergeWeekIntoPlan, type MergeWeekMode } from "@/lib/planStorage";
import {
  byNewest,
  layerFor,
  mondayOf,
  placeWeek,
  planWeekAt,
  removeLayer,
  resolveTodaySources,
  setLayerEnabled,
  sourcePosition,
  type TodayComposition,
  type TodaySource,
} from "@/lib/todayComposition";
import { getDateLocale, usePickLang } from "@/lib/i18n-utils";
import type { TrainingPlan } from "@/types/plan";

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
  const { t } = useTranslation(["today", "library"]);

  /* La semaine dont la fusion est en train de se décider, ajouter ou
     remplacer : la question ne se pose qu'une fois le geste demandé. */
  const [merging, setMerging] = useState<string | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const [chartWidth, setChartWidth] = useState(0);
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !open) return;
    const measure = () => setChartWidth(chart.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(chart);
    return () => observer.disconnect();
  }, [open]);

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
    return planWeekAt(planRows, new Date(y, m - 1, d));
  };

  const handleMerge = (week: TrainingPlan, mode: MergeWeekMode) => {
    const layer = layerFor(composition, week.id);
    const target = layer?.anchor ? mergeTarget(layer.anchor) : null;
    if (!target) return;
    const name = pickLang(week, "name");
    const ok = mergeWeekIntoPlan(target.plan.id, target.weekNumber, week.id, mode, {
      label: t("today:compose.mergeLabel", { week: name, n: target.weekNumber, lng: "fr" }),
      labelEn: t("today:compose.mergeLabel", { week: name, n: target.weekNumber, lng: "en" }),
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
        ? anchor
          ? new Date(`${anchor}T00:00:00`)
          : followed ? getPlanMonday(plan) : lookedMonday
        : undefined,
    };
  }), today);
  const availableOverlaps = timeline.intervals.filter(row => !row.followed && !row.plan.config.isSingleWeek).flatMap(a =>
    timeline.intervals.filter(b => b.followed && !b.plan.config.isSingleWeek).flatMap(b => {
      const start = new Date(Math.max(a.start.getTime(), b.start.getTime()));
      const end = new Date(Math.min(a.end.getTime(), b.end.getTime()));
      return start < end ? [{ a: a.plan, b: b.plan, start, end }] : [];
    }));
  const formatDate = (date: Date) => formatMonday(isoDateOnly(date));
  const timelineName = (plan: TrainingPlan) => {
    const name = pickLang(plan, "name").replace(/^Plan\s+/i, "");
    return plan.config.raceDate && plan.config.raceDistance && !plan.config.isSingleWeek
      ? `${t(`today:compose.distance.${plan.config.raceDistance}`)} ${formatMonday(plan.config.raceDate)}`
      : name;
  };

  const names = new Set<string>();
  const duplicateIds = new Set<string>();
  // Match by displayed name across both sections, including nonadjacent copies.
  for (const plan of [true, false].flatMap(on => rows.filter(row => active.has(row.id) === on))) {
    const name = pickLang(plan, "name");
    if (names.has(name)) duplicateIds.add(plan.id);
    names.add(name);
  }
  const meta = (plan: TrainingPlan) => {
    const interval = timeline.intervals.find(row => row.plan.id === plan.id)!;
    if (plan.config.isSingleWeek) {
      const count = plan.weeks.reduce((sum, week) => sum + week.sessions.length, 0);
      return `${active.has(plan.id) ? t("today:compose.weekOf", { date: formatDate(interval.start) }) : t("today:compose.week")} · ${t("today:compose.sessions", { count })}`;
    }
    const timing = active.has(plan.id)
      ? t("today:compose.planRange", { count: plan.totalWeeks, from: formatDate(interval.start), to: formatMonday(addDaysToDate(isoDateOnly(interval.end), -1)) })
      : t("today:compose.planStarts", { count: plan.totalWeeks, date: formatDate(interval.start) });
    return plan.config.raceDate
      ? `${timing} · ${t("today:compose.raceOn", { date: formatMonday(plan.config.raceDate) })}`
      : timing;
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="zn-compose">
        <SheetHeader>
          <SheetTitle>{t("today:compose.title")}</SheetTitle>
          <SheetDescription>{t("today:compose.body")}</SheetDescription>
        </SheetHeader>

        <figure className="zn-compose__timeline">
          <div className="zn-compose__timeline-scroll" tabIndex={0} role="region" aria-label={t("today:compose.timeline")}>
            <div className="zn-compose__chart" ref={chartRef}>
              <svg className="zn-compose__months zn-mono" aria-hidden="true">
                {visibleTimelineMonths(timeline.months, chartWidth).map(month => (
                  <text key={isoDateOnly(month.date)} x={`${month.left}%`} y="11">
                    {month.date.toLocaleDateString(getDateLocale(), { month: "short" })}
                  </text>
                ))}
              </svg>
              <div className="zn-compose__tracks">
                <svg className="zn-compose__calendar" aria-hidden="true">
                  {timeline.gaps.map(gap => (
                    <foreignObject key={isoDateOnly(gap.start)} x={`${gap.left}%`} width={`${gap.width}%`} height="100%">
                      <div className="zn-compose__gap" />
                    </foreignObject>
                  ))}
                </svg>
                {[...timeline.tracks].sort((a, b) => Number(b.followed) - Number(a.followed) || a.start.getTime() - b.start.getTime()).map(({ plan, followed, count, ...interval }) => (
                  <div key={plan.id} className="zn-compose__track" data-followed={followed}>
                    <span className="zn-compose__track-name" title={timelineName(plan)}>
                      {timelineName(plan)}{count > 1 && ` ×${count}`}
                      {!followed && ` · ${t("today:compose.trackNotFollowed", { count })}`}
                    </span>
                    <svg className="zn-compose__track-range">
                      <title>{meta(plan)} · {t(followed ? "today:compose.followed" : "today:compose.notFollowed")}</title>
                      {interval.width > 0 && <rect className="zn-compose__bar" data-followed={followed} x={`${interval.left}%`} width={`${interval.width}%`} y="0.75" height="10.5" rx="3" />}
                    </svg>
                  </div>
                ))}
                <svg className="zn-compose__today" aria-hidden="true">
                  <line x1={`${timeline.todayLeft}%`} x2={`${timeline.todayLeft}%`} y1="0" y2="100%" />
                </svg>
                {rows.length === 0 && <p className="zn-compose__timeline-empty zn-mono">{t("today:compose.emptyGroup")}</p>}
              </div>
            </div>
          </div>
          <figcaption className="zn-compose__legend zn-mono">
            <span><i className="zn-compose__legend-today" />{t("today:compose.today")}</span>
            {timeline.gaps.map(gap => <span key={isoDateOnly(gap.start)}>{t("today:compose.gap", {
              from: gap.start.toLocaleDateString(getDateLocale(), { day: "numeric", ...(gap.start.getMonth() !== new Date(gap.end.getTime() - 86400000).getMonth() ? { month: "short" } : {}) }),
              to: formatMonday(addDaysToDate(isoDateOnly(gap.end), -1)),
            })}</span>)}
          </figcaption>
        </figure>

        <div className="zn-compose__groups">
          {[true, false].map(on => {
            const group = rows.filter(plan => active.has(plan.id) === on);
            return (
              <section key={String(on)} className="zn-compose__group">
                <h3 className="zn-kicker zn-kicker--xs">{t(on ? "today:compose.followed" : "today:compose.notFollowed")} · {group.length}</h3>
                {group.length === 0 ? <p className="zn-body zn-muted">{t("today:compose.emptyGroup")}</p> : (
                  <ul className="zn-compose__list">
                    {group.map(plan => {
                      const name = pickLang(plan, "name");
                      const id = `compose-${plan.id}`;
                      const isWeek = plan.config.isSingleWeek === true;
                      const layer = layerFor(composition, plan.id);
                      const anchor = layer?.anchor ?? isoDateOnly(getPlanMonday(plan));
                      const category = isWeek && plan.config.weekCategory
                        ? t(`library:weekly.prebuilt.category.${plan.config.weekCategory}`)
                        : null;
                      const follow = (checked: boolean) => onChange(
                        isWeek && checked ? placeWeek(composition, plan.id, lookedMonday)
                          : setLayerEnabled(composition, plan.id, checked),
                      );
                      return (
                        <li key={plan.id} className="zn-compose__row" data-followed={on}>
                          <div className="zn-compose__label">
                            <label htmlFor={id} className="zn-compose__name">
                              {name}
                              {category && <span className="zn-compose__category zn-mono">{category}</span>}
                            </label>
                            <span className="zn-compose__status zn-mono">
                              {duplicateIds.has(plan.id) ? t("today:compose.sameName") : meta(plan)}
                            </span>
                                {isWeek && on && anchor !== lookedIso && (
                                  <button type="button" className="zn-compose__move" onClick={() => onChange(placeWeek(composition, plan.id, lookedMonday))}>
                                    {t("today:compose.changeWeek")}<ChevronDown size={16} />
                                  </button>
                                )}
                              </div>
                              {on ? (
                                <Switch id={id} checked onCheckedChange={follow} aria-label={t(isWeek ? "today:compose.switchWeek" : "today:compose.switchPlan", { name })} />
                              ) : (
                                <Button id={id} variant="outline" size="sm" onClick={() => follow(true)} aria-label={t(isWeek ? "today:compose.switchWeek" : "today:compose.switchPlan", { name })}>
                                  {t("today:compose.follow")}
                                </Button>
                              )}
                          {isWeek && on && layer?.anchor && (() => {
                            const target = mergeTarget(layer.anchor);
                            if (!target) return null;
                            return (
                              <span className="zn-compose__merge">
                                {merging === plan.id ? (
                                  <>
                                    <button type="button" className="zn-compose__move" onClick={() => handleMerge(plan, "add")}>
                                      {t("today:compose.mergeAdd")}
                                    </button>
                                    <button type="button" className="zn-compose__move" onClick={() => handleMerge(plan, "replace")}>
                                      {t("today:compose.mergeReplace")}
                                    </button>
                                    <button type="button" className="zn-compose__move" onClick={() => setMerging(null)}>
                                      {t("today:compose.mergeCancel")}
                                    </button>
                                  </>
                                ) : (
                                  <button type="button" className="zn-compose__move" onClick={() => setMerging(plan.id)}>
                                    {t("today:compose.merge", {
                                      plan: pickLang(target.plan, "name"),
                                      n: target.weekNumber,
                                    })}
                                  </button>
                                )}
                              </span>
                            );
                          })()}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {!on && <>{availableOverlaps.map(overlap => (
                  <p key={`${overlap.a.id}-${overlap.b.id}`} className="zn-body zn-muted zn-compose__overlap">
                    {t("today:compose.overlap", { a: pickLang(overlap.a, "name"), b: pickLang(overlap.b, "name"), from: formatDate(overlap.start), to: formatMonday(addDaysToDate(isoDateOnly(overlap.end), -1)) })}
                  </p>
                ))}</>}
              </section>
            );
          })}

        </div>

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
