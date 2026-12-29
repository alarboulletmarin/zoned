import { ActivityIcon } from "@/components/domain/ActivityIcon";
import { FinishIcon } from "@/components/domain/ConceptIcon";
import { CategoryIcon } from "@/components/domain/CategoryIcon";
import { usePickLang, usePickLocale } from "@/lib/i18n-utils";
import { memo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Stamp } from "@/components/ui/stamp";
import { restoredPositions, useJustChanged } from "@/hooks/useJustChanged";
import { becameDone } from "@/lib/cockpitRail";
import { useTranslation } from "react-i18next";
import {
  Check,
  MoreVertical,
  Plus,
  X} from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import { planSessionWorkout, shownRepetitions } from "@/lib/planSessionWorkout";
import { ZoneBar, toZoneBarBlocks } from "@/components/visualization/ZoneBar";
import { IntensityMeter } from "@/components/domain/StrengthWorkoutCard";
import { preloadWorkoutDetail } from "@/lib/sharedTransition";
import type { AnyWorkoutTemplate } from "@/types";
import { isStrengthWorkout } from "@/types";
import { purposeLabelKey, type ComplementaryActivity } from "@/types/activity";
import type { IntermediateGoal, PlanSession } from "@/types/plan";
import { activityKindOf } from "@/lib/activitySession";
import { sessionDiscipline } from "@/lib/planStats";
import { raceDayAdvice } from "@/lib/planUtils";
import type { PlanWeekModel, PlanWeekSession } from "@/lib/planWeekModel";
import type { usePlanDrag } from "./usePlanDrag";
import { usePlanFormats } from "./planFormat";

export interface PlanDayListEditActions {
  onChange: (index: number) => void;
  onRedraw?: (index: number) => void;
  onMove: (index: number) => void;
  onReorder: (index: number, direction: "up" | "down") => void;
  onDuplicate: (index: number) => void;
  onRemove: (index: number) => void;
  onAdd: (day: number) => void;
  canRedraw: (session: PlanSession) => boolean;
  drag: ReturnType<typeof usePlanDrag>;
}

interface PlanDayListProps {
  model: PlanWeekModel;
  mode: "read" | "edit";
  nameOf: (session: PlanSession) => string;
  workoutOf: (id: string) => AnyWorkoutTemplate | undefined;
  /** Le nom de la course visée, sur la carte du jour de course. */
  raceName?: string | null;
  intermediateRace?: IntermediateGoal;
  /** Les jours (0-6) marqués indisponibles dans cette semaine. */
  blockedDays?: ReadonlySet<number>;
  /** Lecture : la tuile de statut. */
  onStatus?: (index: number, anchor: HTMLElement) => void;
  /** Incrémenté par la page à chaque annulation : ce qui revient est montré. */
  undoToken?: number;
  /** Lecture : le reste de la carte. */
  onOpen?: (index: number, origin: HTMLElement) => void;
  onOpenActivity?: (activity: ComplementaryActivity) => void;
  edit?: PlanDayListEditActions;
  /** Ce qui suit la liste, dans la même colonne (ajouter une activité). */
  footer?: ReactNode;
}

const NBSP = " ";

const EditProfile = memo(function EditProfile({ workout, session }: { workout: AnyWorkoutTemplate; session: PlanSession }) {
  const className = "zn-profile-mini zn-plansess__profile";
  if (isStrengthWorkout(workout)) return <IntensityMeter intensity={workout.intensity} className={className} />;
  const blocks = toZoneBarBlocks(planSessionWorkout(workout, session));
  return blocks.length > 0 ? <ZoneBar condense blocks={blocks} className={className} /> : null;
});

function formatKm(km: number, locale: string): string {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(km)}${NBSP}km`;
}

/** La catégorie de la séance, ou la discipline des activités hors catalogue. */
export function SessionIcon({
  session,
  workout,
  size = 18,
}: {
  session?: PlanSession;
  workout?: AnyWorkoutTemplate;
  size?: number;
}) {
  // Le sport passe avant la catégorie : un vélo de récupération n'est pas un footing.
  const sport = session && !activityKindOf(session.workoutId) ? sessionDiscipline(session) : null;
  if (sport === "cycling" || sport === "swimming") return <ActivityIcon name={sport} size={size} />;
  if (workout) return <CategoryIcon category={workout.category} size="sm" />;
  if (session) {
    const kind = activityKindOf(session.workoutId);
    if (kind) return <ActivityIcon name={kind.kind} size={size} />;
    if (session.sessionType === "strength") return <ActivityIcon name="strength" size={size} />;
    const discipline = sessionDiscipline(session);
    if (discipline === "cycling" || discipline === "swimming") return <ActivityIcon name={discipline} size={size} />;
  }
  return <ActivityIcon name="run" size={size} />;
}

function StatusGlyph({ status }: { status: PlanWeekSession["status"] }) {
  if (status === "done") return <Check size={16} />;
  if (status === "skipped") return <X size={16} />;
  // À faire : la tuile reste vide, une case à cocher.
  return null;
}

/**
 * Les jours d'une semaine de plan, du lundi au dimanche, l'un sous l'autre :
 * la date à gauche, les séances en cartes à droite.
 *
 * En lecture, la tuile de statut d'une carte ouvre la clôture de la séance
 * (faite, sautée, modifiée) et le reste de la carte ouvre la séance. En mode
 * Modifier, chaque carte prend une poignée pour la glisser vers un autre jour
 * et un menu pour la changer, la tirer à nouveau, la déplacer, la dupliquer
 * ou la retirer ; chaque jour, un bouton pour en ajouter une.
 */
export function PlanDayList({
  model,
  mode,
  nameOf,
  workoutOf,
  raceName,
  intermediateRace,
  blockedDays,
  onStatus,
  onOpen,
  onOpenActivity,
  edit,
  footer,
  undoToken,
}: PlanDayListProps) {
  const pickLang = usePickLang();
  const pickLocale = usePickLocale();
  const { t } = useTranslation(["plan", "activity", "library"]);
  const f = usePlanFormats();
  const editing = mode === "edit";
  const drag = edit?.drag.drag ?? null;

  // Geste : la séance qui vient d'être close reçoit le tampon, une fois.
  // Clé par semaine, place et séance : changer de semaine n'est pas clore.
  const markKey = (slot: PlanWeekSession) => `${model.weekNumber}-${slot.index}-${slot.session.workoutId}`;
  /* Geste : après une annulation, la séance qui revient reçoit un fond creusé
     qui s'efface, pour dire que c'est revenu ici. Une seule, celle dont la
     signature n'existait pas avant l'annulation (`restoredPositions`). */
  const slots = model.days.flatMap((day) => day.sessions);
  const signatures = slots.map(
    (slot) =>
      `${slot.session.workoutId}|${slot.session.dayOfWeek}|${slot.session.status ?? ""}|${slot.durationMin}|${slot.session.sessionType}`,
  );
  const signatureKey = signatures.join("\u0001");
  const seen = useRef<{ token: number | undefined; signatures: string[] } | null>(null);
  const [restored, setRestored] = useState<ReadonlySet<number>>(() => new Set());
  const restoreTimer = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const before = seen.current;
    const now = signatureKey === "" ? [] : signatureKey.split("\u0001");
    seen.current = { token: undoToken, signatures: now };
    if (!before || before.token === undoToken) return;
    const positions = restoredPositions(before.signatures, now);
    if (positions.length === 0) return;
    setRestored(new Set(positions.map((position) => slots[position].index)));
    window.clearTimeout(restoreTimer.current);
    restoreTimer.current = window.setTimeout(() => setRestored(new Set()), 1500);
    // `slots` suit `signatureKey` : le relire ici ne rate aucun changement.
  }, [signatureKey, undoToken]);
  useEffect(() => () => window.clearTimeout(restoreTimer.current), []);

  const stamped = useJustChanged(
    model.days.flatMap((day) => day.sessions.map((slot) => [markKey(slot), slot.session.status] as const)),
    becameDone,
  );

  const facts = (minutes: number, km: number | null, repeats?: string) => (
    <span className="zn-plansess__facts">
      {minutes > 0 && <span>{formatDurationMinutes(minutes)}</span>}
      {km != null && km > 0 && <span>{formatKm(km, f.locale)}</span>}
      {repeats && <span>{repeats}</span>}
    </span>
  );

  const card = (slot: PlanWeekSession, first: boolean, last: boolean, dropAfter: boolean): ReactNode => {
    const { session, index } = slot;
    const name = nameOf(session);

    if (slot.kind === "race" || slot.kind === "intermediate") {
      const intermediate = slot.kind === "intermediate";
      const sub = intermediate ? intermediateRace?.raceName : raceName;
      return (
        <div key={index} className="zn-plansess" data-kind={slot.kind}>
          {intermediate && <span className="zn-plansess__tag">{t("page.race.intermediate")}</span>}
          <div className="zn-plansess__race">
            <FinishIcon size={20} />
            <span className="zn-plansess__racename">
              <span>{intermediate ? t("page.race.intermediate") : t("page.race.title")}</span>
              {sub && <span className="zn-plansess__racesub">{sub}</span>}
              {!intermediate && raceDayAdvice(pickLang(session, "notes")).map((line) => (
                <span key={line} className="zn-plansess__racesub">{line}</span>
              ))}
            </span>
          </div>
        </div>
      );
    }

    const isActivity = slot.kind === "activity";
    const workout = workoutOf(session.workoutId);
    const source = { week: model.weekNumber, index };
    const statusKey = session.status === "modified" ? "modified" : slot.status;
    const dragging = drag?.source.week === model.weekNumber && drag.source.index === index;
    const notes = !editing && session.notes
      ? pickLang(session, "notes")
          .split("\n")
          .filter(Boolean)[0]
      : null;
    // Une note d'allure se lit en deux morceaux, le libellé et la fourchette,
    // et la fourchette ne se coupe jamais en son milieu.
    const noteParts = notes ? /^(.*?)\s*:\s*(.+)$/.exec(notes) : null;
    const repeats = session.scaledRepetitions && workout && !isStrengthWorkout(workout) ? pickLocale(shownRepetitions(workout, session)?.text) : undefined;

    return (
      <div
        key={index}
        className="zn-plansess"
        data-status={slot.status}
        data-restored={restored.has(index) || undefined}
        data-dragging={dragging || undefined}
        data-session-index={editing ? index : undefined}
        data-drop-before={(drag?.over?.week === model.weekNumber && drag.over.before === index) || undefined}
        data-drop-after={dropAfter || undefined}
      >
        {slot.tag && <span className="zn-plansess__tag">{t(`page.tag.${slot.tag}`)}</span>}
        <div className="zn-plansess__card" data-edit={editing || undefined}>
          {editing ? (
            <button
              key="grip"
              type="button"
              className="zn-plansess__grip"
              aria-label={t("page.edit.grip", { name })}
              onPointerDown={(event) => edit?.drag.onPointerDown(event, source)}
              // Le clavier (Entrée, Espace) ouvre le choix du jour ; un clic de
              // souris, qui suit un glisser, ne le rouvre pas.
              onClick={(e) => {
                if (e.detail === 0) edit?.onMove(index);
              }}
            >
              <svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true">
                <circle cx="2" cy="2" r="1.5" />
                <circle cx="8" cy="2" r="1.5" />
                <circle cx="2" cy="8" r="1.5" />
                <circle cx="8" cy="8" r="1.5" />
                <circle cx="2" cy="14" r="1.5" />
                <circle cx="8" cy="14" r="1.5" />
              </svg>
            </button>
          ) : (
            <button
              key="state"
              type="button"
              className="zn-plansess__state"
              data-status={slot.status}
              aria-haspopup="dialog"
              aria-label={t(`page.status.${statusKey}`, { name })}
              onClick={(e) => onStatus?.(index, e.currentTarget)}
              data-just-done={stamped.keys.has(markKey(slot)) || undefined}
            >
              <StatusGlyph status={slot.status} />
              {stamped.keys.has(markKey(slot)) && <Stamp onDone={() => stamped.clear(markKey(slot))} />}
            </button>
          )}
          <button
            type="button"
            className="zn-plansess__open"
            onClick={(event) => onOpen?.(index, event.currentTarget)}
            onPointerEnter={onOpen && workout ? preloadWorkoutDetail : undefined}
            onFocus={onOpen && workout ? preloadWorkoutDetail : undefined}
            disabled={editing && isActivity}
            tabIndex={editing ? -1 : undefined}
            aria-label={editing ? undefined : t("page.open", { name })}
          >
            <span className="zn-plansess__icon" aria-hidden="true">
              <SessionIcon session={session} workout={workout} />
            </span>
            <span className="zn-plansess__text">
              <span className="zn-plansess__name">{name}</span>
              {facts(slot.durationMin, slot.distanceKm, repeats)}
              {editing && workout && <EditProfile workout={workout} session={session} />}
              {notes && (
                <span className="zn-plansess__note">
                  {noteParts ? (
                    <>
                      {noteParts[1]}
                      {pickLocale({ fr: "\u00a0: ", en: "\u00a0: ", it: ": ", de: ": ", es: ": " })}
                      <span className="zn-plansess__pace">{noteParts[2]}</span>
                    </>
                  ) : (
                    notes
                  )}
                </span>
              )}
            </span>
          </button>
          {editing && edit && (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button type="button" className="zn-iconbtn zn-iconbtn--flat" aria-label={t("page.edit.actions", { name })}>
                  <MoreVertical size={18} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" collisionPadding={16} className="zn-more__list">
                {!isActivity && (
                  <DropdownMenuItem onSelect={() => edit.onChange(index)}>{t("page.edit.change")}</DropdownMenuItem>
                )}
                {!isActivity && edit.onRedraw && edit.canRedraw(session) && (
                  <DropdownMenuItem onSelect={() => edit.onRedraw?.(index)}>{t("page.edit.redraw")}</DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={() => edit.onMove(index)}>{t("page.edit.move")}</DropdownMenuItem>
                {!first && (
                  <DropdownMenuItem onSelect={() => edit.onReorder(index, "up")}>{t("library:weekly.slot.moveUp")}</DropdownMenuItem>
                )}
                {!last && (
                  <DropdownMenuItem onSelect={() => edit.onReorder(index, "down")}>{t("library:weekly.slot.moveDown")}</DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={() => edit.onDuplicate(index)}>{t("page.edit.duplicate")}</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" className="zn-more__danger" onSelect={() => edit.onRemove(index)}>
                  {t("page.edit.remove")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    );
  };

  const offPlanCard = (activity: ComplementaryActivity) => {
    const name = `${t(`activity:discipline.${activity.discipline}`)}, ${t(
      `activity:purpose.${purposeLabelKey(activity.discipline, activity.purpose)}`,
    )}`;
    const body = (
      <>
        <span className="zn-plansess__icon" aria-hidden="true">
          <ActivityIcon name={activity.discipline === "cycling" || activity.discipline === "swimming" ? activity.discipline : "run"} />
        </span>
        <span className="zn-plansess__text">
          <span className="zn-plansess__name">{name}</span>
          {facts(activity.durationMin, activity.distanceKm ?? null)}
        </span>
      </>
    );
    return (
      <div key={activity.id} className="zn-plansess" data-status="done" data-kind="offplan">
        <span className="zn-plansess__tag">{t("page.tag.offPlan")}</span>
        <div className="zn-plansess__card">
          <span className="zn-plansess__state" data-status="done" role="img" aria-label={t("page.status.offPlan", { name })}>
            <Check size={16} />
          </span>
          {onOpenActivity && !editing ? (
            <button type="button" className="zn-plansess__open" onClick={() => onOpenActivity(activity)}>
              {body}
            </button>
          ) : (
            <span className="zn-plansess__open" data-static="true">
              {body}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <ol className="zn-plandays" data-mode={mode}>
        {model.days.map((day) => {
          const blocked = blockedDays?.has(day.dayOfWeek) ?? false;
          const over = !blocked && drag?.over?.week === model.weekNumber && drag.over.day === day.dayOfWeek;
          const movable = editing ? day.sessions.filter((slot) => slot.kind === "workout" || slot.kind === "activity") : [];
          const dropAfter = over && drag?.over?.before === undefined
            ? movable.filter((slot) => drag?.source.week !== model.weekNumber || drag.source.index !== slot.index).at(-1)
            : undefined;
          const many = !editing && day.sessions.length + day.offPlan.length > 1;
          // La date s'aligne sur la première carte, pas sur l'étiquette posée
          // au-dessus d'elle.
          const tagged =
            !blocked &&
            ((day.sessions[0] && (day.sessions[0].tag || day.sessions[0].kind === "intermediate")) ||
              (day.sessions.length === 0 && day.offPlan.length > 0 && !editing));
          return (
            <li
              key={day.dayOfWeek}
              className="zn-planday"
              data-today={day.isToday || undefined}
              data-rest={day.rest || undefined}
              data-over={over || undefined}
              data-week={model.weekNumber}
              data-day={day.dayOfWeek}
              data-tagged={tagged || undefined}
              data-drop-week={editing ? model.weekNumber : undefined}
              data-drop-day={editing ? day.dayOfWeek : undefined}
            >
              <div className="zn-planday__date">
                <span className="zn-planday__box">
                  <span className="zn-planday__dow">{f.dayShort(day.date)}</span>
                  <span className="zn-planday__num">{f.dayNumber(day.date)}</span>
                  <span className="zn-planday__mon">{f.monthShort(day.date)}</span>
                </span>
                {many && <span className="zn-planday__rail" aria-hidden="true" />}
              </div>
              <div className="zn-planday__stack">
                {blocked && <span className="zn-plansess__tag" data-blocked="true">{t("page.tag.blocked")}</span>}
                {/* En mode Modifier, les activités hors plan s'effacent : elles ne
                    sont pas des séances du plan, rien ne s'y déplace ni ne s'y
                    change. Un jour qui n'a qu'elles s'y lit donc en repos. */}
                {(editing ? day.sessions.length === 0 : day.rest) && (
                  <p className="zn-planday__rest">
                    <ActivityIcon name="rest" />
                    {t("page.day.rest")}
                  </p>
                )}
                {day.sessions.map((slot) => card(slot, slot === movable[0], slot === movable.at(-1), slot === dropAfter))}
                {!editing && day.offPlan.map(offPlanCard)}
                {/* Montée dans les deux modes : elle pousse et se replie au
                    changement de mode, jamais au chargement. */}
                {edit && (
                  <div className="zn-planday__grow">
                    <div>
                      <button type="button" className="zn-planday__add" onClick={() => edit.onAdd(day.dayOfWeek)}>
                        <Plus size={16} />
                        {t("page.edit.addSession")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {footer}
    </>
  );
}
