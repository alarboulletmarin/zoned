import { PageLine } from "@/components/layout/PageLine";
import { useMemo, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Heart } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { SEOHead } from "@/components/seo";
import { WorkoutCard } from "@/components/domain";
import { ZoneScale } from "@/components/visualization";
import { useFavorites, useWorkouts } from "@/hooks";
import { useStrengthWorkouts } from "@/hooks/useStrengthWorkouts";
import { useCrossDisciplineWorkouts } from "@/hooks/useCrossDisciplineWorkouts";
import { useAppStats } from "@/hooks/useAppStats";
import type { AnyWorkoutTemplate } from "@/types";

export function FavoritesPage() {
  const { t } = useTranslation(["common", "library"]);
  const { favorites } = useFavorites();
  const { workouts, isLoading: isLoadingRunning } = useWorkouts();
  const { workouts: strengthWorkouts, isLoading: isLoadingStrength } = useStrengthWorkouts();
  // Cycling and swimming live in their own chunks: a favourite of theirs
  // vanished from this page while settings still counted it.
  const { workouts: cycling, isLoading: isLoadingCycling } = useCrossDisciplineWorkouts("cycling");
  const { workouts: swimming, isLoading: isLoadingSwimming } = useCrossDisciplineWorkouts("swimming");
  const stats = useAppStats();
  const isLoading = isLoadingRunning || isLoadingStrength || isLoadingCycling || isLoadingSwimming;

  const favoriteWorkouts = useMemo(() => {
    if (isLoading) return [];
    const allWorkouts: AnyWorkoutTemplate[] = [...workouts, ...strengthWorkouts, ...cycling, ...swimming];
    return favorites
      .map((id) => allWorkouts.find((w) => w.id === id))
      .filter((w) => w !== undefined);
  }, [favorites, workouts, strengthWorkouts, cycling, swimming, isLoading]);

  return (
    <>
      <SEOHead
        noindex={true}
        title={t("common:favorites.title")}
        canonical="/favorites"
      />

      <div className="zn-disc">
        {/* 1, what is kept, counted against the catalogue */}
        <section
          className="zn-disc__head zn-stack"
          style={{ "--gap": "var(--sp-6)" } as CSSProperties}
        >
          <PageLine>
            <span className="zn-kicker">
              {/* useAppStats counts the whole catalogue behind two extra chunk
                  loads, so the total is 0 for a beat after this page is ready. */}
              {stats.workouts > 0
                ? t("common:favorites.kicker", {
                    count: favoriteWorkouts.length,
                    total: stats.workouts,
                  })
                : " "}
            </span>
          </PageLine>
          <h1 className="zn-display" data-level="2">
            {t("common:favorites.title")}
          </h1>
          <p className="zn-body zn-body--lead zn-disc__lede">
            {t("common:favorites.subtitle")}
          </p>
        </section>

        {/* 2, the ink ramp orders the zones, it does not name them */}
        {favoriteWorkouts.length > 0 && (
          <div className="zn-disc__legend">
            <ZoneScale />
          </div>
        )}

        {/* 3, the sessions */}
        <section className="zn-disc__results" aria-busy={isLoading}>
          {isLoading ? (
            <div className="zn-disc__wait">
              <Spinner size={22} label={t("common:status.loading")} />
            </div>
          ) : favoriteWorkouts.length > 0 ? (
            <div className="zn-grid">
              {favoriteWorkouts.map((workout) => (
                <WorkoutCard key={workout.id} workout={workout} />
              ))}
            </div>
          ) : (
            <EmptyState
              /* Rien n'a été cherché ici : c'est un rayon jamais commencé,
                 pas un filtre sans résultat. La figure et l'aplat du bouton
                 suivent. */
              variant="not-started"
              icon={Heart}
              title={t("common:favorites.noFavoritesYet")}
              description={
                stats.workouts > 0
                  ? t("common:favorites.emptyDescription", {
                      total: stats.workouts,
                    })
                  : t("common:favorites.noFavoritesDesc")
              }
              action={
                <Button asChild>
                  <Link to="/library">
                    {t("common:favorites.emptyAction")}
                    <ArrowRight />
                  </Link>
                </Button>
              }
            />
          )}
        </section>
      </div>
    </>
  );
}
