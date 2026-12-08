import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { X, Search, Loader2, ChevronLeft } from "@/components/icons";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import { loadAllWorkouts, loadDisciplineWorkouts } from "@/data/workouts";
import { loadAllStrengthSessions } from "@/data/strength";
import { getCustomWorkouts, isCustomWorkoutId } from "@/lib/customWorkoutStorage";
import { useFavorites } from "@/hooks";
import { useScrollLock } from "@/components/ui/native-dialog";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useSheetDrag } from "@/hooks/useSheetDrag";
import { isStrengthWorkout, type AnyWorkoutTemplate, type WorkoutTemplate } from "@/types";
import type { StrengthWorkoutTemplate } from "@/types/strength";
import { getDateLocale, usePickLang } from "@/lib/i18n-utils";
import { PANEL_ACTIVITY_KINDS, activityWorkoutId, type ActivityKind } from "@/lib/activitySession";
import { loadCommutePattern } from "@/lib/athleteProfile";
import {
  PICKER_FAMILIES,
  matchesSearch,
  measureWorkout,
  pickerFamilies,
  type PickerFamily,
} from "@/lib/libraryFilters";
import { suggestForDay, type DayContext } from "@/lib/daySuggestions";
import { placedDurationFor } from "@/lib/sessionPrecision";
import { ZoneBar, toZoneBarBlocks } from "@/components/visualization/ZoneBar";
import { normalizeSearch } from "@/lib/search-utils";

// ── Views ─────────────────────────────────────────────────────────

/**
 * Two levels, the families of the library (`PICKER_FAMILIES`): the home
 * (suggestions for the day, the families, favourites, mine, create), then one
 * family's sessions. Typing in the search skips the home and lists results.
 */
type View = "home" | PickerFamily | "favorites" | "mine";

/** What Renfo et autres holds: the catalogues that are not running categories. */
type Other = "strength" | "cycling" | "swimming" | "activities";
const OTHERS: Other[] = ["strength", "cycling", "swimming", "activities"];

const SHORT_MAX_MIN = 45;

const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

// ── Props ─────────────────────────────────────────────────────────

/** The week the day sits in: what Pour ce jour reads, and the subtitle. */
export interface AddSessionContext extends DayContext {
  date?: Date;
}

interface PlanWorkoutPanelProps {
  isOpen: boolean;
  onClose: () => void;
  /** Render as inline content (no fixed positioning), used on desktop/tablet */
  inline?: boolean;
  /** Open the catalogue in a modal sheet from a named plan day. */
  side?: "bottom" | "right";
  /** Mobile: tap a workout to select it, then tap a calendar cell to place it */
  onSelectWorkout?: (workoutId: string, workout?: AnyWorkoutTemplate) => void;
  /**
   * The day a tapped session lands on. With `onDayChange`, the panel shows
   * the seven days so the day can be picked from the panel itself, which is
   * what the dock's "add a session" needs: it opens without a day chosen.
   */
  day?: number;
  onDayChange?: (day: number) => void;
  /** The door to the builder: a session made to the minute, placed on `day`. */
  onCreateWorkout?: () => void;
  /** Without it, no suggestions: they are read on the week. */
  context?: AddSessionContext;
}

// ── Component ─────────────────────────────────────────────────────

export function PlanWorkoutPanel({
  isOpen,
  onClose,
  inline,
  side,
  onSelectWorkout,
  day,
  onDayChange,
  onCreateWorkout,
  context,
}: PlanWorkoutPanelProps) {
  const { t } = useTranslation("plan");
  const { t: tLibrary } = useTranslation("library");
  const pick = usePickLang();
  const [allWorkouts, setAllWorkouts] = useState<WorkoutTemplate[]>([]);
  const [cyclingWorkouts, setCyclingWorkouts] = useState<WorkoutTemplate[]>([]);
  const [swimmingWorkouts, setSwimmingWorkouts] = useState<WorkoutTemplate[]>([]);
  const [strengthSessions, setStrengthSessions] = useState<StrengthWorkoutTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("home");
  const [other, setOther] = useState<Other>("strength");
  const [shortOnly, setShortOnly] = useState(false);
  const [trackOnly, setTrackOnly] = useState(false);
  const { favorites } = useFavorites();

  // Le vélotaf du profil, lu à l'ouverture : c'est une habitude déclarée, et
  // la ligne sous l'entrée dit avec quelle durée elle se posera.
  const commutePattern = useMemo(() => (isOpen ? loadCommutePattern() : null), [isOpen]);

  // Le calendrier derrière ne bouge plus sous le doigt. Compteur partagé avec
  // les autres panneaux, donc un dialogue ouvert par-dessus ne le rend pas trop tôt.
  //
  // La requête média n'est pas un raffinement : les deux modes sont montés en
  // même temps et c'est le CSS qui cache la sheet au-dessus de 900px
  // (plan-calendar.css, le seuil où le rail se replie). Sans elle, ouvrir le
  // panneau latéral sur desktop figeait le défilement de la page entière au
  // nom d'une sheet que personne ne voyait. Le même seuil que le CSS, pas
  // 767 : entre 768 et 900 la sheet était à l'écran et la page défilait
  // dessous.
  const sheetIsOnScreen = useMediaQuery("(max-width: 900px)");
  useScrollLock(isOpen && !side && !inline && sheetIsOnScreen);

  // Le glisser-pour-fermer est le même que celui des sheets de la primitive :
  // hooks/useSheetDrag.ts. La prise est marquée data-sheet-handle ci-dessous.
  const sheetDrag = useSheetDrag(!side && !inline, onClose);

  // Every catalog loads when the panel opens: running (with the sessions the
  // builder made), strength, cycling and swimming. Each opening starts from
  // the home, with nothing typed.
  useEffect(() => {
    if (!isOpen) return;
    setView("home");
    setSearch("");
    setShortOnly(false);
    setTrackOnly(false);
    setIsLoading(true);
    Promise.all([
      loadAllWorkouts(),
      loadAllStrengthSessions(),
      loadDisciplineWorkouts("cycling"),
      loadDisciplineWorkouts("swimming"),
    ]).then(([workouts, strength, cycling, swimming]) => {
      setAllWorkouts([...workouts, ...getCustomWorkouts()]);
      setStrengthSessions(strength);
      setCyclingWorkouts(cycling);
      setSwimmingWorkouts(swimming);
      setIsLoading(false);
    });
  }, [isOpen]);

  const families = useMemo(() => pickerFamilies(allWorkouts), [allWorkouts]);

  const suggestions = useMemo(() => {
    if (!context || day == null || isLoading) return [];
    return suggestForDay({
      ...context,
      day,
      workouts: allWorkouts.filter((w) => !isCustomWorkoutId(w.id)),
      strength: strengthSessions,
    });
  }, [context, day, isLoading, allWorkouts, strengthSessions]);

  const openView = (next: View) => {
    setView(next);
    setShortOnly(false);
    setTrackOnly(false);
  };

  // What the current view draws from, before search and the two filters.
  const pool = useMemo((): AnyWorkoutTemplate[] => {
    const everything = [...allWorkouts, ...cyclingWorkouts, ...swimmingWorkouts, ...strengthSessions];
    if (view === "home") return everything;
    if (view === "favorites") return everything.filter((w) => favorites.includes(w.id));
    if (view === "mine") return allWorkouts.filter((w) => isCustomWorkoutId(w.id));
    if (view === "other") {
      if (other === "strength") return strengthSessions;
      if (other === "cycling") return cyclingWorkouts;
      if (other === "swimming") return swimmingWorkouts;
      return [];
    }
    const categories = PICKER_FAMILIES.find((f) => f.id === view)?.categories ?? [];
    return allWorkouts.filter((w) => categories.includes(w.category));
  }, [view, other, allWorkouts, cyclingWorkouts, swimmingWorkouts, strengthSessions, favorites]);

  // Spaces alone are no search; accents and case do not count, as in the library.
  const query = normalizeSearch(search.trim());
  const searched = useMemo(() => pool.filter((w) => matchesSearch(w, query)), [pool, query]);
  const hasTrack = useMemo(() => searched.some((w) => measureWorkout(w).needsTrack), [searched]);
  const hasShort = useMemo(() => searched.some((w) => placedDurationFor(w) <= SHORT_MAX_MIN), [searched]);

  // By the duration a session will be placed with, the one each row shows;
  // inside a family, first in the order of its categories, so the VMA comes
  // before the tests in Fractionné.
  const listed = useMemo(() => {
    const byDuration = searched
      .filter(
        (w) =>
          (!shortOnly || placedDurationFor(w) <= SHORT_MAX_MIN) &&
          (!trackOnly || measureWorkout(w).needsTrack),
      )
      .sort((a, b) => placedDurationFor(a) - placedDurationFor(b) || a.id.localeCompare(b.id));
    const order = PICKER_FAMILIES.find((f) => f.id === view)?.categories;
    if (!order?.length) return byDuration;
    const rank = (w: AnyWorkoutTemplate) => (isStrengthWorkout(w) ? 0 : order.indexOf(w.category));
    return byDuration.sort((a, b) => rank(a) - rank(b));
  }, [searched, shortOnly, trackOnly, view]);

  const activityLabel = (kind: ActivityKind) => t(`crossTraining.${kind}`);
  const showActivities = (view === "other" && other === "activities") || (view === "home" && !!query);
  const activities = showActivities
    ? PANEL_ACTIVITY_KINDS.filter((kind) => !query || normalizeSearch(activityLabel(kind)).includes(query))
    : [];

  const select = (workoutId: string, workout?: AnyWorkoutTemplate) => {
    onSelectWorkout?.(workoutId, workout);
    if (!inline) onClose();
  };

  // La feuille s'ouvre sur son corps, pas sur la recherche : un champ pris
  // d'office ouvre le clavier, et sur iOS un zoom, sur une question que
  // personne n'a posée. Même geste que `WeekSessionSheet`.
  const bodyRef = useRef<HTMLDivElement>(null);

  const subtitle = useMemo(() => {
    const date = context?.date
      ? context.date.toLocaleDateString(getDateLocale(), { weekday: "long", day: "numeric", month: "short" })
      : day != null
        ? tLibrary(`weekly.days.${day}`)
        : "";
    const parts = [
      date && date.charAt(0).toUpperCase() + date.slice(1),
      context?.weekNumber ? t("workoutPanel.weekPart", { n: context.weekNumber }) : "",
      context?.phase ? t("workoutPanel.phasePart", { phase: t(`shared.phase.${context.phase}`) }) : "",
    ];
    return parts.filter(Boolean).join(", ");
  }, [context, day, t, tLibrary]);

  // The duration the session is placed with, not the template's: a loose
  // session lands on the middle of its range (`placedDurationFor`).
  const durationOf = useCallback((w: AnyWorkoutTemplate) => formatDurationMinutes(placedDurationFor(w)), []);

  // ── Don't render if closed ───────────────────────────────────
  if (!isOpen && !side) return null;

  const Item = inline ? "div" : "button";
  const row = (
    id: string,
    name: string,
    options: { workout?: AnyWorkoutTemplate; reason?: string; sub?: string; duration?: string },
  ) => (
    <Item
      type={inline ? undefined : "button"}
      key={id}
      data-workout-id={id}
      draggable={!!inline}
      onDragStart={
        inline
          ? (e: React.DragEvent) => {
              e.dataTransfer.effectAllowed = "copyMove";
              e.dataTransfer.setData("workout-id", id);
            }
          : undefined
      }
      onClick={() => select(id, options.workout)}
      // Inline the row stays a div (a draggable button drags badly in Firefox),
      // but when a click places it, the keyboard must reach it too.
      {...(inline && onSelectWorkout
        ? {
            role: "button",
            tabIndex: 0,
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              select(id, options.workout);
            },
          }
        : {})}
      className="zn-planpanel__item"
      data-draggable={inline ? "true" : undefined}
    >
      <span className="zn-planpanel__item-main">
        <span className="zn-planpanel__item-head">
          <span className="zn-planpanel__item-name">{name}</span>
          {options.duration && <span className="zn-planpanel__item-dur">{options.duration}</span>}
        </span>
        {options.reason && <span className="zn-planpanel__item-reason">{options.reason}</span>}
        {options.sub && <span className="zn-planpanel__item-sub">{options.sub}</span>}
        {options.workout && <RowFacts workout={options.workout} />}
      </span>
      {inline && <Grab />}
    </Item>
  );

  const atHome = view === "home" && !query;
  const title =
    view === "home"
      ? t("workoutPanel.title")
      : view === "favorites" || view === "mine"
        ? t(`workoutPanel.${view}`)
        : t(`workoutPanel.families.${view}.name`);

  const emptyMessage =
    view === "mine" && !query
      ? t("workoutPanel.noMine")
      : view === "favorites" && !query
        ? t("workoutPanel.noFavorites")
        : t("workoutPanel.noMatching");

  const home = (
    <>
      {suggestions.length > 0 && (
        <section className="zn-planpanel__section">
          <h3 className="zn-planpanel__kicker">{t("workoutPanel.forThisDay")}</h3>
          {suggestions.map((s) =>
            row(s.workout.id, pick(s.workout, "name"), {
              workout: s.workout,
              reason: t(`workoutPanel.reasons.${s.reason}`),
              duration: durationOf(s.workout),
            }),
          )}
        </section>
      )}

      <section className="zn-planpanel__section">
        <h3 className="zn-planpanel__kicker">{t("workoutPanel.byFamily")}</h3>
        <div className="zn-planpanel__tiles">
          {families.map((family) => (
            <button key={family} type="button" className="zn-planpanel__tile" onClick={() => openView(family)}>
              <span className="zn-planpanel__tile-name">{t(`workoutPanel.families.${family}.name`)}</span>
              <span className="zn-planpanel__tile-hint">{t(`workoutPanel.families.${family}.hint`)}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="zn-planpanel__doors">
        <button type="button" className="zn-planpanel__chip" onClick={() => openView("favorites")}>
          {t("workoutPanel.favorites")}
        </button>
        <button type="button" className="zn-planpanel__chip" onClick={() => openView("mine")}>
          {t("workoutPanel.mine")}
        </button>
        {onCreateWorkout && (
          <button type="button" className="zn-planpanel__chip" onClick={onCreateWorkout}>
            {t("workoutPanel.create")}
          </button>
        )}
      </div>
    </>
  );

  // The few filters that matter inside a family; the sports inside Renfo et autres.
  const filters =
    view === "other" ? (
      <div className="zn-planpanel__chips" role="group" aria-label={title}>
        {OTHERS.map((o) => (
          <button
            key={o}
            type="button"
            className="zn-planpanel__chip"
            aria-pressed={o === other}
            onClick={() => setOther(o)}
          >
            {t(`workoutPanel.groups.${o}`)}
          </button>
        ))}
      </div>
    ) : view !== "home" && view !== "favorites" && view !== "mine" ? (
      <div className="zn-planpanel__chips" role="group" aria-label={title}>
        <button
          type="button"
          className="zn-planpanel__chip"
          aria-pressed={!shortOnly && !trackOnly}
          onClick={() => {
            setShortOnly(false);
            setTrackOnly(false);
          }}
        >
          {t("workoutPanel.all", { count: searched.length })}
        </button>
        {(hasShort || shortOnly) && (
          <button
            type="button"
            className="zn-planpanel__chip"
            aria-pressed={shortOnly}
            onClick={() => setShortOnly((v) => !v)}
          >
            {t("workoutPanel.short", { minutes: SHORT_MAX_MIN })}
          </button>
        )}
        {(hasTrack || trackOnly) && (
          <button
            type="button"
            className="zn-planpanel__chip"
            aria-pressed={trackOnly}
            onClick={() => setTrackOnly((v) => !v)}
          >
            {t("workoutPanel.track")}
          </button>
        )}
      </div>
    ) : null;

  const results = (
    <>
      {listed.map((w) => row(w.id, pick(w, "name"), { workout: w, duration: durationOf(w) }))}
      {activities.map((kind) =>
        row(activityWorkoutId(kind), activityLabel(kind), {
          sub:
            kind === "commute" && commutePattern
              ? t("workoutPanel.commuteProfile", { minutes: commutePattern.durationMin })
              : undefined,
        }),
      )}
      {listed.length === 0 && activities.length === 0 && (
        <div className="zn-planpanel__state">
          <p className="zn-body zn-body--sm zn-muted">{emptyMessage}</p>
          {view === "favorites" && !query && (
            <p className="zn-caption zn-faint">{t("workoutPanel.favoritesHint")}</p>
          )}
        </div>
      )}
    </>
  );

  const panelContent = (
    <div className="zn-planpanel__body" ref={bodyRef} tabIndex={side ? -1 : undefined}>
      {/* Header, the sheet's drag handle on a phone. */}
      <div className="zn-planpanel__bar" data-sheet-handle={!inline || undefined}>
        {view !== "home" && (
          <button
            type="button"
            className="zn-planpanel__back"
            onClick={() => openView("home")}
            aria-label={t("workoutPanel.back")}
          >
            <ChevronLeft />
          </button>
        )}
        <div className="zn-planpanel__heading">
          {side ? (
            <SheetTitle className="zn-planpanel__title">{title}</SheetTitle>
          ) : (
            <h2 className="zn-planpanel__title">{title}</h2>
          )}
          {subtitle && <p className="zn-planpanel__sub">{subtitle}</p>}
        </div>
        {!side && (
          <button
            type="button"
            onClick={onClose}
            className="zn-planpanel__close"
            aria-label={t("workoutPanel.close")}
          >
            <X />
          </button>
        )}
      </div>

      {/* La consigne reste au desktop, où le geste (glisser) ne va pas de soi.
          Sur la sheet elle coûtait 37px des 251 de liste pour redire ce que
          l'utilisateur vient de faire en appuyant sur +. */}
      {inline && (
        <p className="zn-planpanel__hint">
          {onSelectWorkout
            ? t("workoutPanel.hintClick")
            : t("workoutPanel.hintDrag")}
        </p>
      )}

      {/* The day a tapped session lands on, when it can be chosen here. */}
      {onSelectWorkout && day != null && onDayChange && (
        <div className="zn-planpanel__days" role="group" aria-label={t("workoutPanel.day")}>
          {DAYS.map((d) => (
            <button
              key={d}
              type="button"
              className="zn-planpanel__day"
              aria-pressed={d === day}
              onClick={() => onDayChange(d)}
            >
              {tLibrary(`weekly.daysShort.${d}`)}
            </button>
          ))}
        </div>
      )}

      <div className="zn-planpanel__search">
        <Search />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("workoutPanel.searchPlaceholder")}
          aria-label={t("workoutPanel.searchPlaceholder")}
          className="zn-planpanel__input"
        />
      </div>

      <div className="zn-planpanel__list">
        {filters}
        {isLoading ? (
          <div className="zn-planpanel__state">
            <Loader2 className="zn-planpanel__loader" />
          </div>
        ) : atHome ? (
          home
        ) : (
          results
        )}
      </div>
    </div>
  );

  if (side) {
    return (
      <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <SheetContent side={side} className="zn-planpanel zn-planpanel--modal" aria-describedby={undefined} initialFocus={bodyRef}>
          {panelContent}
        </SheetContent>
      </Sheet>
    );
  }

  // Inline mode: render content directly (used in desktop flex layout)
  if (inline) {
    return (
      <div className="zn-planpanel" data-mode="inline">
        {panelContent}
      </div>
    );
  }

  return (
    <>
      {/* Backdrop */}
      <div className="zn-planpanel__scrim" onClick={onClose} />
      <div
        {...sheetDrag}
        className="zn-planpanel"
        data-mode="sheet"
        data-open={isOpen}
      >
        {/* Drag handle */}
        <div data-sheet-handle className="zn-planpanel__grip" />
        {panelContent}
      </div>
    </>
  );
}

/** The first sentence of a description: what the session is, in a line or two. */
function firstSentence(text: string): string {
  const trimmed = text.trim();
  const end = trimmed.search(/[.!?](\s|$)/);
  return end === -1 ? trimmed : trimmed.slice(0, end + 1);
}

/**
 * What a session is and how it runs, under its name: the first sentence of
 * its description, then the library's condensed zone profile. Strength has no
 * zone, and its category shows only without a description.
 */
function RowFacts({ workout }: { workout: AnyWorkoutTemplate }) {
  const pick = usePickLang();
  const { t: tStrength } = useTranslation("strength");
  const strength = isStrengthWorkout(workout);
  const blocks = useMemo(
    () => (strength ? [] : toZoneBarBlocks(workout as WorkoutTemplate)),
    [workout, strength],
  );
  const description = firstSentence(pick(workout, "description") ?? "");
  return (
    <>
      {description && <span className="zn-planpanel__item-desc">{description}</span>}
      {strength ? (
        // Its description already says what it works on; the category only
        // stands in when there is none.
        !description && <span className="zn-planpanel__item-kind">{tStrength(`categories.${workout.category}`)}</span>
      ) : (
        blocks.length > 0 && (
          <ZoneBar condense decorative blocks={blocks} height={24} className="zn-planpanel__item-profile" />
        )
      )}
    </>
  );
}

/** The six-dot drag mark, on every draggable item. */
function Grab() {
  return (
    <span className="zn-planpanel__grab">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none">
        <circle cx="9" cy="5" r="2" />
        <circle cx="15" cy="5" r="2" />
        <circle cx="9" cy="12" r="2" />
        <circle cx="15" cy="12" r="2" />
        <circle cx="9" cy="19" r="2" />
        <circle cx="15" cy="19" r="2" />
      </svg>
    </span>
  );
}
