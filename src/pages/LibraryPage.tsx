import { PageLine } from "@/components/layout/PageLine";
import { CategoryIcon } from "@/components/domain/CategoryIcon";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useNavigationType, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Search,
  SlidersHorizontal,
  X,
} from "@/components/icons";
import { useLanguage, usePickLocale, usePickLang } from "@/lib/i18n-utils";
import { localeTo } from "@/lib/seo/locale-to";
import { preloadWorkoutDetail } from "@/lib/sharedTransition";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollToTop } from "@/components/ui/scroll-to-top";
import { WorkoutFilters, WorkoutRow, WorkoutTable, ZoneBadge } from "@/components/domain";
import { SEOHead } from "@/components/seo";
import { HubNav, navSection } from "@/components/layout";
import { useFavoriteIds, useKeyboardShortcuts, useWorkouts } from "@/hooks";
import { useAppStats } from "@/hooks/useAppStats";
import { useStrengthWorkouts } from "@/hooks/useStrengthWorkouts";
import { useCrossDisciplineWorkouts } from "@/hooks/useCrossDisciplineWorkouts";
import { formatDurationMinutes, ZoneScale } from "@/components/visualization";
import { categories } from "@/data/workouts";
import type { AnyWorkoutTemplate, WorkoutCategory, ZoneNumber } from "@/types";
import { useRadioRail } from "@/hooks/useRadioRail";
import { useSettings } from "@/hooks/useSettings";
import { resolvePractice, saveLastPractice } from "@/lib/practicePrefs";
import { visiblePractices } from "@/lib/settingsSchema";
import { PRACTICE_META, type Practice } from "@/types/practice";
import { PRACTICE_ART } from "@/components/domain/practice-art";
import { isServerSnapshot } from "@/prerender/snapshot";
import {
  LIBRARY_SORTS,
  type SortDir,
  countActiveFilters,
  defaultFilters,
  familyIndex,
  filterWorkouts,
  isLibraryAtRest,
  parseLibraryParams,
  serializeLibraryParams,
  sortWorkouts,
  type ActivityType,
  type FamilyEntry,
  type LibrarySort,
  type WorkoutFiltersState,
} from "@/lib/libraryFilters";

const PAGE_SIZE = 24;

/** Le bureau, à partir de 1024 px : la ligne où la barre du haut montre ses menus. */
const WIDE_QUERY = "(min-width: 1024px)";

/** Les sports qui ne sont pas la course, sous les familles. */
const OTHER_SPORTS: ActivityType[] = ["cycling", "swimming", "strength"];

/**
 * Le bureau ou le téléphone, ou les deux.
 *
 * Sur une page prérendue, le premier rendu doit égaler celui du serveur, qui
 * ne connaît pas la largeur d'écran : il rend alors les deux présentations, et
 * `library.css` en montre une. Le premier effet tranche et la page ne garde
 * que la bonne. Hors prérendu, la réponse est connue dès le premier rendu.
 */
function useWideLayout(): boolean | null {
  const [wide, setWide] = useState<boolean | null>(() =>
    isServerSnapshot() || typeof window === "undefined"
      ? null
      : window.matchMedia(WIDE_QUERY).matches,
  );
  useEffect(() => {
    const mql = window.matchMedia(WIDE_QUERY);
    setWide(mql.matches);
    const onChange = (event: MediaQueryListEvent) => setWide(event.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return wide;
}

/** Ce qu'un changement de sport rend caduc : un filtre qu'on ne voit plus ne doit pas filtrer. */
function filtersForActivity(prev: WorkoutFiltersState, next: ActivityType): WorkoutFiltersState {
  const endurance = next === "running" || next === "cycling" || next === "swimming";
  return {
    ...prev,
    ...(next === "strength" ? { category: [], peak: [] } : {}),
    // Le D+ et les côtes sont des notions de course ; Sans piste, lui, est un
    // raccourci visible partout et ne trie rien hors course.
    ...(next !== "running" && next !== "all"
      ? { terrain: prev.terrain.filter((t) => t === "no_track"), minElevationM: 0 }
      : {}),
    ...(endurance ? { strengthCategory: [], equipment: [], muscleGroup: [] } : {}),
  };
}

export function LibraryPage() {
  const pickLocale = usePickLocale();
  const pickLang = usePickLang();
  const { t } = useTranslation(["library", "common"]);
  const lang = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigationType = useNavigationType();
  const { settings } = useSettings();
  const stats = useAppStats();
  const wide = useWideLayout();

  const { workouts: runningWorkouts, isLoading: isLoadingRunning } = useWorkouts();
  const { workouts: strengthWorkouts, isLoading: isLoadingStrength } = useStrengthWorkouts();
  const { workouts: cyclingWorkouts, isLoading: isLoadingCycling } =
    useCrossDisciplineWorkouts("cycling");
  const { workouts: swimmingWorkouts, isLoading: isLoadingSwimming } =
    useCrossDisciplineWorkouts("swimming");

  const searchInputRef = useRef<HTMLInputElement>(null);
  useKeyboardShortcuts({ searchRef: searchInputRef });

  /* L'état de la page vit dans React, l'URL en est l'écho : le même lien
     rejoue la même bibliothèque. `parseLibraryParams` convertit les anciens
     liens (terrain=flat, maxDuration, ?q=). */
  const allowedPractices = visiblePractices(settings);
  const initial = useMemo(() => parseLibraryParams(searchParams), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [activityType, setActivityType] = useState<ActivityType>(initial.activityType);
  const [practice, setPractice] = useState<Practice | null>(() =>
    resolvePractice(initial.practice, allowedPractices),
  );
  const [filters, setFilters] = useState<WorkoutFiltersState>(initial.filters);
  const [sort, setSort] = useState<LibrarySort>(initial.sort);
  const [dir, setDir] = useState<SortDir>(initial.dir);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [filtersOpen, setFiltersOpen] = useState(false);

  /* Ouvrir ou fermer une famille POUSSE une entrée d'historique : le geste
     retour du téléphone ramène à l'index au lieu de quitter la page. Tout le
     reste remplace l'entrée courante, une liste de filtres n'est pas un
     chemin qu'on voudrait remonter un par un. */
  const historyMode = useRef<"push" | "replace">("replace");

  const serialized = serializeLibraryParams({ activityType, practice, filters, sort, dir }).toString();

  useEffect(() => {
    if (serialized === searchParams.toString()) return;
    const replace = historyMode.current === "replace";
    historyMode.current = "replace";
    setSearchParams(new URLSearchParams(serialized), { replace });
    // L'URL suit l'état ; l'inverse est l'effet suivant.
  }, [serialized]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Le retour arrière : l'URL change sous la page, l'état la rejoint.
     Seulement sur un POP : l'écho de nos propres écritures est un PUSH ou un
     REPLACE, et le relire pendant une frappe rapide rendrait à l'état une
     URL déjà dépassée, la dernière lettre tapée perdue. */
  useEffect(() => {
    if (navigationType !== "POP") return;
    const parsed = parseLibraryParams(searchParams);
    const nextPractice = resolvePractice(parsed.practice, allowedPractices);
    const canonical = serializeLibraryParams({
      activityType: parsed.activityType,
      practice: nextPractice,
      filters: parsed.filters,
      sort: parsed.sort,
      dir: parsed.dir,
    }).toString();
    if (canonical === serialized) return;
    setActivityType(parsed.activityType);
    setPractice(nextPractice);
    setFilters(parsed.filters);
    setSort(parsed.sort);
    setDir(parsed.dir);
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const allWorkouts: AnyWorkoutTemplate[] = useMemo(() => {
    switch (activityType) {
      case "running":
        return runningWorkouts;
      case "strength":
        return strengthWorkouts;
      case "cycling":
        return cyclingWorkouts;
      case "swimming":
        return swimmingWorkouts;
      case "all":
        return [...runningWorkouts, ...cyclingWorkouts, ...swimmingWorkouts, ...strengthWorkouts];
    }
  }, [activityType, runningWorkouts, strengthWorkouts, cyclingWorkouts, swimmingWorkouts]);

  const sportCounts: Record<ActivityType, number> = {
    all: runningWorkouts.length + cyclingWorkouts.length + swimmingWorkouts.length + strengthWorkouts.length,
    running: runningWorkouts.length,
    cycling: cyclingWorkouts.length,
    swimming: swimmingWorkouts.length,
    strength: strengthWorkouts.length,
  };

  const isLoading =
    activityType === "running"
      ? isLoadingRunning
      : activityType === "strength"
        ? isLoadingStrength
        : activityType === "cycling"
          ? isLoadingCycling
          : activityType === "swimming"
            ? isLoadingSwimming
            : isLoadingRunning || isLoadingStrength || isLoadingCycling || isLoadingSwimming;

  // Un filtrage sur ~260 séances ne doit pas bloquer la frappe.
  const deferredFilters = useDeferredValue(filters);
  // Le coeur d'état des rangées lit les favoris ; la page n'a plus de bouton
  // qui les change, donc la liste ne se redessine pas sous le doigt.
  const favorites = useFavoriteIds(true);
  useEffect(preloadWorkoutDetail, []);

  const filterCtx = useMemo(
    () => ({ favorites, practice, activityType }),
    [favorites, practice, activityType],
  );

  const filteredWorkouts = useMemo(
    () => sortWorkouts(filterWorkouts(allWorkouts, deferredFilters, filterCtx), sort, dir),
    // Overlays translate the sessions in place: search again after a switch.
    [allWorkouts, deferredFilters, filterCtx, sort, dir, lang],
  );
  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const families = useMemo(
    () => familyIndex(allWorkouts, { practice, activityType }),
    [allWorkouts, practice, activityType],
  );

  const activeFiltersCount = countActiveFilters(filters, activityType);
  const atRest = isLibraryAtRest(filters, activityType);
  const openFamily = filters.category.length === 1 ? filters.category[0] : null;

  const visibleWorkouts = filteredWorkouts.slice(0, visibleCount);
  const remaining = filteredWorkouts.length - visibleWorkouts.length;

  // ── les gestes ─────────────────────────────────────────────────────────

  const handlePracticeChange = useCallback((next: Practice | null) => {
    setPractice(next);
    // Mémorisée pour ne pas reposer la question au retour ; l'URL fait foi.
    saveLastPractice(next);
  }, []);

  const handleActivityTypeChange = useCallback((next: ActivityType) => {
    setActivityType(next);
    setFilters((prev) => filtersForActivity(prev, next));
  }, []);

  const selectFamily = useCallback((category: WorkoutCategory | null) => {
    historyMode.current = "push";
    setFilters((prev) => ({ ...prev, category: category ? [category] : [] }));
  }, []);

  const selectSport = useCallback(
    (next: ActivityType) => {
      historyMode.current = "push";
      handleActivityTypeChange(next);
    },
    [handleActivityTypeChange],
  );

  const clearFilters = useCallback(() => {
    setActivityType("all");
    setFilters((prev) => ({ ...defaultFilters, category: prev.category, searchQuery: prev.searchQuery }));
  }, []);

  const practiceOptions = useMemo<(Practice | null)[]>(
    () => [null, ...allowedPractices],
    [allowedPractices],
  );
  const practiceRailRef = useRef<HTMLDivElement>(null);
  const practiceRail = useRadioRail<Practice | null>({
    items: practiceOptions,
    value: practice,
    onChange: handlePracticeChange,
    railRef: practiceRailRef,
  });

  /* La pastille retenue revient sous les yeux : sous 640 px le rail défile,
     et une pratique restaurée depuis ?practice=trail pouvait être cochée hors
     champ. */
  useEffect(() => {
    practiceRailRef.current
      ?.querySelector<HTMLElement>(`[data-practice="${practice ?? "all"}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [practice]);

  /* Remonter en haut des résultats quand ce qu'ils contiennent change.

     La bande de commandes colle sous la barre du haut, donc un filtre se pose
     depuis n'importe où dans la page ; sans ce geste, on ouvrait une famille
     depuis le bas de l'index et la liste se réécrivait au-dessus du doigt.
     Deux garde-fous : on ne descend jamais (l'ancre doit être sortie par le
     haut), et rien tant que le panneau est ouvert, il verrouille le
     défilement ; le geste attend sa fermeture. Pas de transition : la liste
     est remplacée net et le haut revient, c'est tout. */
  const listAnchorRef = useRef<HTMLDivElement>(null);
  const pendingScroll = useRef(false);
  const listMounted = useRef(false);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    if (!listMounted.current) {
      listMounted.current = true;
      return;
    }
    pendingScroll.current = true;
  }, [filters, activityType, practice, sort, dir]);

  useEffect(() => {
    if (!pendingScroll.current || filtersOpen) return;
    pendingScroll.current = false;
    const anchor = listAnchorRef.current;
    if (anchor && anchor.getBoundingClientRect().top < 0) {
      anchor.scrollIntoView({ block: "start" });
    }
  });

  const togglePeak = useCallback((zone: ZoneNumber) => {
    setFilters((prev) => ({
      ...prev,
      peak: prev.peak.includes(zone)
        ? prev.peak.filter((z) => z !== zone)
        : [...prev.peak, zone].sort((a, b) => a - b),
    }));
  }, []);

  const cycleSort = () => {
    const index = LIBRARY_SORTS.indexOf(sort);
    setSort(LIBRARY_SORTS[(index + 1) % LIBRARY_SORTS.length]);
    setDir("asc");
  };

  /* Un en-tête de colonne : la colonne déjà triée change de sens, une autre
     se trie dans l'ordre croissant. */
  const sortBy = (key: LibrarySort) => {
    if (key === sort) {
      setDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSort(key);
      setDir("asc");
    }
  };

  // ── les textes ─────────────────────────────────────────────────────────

  const seoDescription = pickLocale({ en: `Browse ${allWorkouts.length} science-based training sessions. Filter by family, intensity peak, duration, and more.`, fr: `Parcourez ${allWorkouts.length} séances d'entraînement scientifiques. Filtrez par famille, pic d'intensité, durée et plus.`, it: `Sfoglia ${allWorkouts.length} sedute di allenamento basate sulla scienza. Filtra per famiglia, picco di intensità, durata e altro.`, de: `Entdecke ${allWorkouts.length} wissenschaftlich fundierte Trainingseinheiten. Filtere nach Familie, Intensitätsspitze, Dauer und mehr.`, es: `Explora ${allWorkouts.length} sesiones de entrenamiento con base científica. Filtra por familia, pico de intensidad, duración y más.` });

  const query = filters.searchQuery.trim();
  const resultTitle = openFamily
    ? t(`categories.${openFamily}`)
    : query
      ? t("results.forQuery", { query })
      : activityType !== "all"
        ? t(`activityToggle.${activityType}`)
        : t("results.all");

  const emptyDescription = filters.favoritesOnly
    ? t("emptyState.noFavoritesDescription")
    : activeFiltersCount > 0
      ? t("emptyState.filteredOut", { count: activeFiltersCount, total: allWorkouts.length })
      : query
        ? t("emptyState.noMatchForQuery", { query, total: allWorkouts.length })
        : t("emptyState.noResultsDescription");

  const nextSort = LIBRARY_SORTS[(LIBRARY_SORTS.indexOf(sort) + 1) % LIBRARY_SORTS.length];
  const showLegend = activityType !== "strength";

  /* Favoris, seul raccourci gardé : les autres (30 min ou moins, Débutant,
     Sans piste) doublaient le panneau Filtres à un geste au-dessus, et
     poussaient Favoris hors de l'écran dans une rangée qui défilait. Favoris
     n'est pas un critère de séance mais un point de départ, comme la
     pratique : sur téléphone il rejoint sa rangée, sur bureau il reste sous
     la recherche. Les deux sont rendus, la CSS choisit (pas de saut à
     l'hydratation). */
  const toggleFavorites = () => setFilters((prev) => ({ ...prev, favoritesOnly: !prev.favoritesOnly }));
  const favoritesChip = (where: "row" | "tools") => (
    <button
      type="button"
      role="checkbox"
      aria-checked={filters.favoritesOnly}
      aria-label={t("shortcuts.favorites")}
      className={`zn-chip zn-lib__fav zn-lib__fav--${where}`}
      onClick={toggleFavorites}
    >
      <Heart filled size={14} className="zn-lib__heart" />
      <span className="zn-lib__favtext">{t("shortcuts.favorites")}</span>
    </button>
  );

  const showMobile = wide !== true;
  const showDesktop = wide !== false;

  return (
    <>
      <SEOHead
        title={t("common:seo.libraryTitle")}
        description={seoDescription}
        canonical="/library"
        jsonLd={{
          "@type": "CollectionPage",
          name: t("common:seo.libraryTitle"),
          description: seoDescription,
          url: "https://zoned.run/library",
        }}
      />

      <div className="zn-lib">
        {/* 1, le catalogue, nommé et compté, et les pages voisines */}
        <header className="zn-lib__head">
          <PageLine>
            <span className="zn-kicker">
              {stats.workouts > 0
                ? t("catalogueFamilies", { workouts: stats.workouts, families: categories.length })
                : "\u00a0"}
            </span>
          </PageLine>
          <h1 className="zn-display zn-lib__title" data-level="2">
            {t("title")}
          </h1>
          {/* Favoris a sa puce juste en dessous : le lien ferait doublon. */}
          <HubNav section={navSection("sessions")} omit={["/favorites"]} />
        </header>

        {/* L'ancre du retour en haut des résultats. Hors de la bande collante :
            un élément déjà collé est toujours en vue, le viser ne bougerait rien. */}
        <div ref={listAnchorRef} className="zn-lib__anchor" aria-hidden="true" />

        {/* 2, chercher : la recherche et la porte du panneau, côte à côte.
            Ce sont les deux gestes qui trouvent une séance, et sur téléphone
            ils tiennent le haut de l'écran pendant tout le défilement
            (library.css). La pratique, elle, se choisit une fois et se
            retient : elle descend d'une rangée et défile avec la page. */}
        <div className="zn-lib__find">
          <div className="zn-lib__search" role="search">
            <Search size={16} className="zn-lib__search-glyph" />
            <input
              ref={searchInputRef}
              type="search"
              className="zn-lib__search-input"
              aria-label={t("filters.searchLabel")}
              aria-keyshortcuts="/"
              placeholder={t("filters.searchPlaceholder")}
              value={filters.searchQuery}
              onChange={(e) => setFilters({ ...filters, searchQuery: e.target.value })}
            />
            {filters.searchQuery ? (
              <button
                type="button"
                className="zn-lib__search-clear"
                aria-label={t("common:actions.clear")}
                onClick={() => setFilters({ ...filters, searchQuery: "" })}
              >
                <X size={14} />
              </button>
            ) : (
              <kbd className="zn-lib__kbd" aria-hidden="true">
                /
              </kbd>
            )}
          </div>

          <FiltersButton
            count={activeFiltersCount}
            open={filtersOpen}
            label={t("filters.title")}
            onOpen={() => setFiltersOpen(true)}
          />
        </div>

        {/* 3, la pratique et les familles. Sur téléphone ce bloc n'a pas de
            boîte (`display: contents`) : le rail des pratiques suit la bande
            collante. Sur bureau c'est la colonne de gauche, collante, et
            l'index des familles. */}
        <div className="zn-lib__side">
          {/* `role="radiogroup"` est déclaré, donc son contrat clavier est dû :
              un seul arrêt de tabulation, les flèches déplacent et cochent
              (`useRadioRail`). */}
          <div className="zn-lib__practice-row">
          <div
            ref={practiceRailRef}
            className="zn-lib__practice-rail"
            role="radiogroup"
            aria-label={t("practice.label")}
            onKeyDown={practiceRail.onKeyDown}
          >
            {practiceOptions.map((option) => {
              const active = practice === option;
              const meta = option ? PRACTICE_META[option] : null;
              return (
                <button
                  key={option ?? "all"}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  data-practice={option ?? "all"}
                  data-state={active ? "active" : "inactive"}
                  className="zn-lib__practice"
                  onClick={() => handlePracticeChange(option)}
                >
                  {meta ? (pickLang(meta, "label")) : t("practice.all")}
                </button>
              );
            })}
          </div>
          {favoritesChip("row")}
          </div>

          {/* Bureau : la colonne est l'index. Toutes en tête, puis les familles
              non vides de la pratique et du sport regardés. */}
          {showDesktop && (
            <nav className="zn-lib__families" aria-label={t("families.label")}>
              {families.length > 0 && (
                <>
                  <span className="zn-kicker zn-lib__sidelabel" aria-hidden="true">
                    {t("families.label")}
                  </span>
                  <ul className="zn-lib__famlist">
                    <li>
                      <button
                        type="button"
                        className="zn-lib__fam"
                        aria-pressed={filters.category.length === 0}
                        onClick={() => selectFamily(null)}
                      >
                        {t("families.all")}
                      </button>
                    </li>
                    {families.map((family) => (
                      <li key={family.category}>
                        <button
                          type="button"
                          className="zn-lib__fam"
                          aria-pressed={openFamily === family.category}
                          onClick={() => selectFamily(family.category)}
                        >
                          <span className="zn-category-label"><CategoryIcon category={family.category} size="sm" />{t(`categories.${family.category}`)}</span>
                          <span className="zn-mono zn-lib__famcount">{family.count}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <SidebarSports
                activityType={activityType}
                counts={sportCounts}
                onSelect={(sport) => selectSport(activityType === sport ? "all" : sport)}
              />
            </nav>
          )}
        </div>

        {/* Bureau : Favoris sous la recherche, en tête des résultats. */}
        <div className="zn-lib__tools">{favoritesChip("tools")}</div>

        {/* 4, l'index des familles (téléphone, au repos) ou les résultats */}
        <section
          className="zn-lib__main"
          aria-busy={isLoading}
          onPointerEnter={preloadWorkoutDetail}
          onFocus={preloadWorkoutDetail}
        >
          {isLoading ? (
            <div className="zn-lib__skeletons" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="zn-lib__skeleton">
                  <Skeleton className="zn-lib__skeleton-title" />
                  <Skeleton variant="zone-shimmer" className="zn-lib__skeleton-bar" />
                  <Skeleton className="zn-lib__skeleton-line" />
                </div>
              ))}
            </div>
          ) : (
            <>
              {atRest && showMobile && (
                <FamilyIndex
                  families={families}
                  activityType={activityType}
                  counts={sportCounts}
                  onOpenFamily={selectFamily}
                  onSelectSport={selectSport}
                />
              )}

              {!(atRest && wide === false) && (
              <div className="zn-lib__results" data-rest={atRest || undefined}>
                {openFamily && (
                  <button type="button" className="zn-lib__back" onClick={() => selectFamily(null)}>
                    <ChevronLeft size={16} />
                    {t("results.backToFamilies")}
                  </button>
                )}

                <div className="zn-lib__resulthead">
                  <h2 className="zn-lib__resulttitle">
                    {openFamily && <CategoryIcon category={openFamily} size="sm" />}
                    {resultTitle}{" "}
                    <span className="zn-mono zn-lib__count" aria-live="polite">
                      {t("meta.results", { count: filteredWorkouts.length })}
                    </span>
                  </h2>
                  {/* Rien à trier dans une liste vide. */}
                  {filteredWorkouts.length > 1 && (
                    <button
                      type="button"
                      className="zn-lib__sort"
                      aria-label={t("sort.cycle", {
                        current: t(`sort.word.${sort}`),
                        next: t(`sort.word.${nextSort}`),
                      })}
                      onClick={cycleSort}
                    >
                      {t(`sort.by.${sort}`)}
                      <ChevronDown size={16} />
                    </button>
                  )}
                  {filteredWorkouts.length > 1 && (
                    <button
                      type="button"
                      className="zn-lib__sortdir"
                      data-dir={dir}
                      aria-label={t("sort.reverse", { current: t(`sort.dir.${dir}`) })}
                      onClick={() => setDir((d) => (d === "asc" ? "desc" : "asc"))}
                    >
                      <ArrowUp size={16} />
                    </button>
                  )}
                </div>

                {/* La légende EST le filtre de pic : toucher Z2 garde les séances
                    qui culminent en Z2, comme la rangée du panneau, qui suit.
                    Elle reste là quand le pic vide la liste, sinon on ne
                    pourrait plus défaire d'ici ce qu'on y a fait. */}
                {showLegend && (filteredWorkouts.length > 0 || filters.peak.length > 0) && (
                  <ZoneScale
                    className="zn-lib__legend"
                    title={t("filters.peak")}
                    selected={filters.peak}
                    onToggle={togglePeak}
                  />
                )}

                {filteredWorkouts.length > 0 ? (
                  <>
                    {showMobile && (
                      <ul className="zn-lib__rows">
                        {visibleWorkouts.map((workout) => (
                          <li key={workout.id}>
                            <WorkoutRow workout={workout} favorite={favoriteSet.has(workout.id)} />
                          </li>
                        ))}
                      </ul>
                    )}
                    {showDesktop && (
                      <WorkoutTable
                        workouts={visibleWorkouts}
                        favorites={favoriteSet}
                        sort={sort}
                        dir={dir}
                        onSort={sortBy}
                        caption={resultTitle}
                      />
                    )}

                    <div className="zn-lib__more">
                      {remaining > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          className="zn-lib__more-btn"
                          onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                        >
                          {t("showMore", { count: remaining })}
                        </Button>
                      )}
                      <p className="zn-mono zn-lib__showing">
                        {t("showingCount", {
                          visible: visibleWorkouts.length,
                          total: filteredWorkouts.length,
                        })}
                      </p>
                    </div>
                  </>
                ) : (
                  <EmptyState
                    variant="no-results"
                    icon={Search}
                    // La figure de la pratique regardée : un rayon trail vide montre la montée.
                    art={practice ? PRACTICE_ART[practice] : undefined}
                    title={
                      filters.favoritesOnly ? t("emptyState.noFavorites") : t("emptyState.noResults")
                    }
                    description={emptyDescription}
                    // L'action nomme ce qu'elle défait.
                    action={
                      activeFiltersCount > 0 ? (
                        <Button variant="outline" onClick={clearFilters}>
                          {t("clearFilters")}
                        </Button>
                      ) : query ? (
                        <Button
                          variant="outline"
                          onClick={() => setFilters({ ...filters, searchQuery: "" })}
                        >
                          {t("clearSearch")}
                        </Button>
                      ) : (
                        <Button variant="outline" onClick={() => selectFamily(null)}>
                          {t("results.backToFamilies")}
                        </Button>
                      )
                    }
                  />
                )}
              </div>
              )}
            </>
          )}
        </section>

        {!isLoading && allWorkouts.length > 0 && (
          <Disclosure className="zn-crawl" label={t("catalogueIndex")}>
            <nav aria-label={t("catalogueIndex")}>
              <ul className="zn-crawl__list">
                {allWorkouts.map((workout) => (
                  <li key={workout.id}>
                    <Link to={localeTo(`/workout/${workout.id}`, lang)}>
                      {(pickLang(workout, "name") || workout.name)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </Disclosure>
        )}
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="right" className="zn-lib__filters-panel">
          <SheetHeader>
            <SheetTitle>{t("filters.title")}</SheetTitle>
          </SheetHeader>
          <div className="zn-lib__filters-body">
            <WorkoutFilters
              filters={filters}
              onFiltersChange={setFilters}
              activityType={activityType}
              onActivityTypeChange={handleActivityTypeChange}
              sportCounts={sportCounts}
            />
          </div>
          <SheetFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={activeFiltersCount === 0}
              onClick={clearFilters}
            >
              {t("clearFilters")}
            </Button>
            <Button type="button" onClick={() => setFiltersOpen(false)}>
              {t("filters.seeResults", { count: filteredWorkouts.length })}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <ScrollToTop />
    </>
  );
}

/** La porte du panneau, avec le nombre de filtres posés. */
function FiltersButton({
  count,
  open,
  label,
  onOpen,
}: {
  count: number;
  open: boolean;
  label: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      className="zn-lib__filters-btn"
      aria-haspopup="dialog"
      aria-expanded={open}
      data-on={count > 0 || undefined}
      onClick={onOpen}
    >
      <SlidersHorizontal size={15} />
      {/* Sur un téléphone étroit le mot s'efface et l'icône reste, avec son
          compteur : la recherche garde la largeur. Le nom accessible, lui,
          ne change pas. */}
      <span className="zn-lib__filters-label">{label}</span>
      {count > 0 && <span className="zn-lib__filters-count">{count}</span>}
    </button>
  );
}

/** La durée d'une famille : sa plus courte et sa plus longue séance. */
function useDurationSpan() {
  const { t } = useTranslation("library");
  return (min: number, max: number) =>
    min === max
      ? formatDurationMinutes(min)
      : t("index.durationRange", { min: formatDurationMinutes(min), max: formatDurationMinutes(max) });
}

/**
 * L'entrée de la bibliothèque sur téléphone : les familles, de quoi chacune
 * est faite (plage de pics, nombre, durées), et les autres sports. Une
 * famille, c'est le paramètre `category` ; l'ouvrir pousse une entrée
 * d'historique.
 */
function FamilyIndex({
  families,
  activityType,
  counts,
  onOpenFamily,
  onSelectSport,
}: {
  families: FamilyEntry[];
  activityType: ActivityType;
  counts: Record<ActivityType, number>;
  onOpenFamily: (category: WorkoutCategory) => void;
  onSelectSport: (sport: ActivityType) => void;
}) {
  const { t } = useTranslation("library");
  const span = useDurationSpan();
  return (
    <div className="zn-lib__index">
      {families.length > 0 && (
        <>
          <h2 className="zn-lib__indextitle">{t("index.title")}</h2>
          <ul className="zn-lib__indexlist">
            {families.map((family) => (
              <li key={family.category}>
                <button
                  type="button"
                  className="zn-lib__indexrow"
                  onClick={() => onOpenFamily(family.category)}
                >
                  <span className="zn-lib__indexname zn-category-label"><CategoryIcon category={family.category} size="sm" />{t(`categories.${family.category}`)}</span>
                  <span className="zn-lib__indexmeta">
                    <ZoneBadge
                      zone={
                        family.minPeak === family.maxPeak
                          ? family.maxPeak
                          : `Z${family.minPeak}-Z${family.maxPeak}`
                      }
                      size="sm"
                    />
                    {t("index.meta", {
                      count: family.count,
                      duration: span(family.minDuration, family.maxDuration),
                    })}
                  </span>
                  <ChevronRight size={16} className="zn-lib__indexchevron" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {activityType === "all" && (
        <>
          <h2 className="zn-lib__indextitle zn-lib__indextitle--sub">{t("index.otherSports")}</h2>
          <ul className="zn-lib__indexlist">
            {OTHER_SPORTS.filter((sport) => counts[sport] > 0).map((sport) => (
              <li key={sport}>
                <button type="button" className="zn-lib__indexrow" onClick={() => onSelectSport(sport)}>
                  <span className="zn-lib__indexname">{t(`activityToggle.${sport}`)}</span>
                  <span className="zn-lib__indexmeta">{t("meta.results", { count: counts[sport] })}</span>
                  <ChevronRight size={16} className="zn-lib__indexchevron" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/**
 * Les autres sports, sous les familles de la colonne de bureau : une rangée de
 * puces et non une liste, la colonne doit tenir dans l'écran sans défiler.
 */
function SidebarSports({
  activityType,
  counts,
  onSelect,
}: {
  activityType: ActivityType;
  counts: Record<ActivityType, number>;
  onSelect: (sport: ActivityType) => void;
}) {
  const { t } = useTranslation("library");
  const sports = OTHER_SPORTS.filter((sport) => counts[sport] > 0);
  if (sports.length === 0) return null;
  return (
    <>
      <span className="zn-kicker zn-lib__sidelabel" aria-hidden="true">
        {t("index.otherSports")}
      </span>
      <div className="zn-lib__sportchips" role="group" aria-label={t("index.otherSports")}>
        {sports.map((sport) => (
          <button
            key={sport}
            type="button"
            role="checkbox"
            aria-checked={activityType === sport}
            className="zn-chip zn-lib__sportchip"
            onClick={() => onSelect(sport)}
          >
            {t(`activityToggleShort.${sport}`)}
            <span className="zn-mono zn-lib__chipcount">{counts[sport]}</span>
          </button>
        ))}
      </div>
    </>
  );
}

