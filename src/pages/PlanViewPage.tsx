import { startNavTransition, markViewReady } from "@/lib/directionalTransition";
import { preloadWorkoutDetail, sharedTransitionName, transitionFrom } from "@/lib/sharedTransition";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Calendar, Check, Pencil } from "@/components/icons";
import { Alert } from "@/components/ui/alert";
import { StorageNote } from "@/components/domain/StorageWarning";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { feltTooHard } from "@/lib/feltTooHard";
import { SEOHead } from "@/components/seo";
import { WeekRings } from "@/components/weekly/WeekRings";
import { ActivityLogPanel } from "@/components/domain/ActivityLogPanel";
import { LastChangePanel } from "@/components/domain/LastChangePanel";
import { PlanAuditPanel } from "@/components/domain/PlanAuditPanel";
import { SessionCompletionPanel } from "@/components/domain/SessionCompletionPanel";
import { WeekSessionSheet, type WeekSessionSheetTarget } from "@/components/domain/WeekSessionSheet";
import { PlanWorkoutPanel, type AddSessionContext } from "@/components/domain/PlanWorkoutPanel";
import { ChangeSessionSheet, type ChangeTarget } from "@/components/domain/plan/ChangeSessionSheet";
import { MoveSessionDialog, type MoveTarget } from "@/components/domain/plan/MoveSessionDialog";
import { PlanDayList, type PlanDayListEditActions } from "@/components/domain/plan/PlanDayList";
import { PlanTitleRow } from "@/components/domain/plan/PlanTitleRow";
import { PlanWeekBar } from "@/components/domain/plan/PlanWeekBar";
import { useWeekPager } from "@/components/domain/plan/useWeekPager";
import { usePlanDrag } from "@/components/domain/plan/usePlanDrag";
import { usePlanEditMode } from "@/components/domain/plan/usePlanEditMode";
import { PlanDialogs, type PlanDialog } from "@/components/domain/plan/PlanDialogs";
import { PlanMenu } from "@/components/domain/plan/PlanMenu";
import { PlanSheet } from "@/components/domain/plan/PlanSheet";
import { PlanSummaryRow } from "@/components/domain/plan/PlanSummaryRow";
import { PlanVmaForm } from "@/components/domain/plan/PlanVmaForm";
import { RaceRecoveryAdvice, RaceRecoveryPanel } from "@/components/domain/plan/RaceRecoveryPanel";
import { WeekDayBars } from "@/components/domain/plan/WeekDayBars";
import { usePlanActions } from "@/components/domain/plan/usePlanActions";
import { getWorkoutById, getWorkoutByIdSync, loadAllWorkouts } from "@/data/workouts";
import { usePlan } from "@/hooks/usePlans";
import { useActivityLog } from "@/hooks/useActivityLog";
import { useJustChanged } from "@/hooks/useJustChanged";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useSettings } from "@/hooks/useSettings";
import { activitiesBetween } from "@/lib/activityStorage";
import { isActivitySession } from "@/lib/activitySession";
import { loadCommutePattern } from "@/lib/athleteProfile";
import { dayStep, staysInPlace } from "@/lib/dayOrder";
import { usePickLang } from "@/lib/i18n-utils";
import { buildPlanCardModel } from "@/lib/planCardModel";
import { getPlanMonday, getSessionCalendarDate, isoDateOnly } from "@/lib/planDates";
import { auditPlan } from "@/lib/planGenerator/audit";
import { withSport } from "@/data/race-recovery";
import { RECOVERY_SESSION_IDS, hasRaceRecovery } from "@/lib/planGenerator/raceRecovery";
import { getAllPlans, undoLastChange } from "@/lib/planStorage";
import { isQualityLongRun, selectWorkout } from "@/lib/planGenerator/selector";
import { typicalMinutes } from "@/lib/rankAlternatives";
import { getCurrentWeek, isPlanEnded, isRecoveryAfterRace, raceWeekNumber } from "@/lib/planUtils";
import { buildPlanWeekModel, defaultPlanWeek, weeksAround } from "@/lib/planWeekModel";
import { OPEN_LAYER, weekForKey } from "@/lib/weekKeys";
import { loadTodayComposition, mondayOf, sourcePosition } from "@/lib/todayComposition";
import { buildWeekRings, resolveRingMetric, type RingMetric } from "@/lib/weekRings";
import { planWeekRange } from "@/lib/weekReview";
import { getWeekResolutionSummary } from "@/lib/weekValidation";
import { isStrengthWorkout, type AnyWorkoutTemplate, type Discipline, type WorkoutTemplate } from "@/types";
import { practiceFromRaceDistance } from "@/types/practice";
import type { PlanSession, TrainingPlan } from "@/types/plan";

const ACTIVITY_LABEL_KEYS: Record<string, string> = {
  __activity_strength__: "strength",
  __activity_cycling__: "cycling",
  __activity_swimming__: "swimming",
  __activity_yoga__: "yoga",
  __activity_rest__: "rest",
  __activity_cross_training__: "cross_training",
  __activity_commute__: "commute",
};

/**
 * La page d'un plan : la semaine.
 *
 * On y lit où l'on en est (semaine N sur M, phase, dates), ce que la semaine
 * représente (sept barres, trois anneaux) et chaque jour l'un sous l'autre,
 * avec son statut. Tout le reste se range derrière trois boutons en haut de
 * page : la feuille Le plan (les semaines et les chiffres), le mode Modifier
 * et le menu ···. Modifier ne change pas de page : la même liste change de
 * mode, sur place (docs/plan-page.md).
 *
 * La semaine vit dans l'URL (`?week=N`), la feuille aussi (`?sheet=plan`).
 */
export function PlanViewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation(["plan", "activity"]);
  const pick = usePickLang();
  const wide = useMediaQuery("(min-width: 1024px)");
  const { settings, setCockpit } = useSettings();

  const [searchParams, setSearchParams] = useSearchParams();
  const weekParam = searchParams.get("week");
  const weekFromUrl = weekParam ? parseInt(weekParam, 10) : null;
  const sheet = searchParams.get("sheet");

  const setParam = useCallback(
    (key: string, value: string | null, replace = true) => {
      // L'adresse réelle, pas celle du dernier rendu : un changement de semaine
      // attend sa transition, et un autre paramètre a pu changer entre-temps.
      const next = new URLSearchParams(window.location.search);
      if (value === null) next.delete(key);
      else next.set(key, value);
      // Une entrée de plus dans l'historique ne remonte pas la page (App.tsx).
      setSearchParams(next, { replace, state: replace ? undefined : { returnScrollY: window.scrollY } });
    },
    [setSearchParams],
  );
  const setWeekParam = useCallback((week: number) => setParam("week", String(week)), [setParam]);

  // Revenir d'une séance remet la page où on l'avait laissée.
  const returnState = location.state as { returnScrollY?: number } | null;
  useEffect(() => {
    if (returnState?.returnScrollY != null) {
      requestAnimationFrame(() => window.scrollTo(0, returnState.returnScrollY!));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const { plan, isLoading, reload } = usePlan(id);
  // Attente : la fiche d'une séance se charge d'avance, le tap n'a pas de survol.
  useEffect(preloadWorkoutDetail, []);
  const actions = usePlanActions(plan ?? null, reload);
  const log = useActivityLog();

  const today = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  // ── Le catalogue des séances du plan ────────────────────────────────
  const [templates, setTemplates] = useState<Record<string, AnyWorkoutTemplate>>({});
  useEffect(() => {
    if (!plan) return;
    const ids = new Set<string>();
    for (const week of plan.weeks) {
      for (const s of week.sessions) if (!s.workoutId.startsWith("__")) ids.add(s.workoutId);
    }
    // L'aperçu d'un bilan nomme des séances que le plan n'a pas encore.
    if (hasRaceRecovery(plan)) for (const wid of RECOVERY_SESSION_IDS) ids.add(wid);
    const missing = [...ids].filter((wid) => !templates[wid]);
    if (missing.length === 0) return;
    let cancelled = false;
    Promise.all(missing.map(async (wid) => [wid, await getWorkoutById(wid)] as const)).then((pairs) => {
      if (cancelled) return;
      setTemplates((prev) => {
        const next = { ...prev };
        for (const [wid, w] of pairs) if (w) next[wid] = w;
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [plan, templates]);
  const workoutOf = useCallback(
    (wid: string) => templates[wid] ?? getWorkoutByIdSync(wid),
    [templates],
  );

  const workoutNames = useMemo(() => {
    const names: Record<string, string> = {};
    for (const [wid, w] of Object.entries(templates)) names[wid] = pick(w, "name");
    for (const [aid, key] of Object.entries(ACTIVITY_LABEL_KEYS)) names[aid] = t(`activity.${key}`);
    return names;
  }, [templates, pick, t]);

  // Après la course, le vélo et la natation disent leur sport dans leur nom.
  const afterRace = useMemo(
    () => new Set(plan?.weeks.filter((w) => isRecoveryAfterRace(plan, w)).flatMap((w) => w.sessions)),
    [plan],
  );

  const nameOf = useCallback(
    (s: PlanSession) => {
      if (s.workoutId === "__race_day__") return t("page.race.title");
      if (s.workoutId === "__intermediate_race__") return t("page.race.intermediate");
      const name = workoutNames[s.workoutId] ?? s.workoutId;
      return afterRace.has(s) ? withSport(name, s.discipline, t) : name;
    },
    [workoutNames, afterRace, t],
  );

  // ── Où l'on est ─────────────────────────────────────────────────────
  const currentWeek = useMemo(
    () => (plan ? getCurrentWeek(plan.config.startDate || plan.config.createdAt, today) : 0),
    [plan, today],
  );
  const editing = searchParams.get("mode") === "edit";
  const selectedWeek = plan ? defaultPlanWeek(plan.totalWeeks, currentWeek, weekFromUrl) : 1;

  const cardModel = useMemo(
    () => (plan ? buildPlanCardModel(plan, today, workoutOf) : null),
    [plan, today, workoutOf],
  );
  const weekModel = useMemo(
    () => (plan ? buildPlanWeekModel(plan, selectedWeek, today, workoutOf, log.activities) : null),
    [plan, selectedWeek, today, workoutOf, log.activities],
  );

  // Attente : le titre et la nouvelle semaine sont réellement montés.
  useLayoutEffect(() => {
    if (isLoading || !plan || !weekModel || !cardModel) return;
    markViewReady(`plan:${plan.id}`);
    markViewReady(`plan:${plan.id}:week:${selectedWeek}`);
  }, [isLoading, plan, weekModel, cardModel, selectedWeek]);

  const practice = plan
    ? plan.config.practice ?? (plan.config.raceDistance ? practiceFromRaceDistance(plan.config.raceDistance) : null)
    : null;
  const ringsOf = useCallback((weekNumber: number) => {
    if (!plan) return null;
    const week = plan.weeks.find((w) => w.weekNumber === weekNumber);
    if (!week) return null;
    const range = planWeekRange(plan, weekNumber);
    return buildWeekRings({
      sessions: week.sessions,
      activities: activitiesBetween(log.activities, range.from, range.to),
      range,
      today,
      workoutOf,
      practice,
    });
  }, [plan, log.activities, today, workoutOf, practice]);
  const rings = useMemo(() => ringsOf(selectedWeek), [ringsOf, selectedWeek]);
  /* La page d'un plan s'ouvre sur le temps, ou sur la dernière mesure
     choisie (le réglage d'Aujourd'hui, partagé) : la mesure par défaut d'un
     plan trail, D+, lisait 0 sur 0 une semaine où trois séances étaient
     faites. */
  const metric: RingMetric = rings ? resolveRingMetric(rings, settings.cockpit.ringsMetric ?? "time") : "time";
  const pickMetric = useCallback((m: RingMetric) => setCockpit({ ringsMetric: m }), [setCockpit]);

  /* Les semaines seules POSÉES sur ce plan dans le cockpit, et sur quelle
     semaine à lui. Le plan ne les contient pas, elles se lisent à côté dans
     /today ; mais c'est ici qu'on regarde une semaine de pic, et ne pas dire
     qu'un renforcement y est posé serait mentir par omission. */
  const placedWeeks = useMemo(() => {
    const out: { id: string; name: string; weekNumber: number; week: TrainingPlan }[] = [];
    if (!plan) return out;
    const composition = loadTodayComposition();
    const monday = getPlanMonday(plan);
    for (const layer of composition.layers) {
      if (!layer.enabled || !layer.anchor) continue;
      const week = getAllPlans().find((p) => p.id === layer.id && p.config.isSingleWeek === true);
      if (!week) continue;
      const [y, m, d] = layer.anchor.split("-").map(Number);
      const position = sourcePosition({ plan, isWeek: false, monday, explicit: false }, mondayOf(new Date(y, m - 1, d)));
      if (position) out.push({ id: week.id, name: pick(week, "name"), weekNumber: position.weekNumber, week });
    }
    return out.sort((a, b) => a.weekNumber - b.weekNumber);
  }, [plan, pick]);

  /* L'audit lit le plan, plus ce qui est posé à côté dans le cockpit. Les
     séances posées sont ajoutées à une COPIE du plan, et seuls les constats
     que cette copie fait apparaître en plus sont gardés, sans correctif : un
     correctif s'adresse par index dans le plan réel. */
  const auditFindings = useMemo(() => {
    if (!plan) return [];
    const own = auditPlan(plan);
    if (placedWeeks.length === 0) return own;
    const augmented = structuredClone(plan);
    for (const placed of placedWeeks) {
      const target = augmented.weeks.find((w) => w.weekNumber === placed.weekNumber);
      if (!target) continue;
      target.sessions = [...target.sessions, ...(placed.week.weeks[0]?.sessions ?? [])].sort(
        (a, b) => a.dayOfWeek - b.dayOfWeek,
      );
    }
    const known = new Set(own.map((x) => `${x.code}:${x.weekNumber}:${x.messageEn}`));
    const extra = auditPlan(augmented)
      .filter((x) => !known.has(`${x.code}:${x.weekNumber}:${x.messageEn}`))
      .map((x) => ({ ...x, id: `placed-${x.id}`, sessionIndex: undefined, fixable: false }));
    return [...own, ...extra];
  }, [plan, placedWeeks]);

  // ── Les panneaux ────────────────────────────────────────────────────
  const [dialog, setDialog] = useState<PlanDialog>(null);
  // Chaque annulation l'incrémente : PlanDayList montre ce qui revient.
  const [undoToken, setUndoToken] = useState(0);
  const [completion, setCompletion] = useState<{ week: number; index: number; anchor: HTMLElement | null } | null>(null);
  const [activityTarget, setActivityTarget] = useState<{ week: number; index: number } | null>(null);

  const planName = plan ? plan.config.planName || (plan.config.planMode === "free" ? plan.name : pick(plan, "name")) : "";
  const openSession = useCallback(
    (week: number, index: number, origin: HTMLElement) => {
      if (!plan) return;
      const session = plan.weeks.find((w) => w.weekNumber === week)?.sessions[index];
      if (!session) return;
      if (isActivitySession(session.workoutId)) {
        setActivityTarget({ week, index });
        return;
      }
      if (session.workoutId.startsWith("__")) return;
      const weekData = plan.weeks.find((w) => w.weekNumber === week);
      const state = {
        from: "plan",
        planId: plan.id,
        planName,
        weekNumber: week,
        volumePercent: weekData?.volumePercent,
        estimatedDurationMin: session.estimatedDurationMin,
        scaledRepetitions: session.scaledRepetitions,
        targetDistanceKm: session.targetDistanceKm,
        paceNotes: session.paceNotes,
        scrollY: window.scrollY,
      };
      transitionFrom(origin, "wk", session.workoutId, ".zn-plansess__name", () => {
        navigate(`/workout/${session.workoutId}`, { state });
      });
    },
    [plan, planName, navigate],
  );

  const activitySheetTarget = useMemo<WeekSessionSheetTarget | null>(() => {
    if (!plan || !activityTarget) return null;
    const session = plan.weeks.find((w) => w.weekNumber === activityTarget.week)?.sessions[activityTarget.index];
    if (!session || !isActivitySession(session.workoutId)) return null;
    return {
      sessionIndex: activityTarget.index,
      session,
      workout: null,
      name: nameOf(session),
      canMoveUp: false,
      canMoveDown: false,
    };
  }, [plan, activityTarget, nameOf]);
  const commuteProfileMin = useMemo(
    () => (activitySheetTarget ? (loadCommutePattern()?.durationMin ?? null) : null),
    [activitySheetTarget],
  );

  /* La piste des semaines (docs/plan-page.md). La voisine n'existe que le temps
     d'un geste ou d'un glissement. */
  const [track, setTrack] = useState<HTMLElement | null>(null);
  const pager = useWeekPager(track, {
    week: selectedWeek,
    total: plan?.totalWeeks ?? 1,
    enabled: () => drag.drag === null,
    onCommit: (week) => changeWeek(week, true),
  });
  const { ghost, go } = pager;
  const ghostModel = useMemo(
    () => (plan && ghost !== null ? buildPlanWeekModel(plan, ghost, today, workoutOf, log.activities) : null),
    [plan, ghost, today, workoutOf, log.activities],
  );
  const ghostRings = useMemo(() => (ghost === null ? null : ringsOf(ghost)), [ringsOf, ghost]);
  const ghostRef = useRef<HTMLDivElement>(null);
  /* Sur bureau, une flèche n'envoie pas toute la page de côté : la semaine sort
     et entre de quelques pixels. Au doigt, la piste finit sa course. */
  const slideToWeek = useCallback(
    (week: number, run: () => void, swiped = false) => {
      if (!wide || swiped) return go(week, run);
      startNavTransition(run, {
        direction: week > selectedWeek ? "next" : "prev",
        key: `plan:${id}:week:${week}`,
      });
    },
    [wide, go, selectedWeek, id],
  );

  const goToWeek = useCallback(
    (week: number) => {
      if (week === selectedWeek) return;
      slideToWeek(week, () => setWeekParam(week));
      requestAnimationFrame(() => gridRef.current?.scrollIntoView({ block: "start" }));
    },
    [setWeekParam, slideToWeek, selectedWeek],
  );

  /* Changer de semaine ou de mode ne déplace pas la lecture : le jour qu'on regardait
     (le premier encore visible sous les barres du haut) reste à la même hauteur
     après. Lu dimanche, on lit le dimanche suivant ; en
     haut de la page, on reste en haut. */
  const gridRef = useRef<HTMLDivElement>(null);
  const setGrid = useCallback((el: HTMLDivElement | null) => {
    gridRef.current = el;
    setTrack(el);
  }, []);
  const weekBar = useRef<HTMLElement>(null);
  const topRow = useRef<HTMLDivElement>(null);
  /* `site` : sous quoi la barre de semaine colle, la barre du site, plus les
     outils en mode Modifier. `all` : le bas de toute la zone collante. */
  const bars = useCallback(() => {
    const topbar = document.querySelector(".zn-topbar")?.getBoundingClientRect().bottom ?? 0;
    const tools = editing ? (topRow.current?.getBoundingClientRect().bottom ?? 0) : 0;
    const week = weekBar.current?.getBoundingClientRect().bottom ?? 0;
    const site = Math.max(topbar, tools);
    return { site, all: Math.max(site, week) };
  }, [editing]);
  const keepDay = useRef<{ day: number; top: number } | null>(null);
  const viewedDay = useCallback(() => {
    const { site, all } = bars();
    const top = weekBar.current?.getBoundingClientRect().top ?? 0;
    // La barre de semaine décide : libre, on est encore en haut de la page.
    if (top >= site) return null;
    const first = Array.from(
      document.querySelectorAll<HTMLElement>(`.zn-planpage__week .zn-planday[data-week="${selectedWeek}"]`),
    ).find((el) => el.getBoundingClientRect().bottom > all + 80);
    return first ? { day: Number(first.dataset.day), top: first.getBoundingClientRect().top } : null;
  }, [bars, selectedWeek]);
  const holdViewedDay = useCallback(() => {
    // Page défilée : ce qui pousse sous les jours au-dessus pousse d'un coup,
    // sinon le jour tenu glisserait avec (plan-page.css).
    keepDay.current = viewedDay();
    const top = weekBar.current?.getBoundingClientRect().top ?? 0;
    gridRef.current?.toggleAttribute("data-held", top < bars().site);
  }, [bars, viewedDay]);
  useLayoutEffect(() => {
    const keep = keepDay.current;
    if (!keep) return;
    keepDay.current = null;
    const el = document.querySelector<HTMLElement>(
      `.zn-planpage__week .zn-planday[data-week="${selectedWeek}"][data-day="${keep.day}"]`,
    );
    if (el) window.scrollBy(0, el.getBoundingClientRect().top - keep.top);
  }, [selectedWeek, editing]);
  const changeWeek = useCallback(
    (week: number, swiped = false) => {
      if (week === selectedWeek) return;
      holdViewedDay();
      slideToWeek(week, () => setWeekParam(week), swiped);
    },
    [setWeekParam, holdViewedDay, slideToWeek, selectedWeek],
  );
  /* La voisine montre le même jour à la même hauteur : rien ne saute quand elle
     devient la semaine regardée. Les anneaux dépliés le restent. */
  useLayoutEffect(() => {
    const el = ghostRef.current;
    if (!el) return;
    const open = gridRef.current?.querySelector<HTMLDetailsElement>(".zn-planpage__side details")?.open;
    const twin = el.querySelector<HTMLDetailsElement>(".zn-planpage__side details");
    if (twin && open !== undefined) twin.open = open;
    el.style.insetBlockStart = "0px";
    const viewed = viewedDay();
    const day = viewed && el.querySelector<HTMLElement>(`.zn-planday[data-day="${viewed.day}"]`);
    if (day) el.style.insetBlockStart = `${viewed.top - day.getBoundingClientRect().top}px`;
  }, [ghost, viewedDay]);

  // ── Le mode Modifier ────────────────────────────────────────────────
  // La dernière semaine vue en édition : le retour du navigateur la rend si le
  // brouillon n'est pas enregistré (il revient sur la semaine de l'adresse d'avant).
  const editedWeek = useRef<number | null>(null);
  const setEditing = useCallback(
    (on: boolean, push = false) => {
      const next = new URLSearchParams(window.location.search);
      if (on) next.set("mode", "edit");
      else next.delete("mode");
      if (on && push && editedWeek.current !== null) next.set("week", String(editedWeek.current));
      if (!on) editedWeek.current = null;
      setSearchParams(next, { replace: !push, state: push ? { returnScrollY: window.scrollY } : undefined });
    },
    [setSearchParams],
  );
  useEffect(() => {
    if (editing) editedWeek.current = selectedWeek;
  }, [editing, selectedWeek]);
  const edit = usePlanEditMode(plan?.id, editing, setEditing, reload);
  const enterEdit = () => {
    editedWeek.current = selectedWeek;
    // Un second appui avant le rendu n'ajoute pas une entrée à l'historique.
    if (new URLSearchParams(window.location.search).get("mode") === "edit") return;
    holdViewedDay();
    edit.enter();
  };
  const leaveEdit = (how: "cancel" | "save") => {
    holdViewedDay();
    if (how === "cancel") edit.cancel();
    else edit.save();
  };
  // Geste : le mode qui vient de changer, le temps d'un passage. Rien au
  // montage, y compris sur un lien direct ?mode=edit.
  const swap = useJustChanged([["mode", editing]], () => true, 400);

  // Le bouton qui a le focus disparaît avec son mode : il passe à son pendant.
  const modifyRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(editing);
  useEffect(() => {
    if (wasEditing.current === editing) return;
    wasEditing.current = editing;
    (editing ? cancelRef : modifyRef).current?.focus({ preventScroll: true });
  }, [editing]);
  // Le retour du navigateur a démonté puis remonté ces boutons : la boîte qui
  // se ferme (400 ms au plus, usePresence) ne sait plus à qui rendre le focus.
  useEffect(() => {
    if (!edit.leaving) return;
    return () => {
      window.setTimeout(() => {
        if (document.activeElement !== document.body) return;
        (cancelRef.current ?? modifyRef.current)?.focus({ preventScroll: true });
      }, 450);
    };
  }, [edit.leaving]);
  const [moveTarget, setMoveTarget] = useState<MoveTarget | null>(null);
  const [changeTarget, setChangeTarget] = useState<ChangeTarget | null>(null);
  const [addTarget, setAddTarget] = useState<{ week: number; day: number } | null>(null);
  // La semaine du jour visé : Pour ce jour s'y lit, et le sous-titre la nomme.
  const addContext = useMemo((): AddSessionContext | undefined => {
    if (!plan || !addTarget) return undefined;
    const week = plan.weeks.find((w) => w.weekNumber === addTarget.week);
    const sessionsOf = (n: number) => plan.weeks.find((w) => w.weekNumber === n)?.sessions ?? [];
    return {
      week: week?.sessions ?? [],
      around: [
        ...sessionsOf(addTarget.week - 1).filter((s) => s.dayOfWeek === 6).map((s) => ({ ...s, dayOfWeek: -1 })),
        ...sessionsOf(addTarget.week + 1).filter((s) => s.dayOfWeek === 0).map((s) => ({ ...s, dayOfWeek: 7 })),
      ],
      reference: sessionsOf(addTarget.week - 1),
      phase: week?.phase,
      recoveryWeek: week?.isRecoveryWeek,
      weekNumber: addTarget.week,
      raceDistance: plan.config.raceDistance,
      level: plan.config.runnerLevel,
      longRunDay: plan.config.longRunDay,
      daysPerWeek: plan.config.daysPerWeek,
      date: getSessionCalendarDate(getPlanMonday(plan), addTarget.week, addTarget.day),
    };
  }, [plan, addTarget]);
  /** Un geste du brouillon : l'état d'avant est gardé, le brouillon marqué. */
  const step = useCallback(
    (run: () => boolean) => {
      edit.before();
      const ok = run();
      if (ok) edit.changed();
      return ok;
    },
    [edit],
  );

  const drag = usePlanDrag((source, to) => {
    const sessions = plan?.weeks.find((w) => w.weekNumber === source.week)?.sessions;
    if (!sessions || (source.week === to.week && staysInPlace(sessions, source.index, to.day, to.before))) return;
    step(() => actions.moveTo(source.week, source.index, to.week, to.day, to.before));
  });

  // Les flèches du clavier, le pendant du glissé.
  const onArrow = useRef<(e: KeyboardEvent) => void>(() => {});
  onArrow.current = (e) => {
    if (!plan || drag.drag || document.querySelector(OPEN_LAYER)) return;
    const next = weekForKey(e, selectedWeek, plan.totalWeeks);
    if (next === null) return;
    // La frise, qui a peut-être le focus, ne défile pas en plus.
    e.preventDefault();
    changeWeek(next);
  };
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onArrow.current(e);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const sessionAt = useCallback(
    (week: number, index: number) => plan?.weeks.find((w) => w.weekNumber === week)?.sessions[index],
    [plan],
  );
  const undoPlanChange = useCallback(() => {
    if (!plan || !undoLastChange(plan.id)) return;
    setUndoToken((n) => n + 1);
    reload();
    toast.info(t("lastChange.undone"));
  }, [plan, reload, t]);

  /* Tirer une autre séance : le sélecteur du générateur, pour ce créneau,
     sans aucune des séances déjà posées dans la semaine. */
  const redraw = useCallback(
    async (week: number, index: number) => {
      if (!plan) return;
      const session = sessionAt(week, index);
      const weekData = plan.weeks.find((w) => w.weekNumber === week);
      if (!session || !weekData) return;
      const all = await loadAllWorkouts();
      // Une sortie longue tranquille se retire en sortie longue tranquille,
      // une sortie longue à allure en sortie longue à allure.
      const current = all.find((w) => w.id === session.workoutId);
      const pick = selectWorkout(
        {
          dayOfWeek: session.dayOfWeek,
          slotType: session.sessionType === "long_run" ? "long_run" : session.isKeySession ? "key_quality" : "easy",
          sessionTypes: [session.sessionType],
          longRunIntent:
            session.sessionType === "long_run" && current
              ? isQualityLongRun(current) ? "quality" : "easy"
              : undefined,
        },
        weekData.phase,
        plan.config.runnerLevel ?? "intermediate",
        plan.config.raceDistance ?? "10K",
        all,
        [],
        weekData.volumePercent,
        plan.config.elevationGain,
        plan.config.daysPerWeek,
        weekData.sessions.map((s) => s.workoutId),
        session.estimatedDurationMin,
      );
      if (!pick || pick.workoutId === session.workoutId) {
        toast.error(t("page.edit.redrawEmpty"));
        return;
      }
      step(() =>
        actions.replaceWorkout(week, index, pick.workoutId, {
          estimatedDurationMin: session.estimatedDurationMin,
        }),
      );
    },
    [plan, sessionAt, actions, step, t],
  );

  const editActionsFor = useCallback(
    (week: number): PlanDayListEditActions => ({
      onChange: (index) => {
        const session = sessionAt(week, index);
        if (!session || !plan) return;
        const date = isoDateOnly(getSessionCalendarDate(getPlanMonday(plan), week, session.dayOfWeek));
        const weekWorkoutIds = plan.weeks.find((w) => w.weekNumber === week)?.sessions.map((s) => s.workoutId) ?? [];
        setChangeTarget({ week, index, session, date, weekWorkoutIds });
      },
      onRedraw: (index) => void redraw(week, index),
      canRedraw: (session) =>
        !session.locked &&
        session.sessionType !== "strength" &&
        !session.workoutId.startsWith("__") &&
        !session.discipline,
      onMove: (index) => {
        const session = sessionAt(week, index);
        if (session) setMoveTarget({ week, index, day: session.dayOfWeek, name: nameOf(session) });
      },
      onReorder: (index, direction) => {
        const sessions = plan?.weeks.find((w) => w.weekNumber === week)?.sessions;
        const session = sessions?.[index];
        if (!session || !sessions) return;
        const target = dayStep(sessions, index, direction);
        if (target) step(() => actions.moveTo(week, index, week, session.dayOfWeek, target.before));
      },
      onDuplicate: (index) => step(() => actions.duplicate(week, index)),
      onRemove: (index) => {
        const session = sessionAt(week, index);
        if (session && step(() => actions.removeSession(week, index))) {
          toast.success(t("page.edit.sessionRemoved", { name: nameOf(session) }));
        }
      },
      onAdd: (day) => {
        if (actions.isBlocked(week, day)) {
          toast.error(t("reschedule.blockedDrop"));
          return;
        }
        setAddTarget({ week, day });
      },
      drag,
    }),
    [sessionAt, plan, redraw, nameOf, step, actions, drag, t],
  );

  const pickChange = useCallback(
    (workout: AnyWorkoutTemplate, discipline: Exclude<Discipline, "running"> | null) => {
      if (!changeTarget) return;
      const { week, index, session } = changeTarget;
      const from = nameOf(session);
      const to = pick(workout, "name");
      const overrides = isStrengthWorkout(workout)
        ? { sessionType: "strength" as const, isKeySession: false, estimatedDurationMin: typicalMinutes(workout) }
        : discipline
          ? {
              discipline,
              sessionType: (workout as WorkoutTemplate).sessionType,
              estimatedDurationMin: typicalMinutes(workout),
              isKeySession: false,
            }
          : { sessionType: (workout as WorkoutTemplate).sessionType };
      setChangeTarget(null);
      step(() => {
        const ok = actions.replaceWorkout(week, index, workout.id, overrides);
        if (ok) {
          toast.success(t("page.change.replaced", { name: to }), {
            description: t("page.change.label", { from, to }),
            action: {
              label: t("page.change.undo"),
              onClick: () => {
                if (edit.undoStep()) {
                  setUndoToken((n) => n + 1);
                  toast.info(t("page.change.undone"));
                }
              },
            },
          });
        }
        return ok;
      });
    },
    [changeTarget, nameOf, pick, step, actions, edit, t],
  );

  // En mode Modifier, pas d'entrée d'historique en plus : Retour doit quitter
  // le mode, pas y revenir après l'avoir quitté.
  const openPlan = () => setParam("sheet", "plan", editing);
  const openFigures = () => setParam("sheet", "figures", editing);

  // ── Les états vides ─────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="zn-planpage">
        <div className="zn-planpage__empty">
          <Spinner size={22} />
        </div>
      </div>
    );
  }

  if (!plan || !weekModel || !cardModel) {
    return (
      <div className="zn-planpage">
        <div className="zn-planpage__empty">
          <Alert
            kind="error"
            title={t("view.notFound")}
            action={
              <Button variant="outline" size="sm" asChild>
                <Link to="/plans">
                  <ArrowLeft />
                  {t("view.backToPlans")}
                </Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const ended = isPlanEnded(plan, today);
  // Nothing to estimate in a plan that quotes no pace (From Zero to 30 Minutes).
  const quotesPaces = plan.weeks.some((w) => w.sessions.some((s) => s.paceNotes?.length || /\d:\d{2}/.test(s.notes ?? "")));
  const pacesEstimated = quotesPaces && plan.config.planMode !== "free" && plan.config.vma === undefined;
  const lastChange = plan._lastUndoableChange;
  const showLastChange = lastChange && lastChange.kind !== "edit";

  const completionSession = completion
    ? plan.weeks.find((w) => w.weekNumber === completion.week)?.sessions[completion.index] ?? null
    : null;

  const footerOf = (n: number, model: NonNullable<typeof weekModel>) => {
    const week = plan.weeks.find((w) => w.weekNumber === n)!;
    const resolution = getWeekResolutionSummary(week);
    const resolved = resolution.completed + resolution.skipped;
    return (
      <div className="zn-planpage__after">
        {resolved > 0 &&
          (resolution.unresolved === 0 ? (
            <p className="zn-planpage__validated">
              <Check size={14} />
              {t("completion.validated")}
            </p>
          ) : (
            <span className="zn-planpage__validate">
              <Button variant="outline" size="sm" onClick={() => actions.validateWeek(n)}>
                <Check />
                {t("page.validate.label")}
              </Button>
              <span className="zn-planpage__count">
                {t("page.validate.count", { done: resolved, total: week.sessions.length })}
              </span>
            </span>
          ))}
        {model.state === "current" && (
          <button type="button" className="zn-planpage__addactivity" onClick={() => log.logOn(isoDateOnly(today))}>
            <span aria-hidden="true">+</span> {t("page.addActivity")}
          </button>
        )}
      </div>
    );
  };

  // Une semaine de la piste : celle qu'on regarde, ou sa voisine.
  const weekPage = (n: number, model: NonNullable<typeof weekModel>, weekRings: typeof rings, after?: ReactNode) => {
    const week = plan.weeks.find((w) => w.weekNumber === n);
    // La semaine de la course les montre aussi, dès le jour de la course.
    const raceIso = plan.config.raceDate?.split("T")[0];
    const recovery =
      !editing &&
      week !== undefined &&
      (isRecoveryAfterRace(plan, week) ||
        (n === raceWeekNumber(plan) && hasRaceRecovery(plan) && !!raceIso && isoDateOnly(today) >= raceIso));
    return (
    <>
      <div className="zn-planpage__side">
        <WeekDayBars model={model} />
        {weekRings && (
          <WeekRings model={weekRings} metric={metric} onMetricChange={pickMetric} variant={wide ? "card" : "strip"} showHead={false} />
        )}
      </div>

      <section className="zn-planpage__week" aria-label={t("page.week.sessions", { n })}>
        {plan.weeks.every((w) => w.sessions.length === 0) && (
          <div className="zn-planpage__emptyplan">
            <p>{t("page.empty.title")}</p>
            <Button variant="outline" disabled={editing} onClick={enterEdit}>
              <Pencil />
              {t("page.empty.action")}
            </Button>
          </div>
        )}
        {!editing && week && <p className="zn-planpage__phasehint">{t(`page.phaseHint.${model.phase}`)}</p>}
        {recovery && (
          <RaceRecoveryPanel
            plan={plan}
            today={today}
            onSave={actions.saveDebrief}
            onPain={actions.setPainGone}
            onAdapt={actions.previewRecovery}
          />
        )}
        <PlanDayList
          model={model}
          mode={editing ? "edit" : "read"}
          undoToken={undoToken}
          nameOf={nameOf}
          workoutOf={workoutOf}
          raceName={plan.config.raceName}
          intermediateRace={week?.intermediateRace}
          blockedDays={new Set([0, 1, 2, 3, 4, 5, 6].filter((d) => actions.isBlocked(n, d)))}
          onStatus={(index, anchor) => setCompletion({ week: n, index, anchor })}
          onOpen={editing ? undefined : (index, origin) => openSession(n, index, origin)}
          onOpenActivity={log.edit}
          edit={editActionsFor(n)}
          footer={editing ? undefined : footerOf(n, model)}
        />
        {recovery && <RaceRecoveryAdvice plan={plan} weekNumber={n} today={today} />}
        {after}
      </section>
    </>
    );
  };

  // En mode Modifier, le titre colle avec les outils : sans nom à lui, il reste
  // dans leur capture au changement de semaine.
  const titleTransition = editing ? undefined : sharedTransitionName("plan", plan.id, "title");
  const weekToday = {
    week: selectedWeek,
    currentWeek,
    totalWeeks: plan.totalWeeks,
    onGo: () => {
      // Le lien s'efface en arrivant : le focus passe au titre de la semaine.
      weekBar.current?.querySelector<HTMLElement>(".zn-weekbar__open")?.focus({ preventScroll: true });
      changeWeek(currentWeek);
    },
  };

  const titleRow = (
    <PlanTitleRow
      name={planName}
      transitionName={titleTransition}
      countdown={ended ? null : cardModel.countdown}
      {...weekToday}
    />
  );

  // Une rangée, deux modes : les outils laissent la place à Annuler et
  // Enregistrer, en haut de la page.
  const modeTools = editing ? (
    <div className="zn-edittools" role="group" aria-label={t("page.edit.title")}>
      <button type="button" ref={cancelRef} className="zn-sidetools__btn" onClick={() => leaveEdit("cancel")}>
        {t("page.edit.cancel")}
      </button>
      <button type="button" className="zn-sidetools__btn zn-edittools__save" onClick={() => leaveEdit("save")}>
        {t("page.edit.save")}
      </button>
    </div>
  ) : (
    <button
      type="button"
      ref={modifyRef}
      className="zn-sidetools__btn"
      aria-label={t("page.tools.edit")}
      onClick={enterEdit}
    >
      <Pencil size={16} />
      {t("page.tools.editShort")}
    </button>
  );

  return (
    <>
      <SEOHead noindex={true} title={planName} canonical={`/plan/${plan.id}`} />
      <div
        className="zn-planpage"
        data-wide={wide || undefined}
        data-mode={editing ? "edit" : "read"}
        data-swap={swap.keys.size > 0 ? (editing ? "edit" : "read") : undefined}
      >
        <div className="zn-planpage__top" ref={topRow}>
          {/* Dès 1024 px le titre suit ce lien : caché en mode Modifier, il
              garde sa place et le titre ne bouge pas. */}
          {(!editing || wide) && (
            <Link to="/plans" className="zn-back zn-planpage__back" data-hidden={editing || undefined}>
              <ArrowLeft size={16} />
              {t("page.back")}
            </Link>
          )}
          {wide && titleRow}
          {editing && modeTools}
          {!editing && (
            <div className="zn-planpage__tools">
              {wide && (
                <button
                  type="button"
                  className="zn-sidetools__btn"
                  aria-label={t("page.tools.plan")}
                  aria-haspopup="dialog"
                  onClick={openPlan}
                >
                  <Calendar size={18} />
                  {t("page.tools.planShort")}
                </button>
              )}
              {modeTools}
              <PlanMenu
                plan={plan}
                name={planName}
                workoutNames={workoutNames}
                workoutTemplates={templates}
                onEditDates={() => setDialog("dates")}
                onAdapt={() => setDialog("adapt")}
                selectedWeek={selectedWeek}
                onRepeatWeek={() => setDialog("repeatWeek")}
                onAddWeek={() => setDialog("addWeek")}
                onRaceRecovery={actions.setRaceRecovery}
                onDuplicate={() => setDialog("duplicate")}
                onRename={() => setDialog("rename")}
                onDelete={() => setDialog("delete")}
                onUndo={lastChange?.kind === "edit" ? undoPlanChange : undefined}
              />
            </div>
          )}
        </div>

        <header className="zn-planpage__plan">
          {!wide && titleRow}
          <PlanSummaryRow plan={plan} end={cardModel.span.end} onOpen={openFigures} />
          {/* En mode Modifier, ces panneaux gardent leur place mais n'écrivent
              pas dans le plan à côté du brouillon. */}
          <div className="zn-planpage__notes" inert={editing}>
            {ended && <Alert kind="info">{t("view.planEnded")}</Alert>}
            {showLastChange && (
              <LastChangePanel
                label={pick(lastChange, "label")}
                at={lastChange.at}
                onUndo={undoPlanChange}
              />
            )}
            {placedWeeks.length > 0 && (
              <p className="zn-planpage__placed">
                {t("view.placedWeeks.label")}
                {placedWeeks.map((w) => (
                  <Link key={w.id} to={`/weeks/${w.id}`}>
                    {t("view.placedWeeks.item", { name: w.name, n: w.weekNumber })}
                  </Link>
                ))}
              </p>
            )}
          </div>
        </header>

        <PlanWeekBar
          plan={plan}
          model={weekModel}
          card={cardModel}
          onNavigate={changeWeek}
          onOpenPlan={openPlan}
          barRef={weekBar}
        />

        <div className="zn-planpage__grid" ref={setGrid}>
          {weekPage(
            selectedWeek,
            weekModel,
            rings,
            !editing && auditFindings.length > 0 && (
              <section className="zn-planpage__review" aria-labelledby="zn-planpage-review">
                <h2 id="zn-planpage-review" className="zn-planpage__h2">
                  {t("page.review")}
                </h2>
                <PlanAuditPanel findings={auditFindings} onFix={actions.fixFinding} onGoToWeek={goToWeek} />
              </section>
            ),
          )}
          {ghost !== null && ghostModel && (
            <div
              key={ghost}
              ref={ghostRef}
              className="zn-planpage__grid zn-planpage__ghost"
              data-side={ghost > selectedWeek ? "next" : "prev"}
              inert
              aria-hidden="true"
            >
              {weekPage(ghost, ghostModel, ghostRings)}
            </div>
          )}
        </div>

        {/* Sous la semaine : la première séance passe avant ces encarts. */}
        <div className="zn-planpage__notes" inert={editing}>
          {pacesEstimated && (
            <PlanVmaForm onSave={(vma) => actions.updateVma(vma, isoDateOnly(today))} />
          )}
          <StorageNote />
        </div>
      </div>

      <PlanSheet
        open={sheet === "plan" || sheet === "figures"}
        initialSegment={sheet === "figures" ? "numbers" : "weeks"}
        onOpenChange={(open) => {
          if (!open) setParam("sheet", null);
        }}
        plan={plan}
        model={cardModel}
        selectedWeek={selectedWeek}
        currentWeek={currentWeek}
        side={wide ? "right" : "bottom"}
        onSelectWeek={(n) => {
          if (n === selectedWeek) {
            setParam("sheet", null);
            return;
          }
          holdViewedDay();
          // Geste : le choix dans le plan suit aussi le parcours des semaines.
          slideToWeek(n, () => {
            const next = new URLSearchParams(window.location.search);
            next.set("week", String(n));
            next.delete("sheet");
            setSearchParams(next, { replace: true });
          });
        }}
        onLogActivity={() => log.logOn()}
      />

      <PlanDialogs
        plan={plan}
        planName={planName}
        dialog={dialog}
        onClose={() => setDialog(null)}
        selectedWeek={selectedWeek}
        workoutNames={workoutNames}
        actions={actions}
        reload={reload}
        onDuplicated={(newId) => navigate(`/plan/${newId}`)}
        onDeleted={() => navigate("/plans")}
      />

      <WeekSessionSheet
        target={activitySheetTarget}
        commuteProfileMin={commuteProfileMin}
        onClose={() => setActivityTarget(null)}
        onSave={(index, next) => {
          if (activityTarget && actions.saveSession(activityTarget.week, index, next)) setActivityTarget(null);
        }}
        onView={() => {}}
        onMove={(index, day) => {
          if (activityTarget) actions.moveTo(activityTarget.week, index, activityTarget.week, day);
        }}
        onDelete={(index) => {
          if (activityTarget) actions.removeSession(activityTarget.week, index);
        }}
      />

      <SessionCompletionPanel
        open={completion !== null}
        onOpenChange={(open) => {
          if (!open) setCompletion(null);
        }}
        session={completionSession}
        weekNumber={completion?.week ?? 0}
        sessionName={completionSession ? nameOf(completionSession) : ""}
        onSave={(data) => {
          if (!completion || !actions.saveCompletion(completion.week, completion.index, data)) return;
          setCompletion(null);
          if (completionSession && feltTooHard(completionSession, data.rpe)) {
            toast.info(t("sessionCompletion.tooHard"), {
              duration: 12_000,
              action: { label: t("adaptPlan.title"), onClick: () => setDialog("adapt") },
            });
          }
        }}
        anchorElement={completion?.anchor ?? null}
      />

      <ActivityLogPanel {...log.panel} />

      <MoveSessionDialog
        plan={plan}
        target={moveTarget}
        weeks={weeksAround(moveTarget?.week ?? selectedWeek, plan.totalWeeks)}
        onClose={() => setMoveTarget(null)}
        onMove={(toWeek, toDay) => {
          const target = moveTarget;
          setMoveTarget(null);
          if (target) step(() => actions.moveTo(target.week, target.index, toWeek, toDay));
        }}
      />

      <ChangeSessionSheet
        target={changeTarget}
        current={changeTarget ? workoutOf(changeTarget.session.workoutId) : undefined}
        side={wide ? "right" : "bottom"}
        onClose={() => setChangeTarget(null)}
        onPick={pickChange}
      />

      <PlanWorkoutPanel
        isOpen={addTarget !== null}
        side={wide ? "right" : "bottom"}
        onClose={() => setAddTarget(null)}
        day={addTarget?.day}
        context={addContext}
        onSelectWorkout={(workoutId, workout) => {
          const target = addTarget;
          if (target && step(() => actions.addWorkout(workoutId, target.week, target.day, workout))) {
            const name = workout ? pick(workout, "name") : workoutNames[workoutId] ?? workoutId;
            toast.success(t("page.edit.sessionAdded", { name }));
          }
        }}
      />

      <Dialog open={edit.leaving} onOpenChange={(open) => !open && edit.stay()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("page.edit.leaveTitle")}</DialogTitle>
            <DialogDescription>{t("page.edit.leaveBody")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={edit.stay}>
              {t("page.edit.leaveStay")}
            </Button>
            <Button variant="destructive" onClick={edit.cancel}>
              {t("page.edit.leaveDiscard")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
