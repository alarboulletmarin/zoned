import { useEffect, useMemo, useState } from "react";
import { HOME_SNAPSHOT } from "@/data/home-snapshot";
import { useKeptState } from "@/hooks/useKeptState";
import { useLivePlan } from "@/hooks/useLivePlan";
import { failureReason, type FailureReason } from "@/lib/failure";
import { homeConfig, INITIAL_ANSWERS, isInitial, type HomeAnswers, type HomePlan } from "@/lib/homePlan";

interface Shown {
  plan: HomePlan;
  /** Les réponses de ce plan-là, pas celles qu'un calcul attend encore. */
  answers: HomeAnswers;
}

const INITIAL: Shown = { plan: HOME_SNAPSHOT.plan, answers: INITIAL_ANSWERS };

/**
 * Le plan de l'accueil. Il part de l'instantané ; le générateur et le
 * catalogue ne se chargent qu'à la première réponse changée. Pendant un
 * calcul, après un échec ou pour une date trop proche, le plan d'avant reste.
 */
export function useHomePlan(answers: HomeAnswers, today: string | null): Shown & { error: FailureReason | null } {
  const [shown, setShown] = useKeptState("home-plan", INITIAL);
  const [error, setError] = useState<FailureReason | null>(null);
  const config = useMemo(() => (today ? homeConfig(answers, today) : null), [answers, today]);
  const live = useLivePlan(config);
  const generated = live.fresh ? live.plan : null;

  useEffect(() => {
    setError(null);
    if (isInitial(answers)) {
      setShown(INITIAL);
      return;
    }
    const zero = answers.goal === "zero";
    if (!zero && !generated) return;
    let stale = false;
    import("@/lib/homePlanBuild")
      .then((m) => (zero || !generated ? m.beginnerHomePlan() : m.toHomePlan(generated.weeks)))
      .then(
        (plan) => {
          if (!stale) setShown({ plan, answers });
        },
        (cause: unknown) => {
          if (!stale) setError(failureReason(cause));
        },
      );
    return () => {
      stale = true;
    };
  }, [answers, generated, setShown]);

  return { ...shown, error: error ?? live.error };
}
