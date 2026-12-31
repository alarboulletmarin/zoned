import { PageLine } from "@/components/layout/PageLine";
import { useMemo, useState, type CSSProperties } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";
import { ArrowLeft } from "@/components/icons";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SEOHead } from "@/components/seo";
import { SessionStructure } from "@/components/domain/session/SessionStructure";
import { ZonePersonalizationCTA } from "@/components/domain/ZonePersonalizationCTA";
import { calculateAllZones, loadUserZonePrefs } from "@/lib/zones";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import {
  decodeSharedWorkout,
  sharedWorkoutToTemplate,
} from "@/lib/share/workoutShare";
import {
  getStructuredWorkoutDurationMinutes,
  getWorkoutPhaseSteps,
} from "@/lib/workoutStructure";
import { received } from "@/lib/compose/template";
import { saveCustomWorkout } from "@/lib/customWorkoutStorage";
import type { WorkoutPhaseKey } from "@/types";
import { failureReason } from "@/lib/failure";

const PHASES: { key: WorkoutPhaseKey }[] = [{ key: "warmup" }, { key: "main" }, { key: "cooldown" }];

/**
 * A session that arrived by link.
 *
 * Everything on this screen is decoded from the URL, there is no storage
 * lookup and no id to resolve, so a truncated link is the one failure mode,
 * and it gets an Alert with the way out rather than a bare sentence.
 */
export function SharedWorkoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useTranslation(["calculators", "session", "common"]);

  const [prefs, setPrefs] = useState(loadUserZonePrefs);
  const zones = useMemo(() => (prefs ? calculateAllZones(prefs) : undefined), [prefs]);

  const encoded = searchParams.get("d");
  const workout = useMemo(() => {
    const payload = encoded ? decodeSharedWorkout(encoded) : null;
    return payload ? received(sharedWorkoutToTemplate(payload)) : null;
  }, [encoded]);

  if (!workout) {
    return (
      <>
        <SEOHead
          noindex
          title={t("calculators:workoutBuilder.shared.title")}
          canonical="/workout/shared"
        />
        <div className="zn-session__missing">
          <Alert
            kind="error"
            title={t("calculators:workoutBuilder.shared.invalidTitle")}
            action={
              <Button variant="outline" asChild>
                <Link to="/workout/builder">
                  <ArrowLeft />
                  {t("calculators:workoutBuilder.myWorkouts")}
                </Link>
              </Button>
            }
          >
            {t("calculators:workoutBuilder.shared.invalid")}
          </Alert>
        </div>
      </>
    );
  }

  const totalMin = getStructuredWorkoutDurationMinutes(workout);
  const blockCount = PHASES.reduce((sum, { key }) => sum + getWorkoutPhaseSteps(workout, key).length, 0);

  const handleAdd = () => {
    try {
      saveCustomWorkout(workout);
    } catch (err) {
      const reason = failureReason(err);
      toast.failure(
        t(reason === "limit" ? "calculators:workoutBuilder.maxReached" : "calculators:workoutBuilder.saveFailed"),
        reason,
      );
      return;
    }
    toast.success(t("calculators:workoutBuilder.workoutSaved"));
    navigate(`/workout/${workout.id}`);
  };

  return (
    <>
      <SEOHead noindex title={workout.name} canonical="/workout/shared" />

      <div className="zn-shared">
        <header className="zn-shared__head">
          <PageLine>
            <Badge variant="outline">{formatDurationMinutes(totalMin)}</Badge>
            <Badge variant="secondary">
              {blockCount} {t("calculators:workoutBuilder.blocks")}
            </Badge>
          </PageLine>

          <h1 className="zn-display" data-level="3">
            {workout.name}
          </h1>

          <p className="zn-body zn-body--lead zn-session__lede">
            {t("calculators:workoutBuilder.shared.subtitle")}
          </p>

          <div
            className="zn-cluster zn-shared__call"
            style={{ "--gap": "var(--sp-6)" } as CSSProperties}
          >
            <Button size="lg" onClick={handleAdd}>
              {t("calculators:workoutBuilder.shared.add")}
            </Button>
          </div>
        </header>

        <SessionStructure workout={workout} userZones={zones} duration={totalMin}>
          <ZonePersonalizationCTA className="zn-session__zone-cta" current={prefs} onSaved={() => setPrefs(loadUserZonePrefs())} />
        </SessionStructure>
      </div>

      {/* Thumb-zone call on a phone. */}
      <div className="zn-shared__dock">
        <Button size="lg" onClick={handleAdd}>
          {t("calculators:workoutBuilder.shared.add")}
        </Button>
      </div>
    </>
  );
}
