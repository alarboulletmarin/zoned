import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Segmented } from "@/components/ui/segmented";
import { ZoneBar, toZoneBarBlocks } from "@/components/visualization/ZoneBar";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import { useSettings } from "@/hooks/useSettings";
import { usePickLang } from "@/lib/i18n-utils";
import { stepTarget } from "@/lib/sessionFacts";
import { PHASES, isUnder, linkSegments, stepAt, stepSize } from "@/lib/sessionSteps";
import { sharedTransitionName } from "@/lib/sharedTransition";
import { stripLeadingDuration } from "@/lib/stepLabel";
import type { StructureView } from "@/types/settings";
import type { WorkoutTemplate, ZoneRange } from "@/types";
import { SessionPhaseList } from "./SessionPhaseList";
import { SessionPhrases } from "./SessionPhrases";

/**
 * Le profil, sa ligne de lecture, puis la structure en Visuel ou en Texte.
 *
 * Deux sélections : `step`, l'étape ou le compteur touché dans la liste, qui
 * tient jusqu'à un second appui ; `seg`, le bloc du profil sous le doigt ou le
 * pointeur, qui passe devant tant qu'il dure.
 */
export function SessionStructure({
  workout,
  userZones,
  duration,
  children,
}: {
  workout: WorkoutTemplate;
  userZones?: ZoneRange[];
  /** La durée affichée par la page, celle du plan quand on en vient. */
  duration: number;
  /** Sous la liste : l'encart VMA. */
  children?: ReactNode;
}) {
  const { t } = useTranslation("session");
  const pick = usePickLang();
  const { settings, setStructureView } = useSettings();
  const [step, setStep] = useState<string | null>(null);
  const [seg, setSeg] = useState<number | null>(null);

  // Le bloc sous le doigt à l'appui : un tremblement ne le rallume pas.
  const pressed = useRef<number | null>(null);

  // Le premier rendu est toujours Visuel, comme le HTML prérendu ; le réglage
  // est lu ensuite. `ready` remonte la bascule : sa pilule se pose, sans glisser.
  const [view, setView] = useState<StructureView>("visual");
  const [ready, setReady] = useState(false);
  // Le fondu ne joue qu'après un choix, jamais au chargement.
  const [switched, setSwitched] = useState(false);
  // Le bas de la tête collante : la rangée Structure, en colonne ou empilée.
  const stickRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setView(settings.structureView);
    setReady(true);
  }, [settings.structureView]);

  const segments = useMemo(() => linkSegments(workout), [workout]);
  const blocks = useMemo(() => toZoneBarBlocks(workout), [workout]);
  const current = seg != null ? segments[seg] : undefined;
  let elapsed = 0;
  const phaseStarts = PHASES.map((key) => {
    const seconds = segments.reduce((sum, s) => (s.phase === key ? sum + s.durationSec : sum), 0);
    const start = elapsed;
    elapsed += seconds;
    return { key, start, seconds };
  }).filter((s) => s.seconds > 0);

  const lit = new Set<number>();
  if (current) lit.add(seg!);
  else if (step) segments.forEach((s, i) => isUnder(s.path, step) && lit.add(i));

  const isLit = (path: string) => (current ? current.path === path : step != null && isUnder(path, step));

  // La ligne de lecture : ce qui est éclairé, sinon la séance entière.
  let name = t("page.readAll");
  let info = formatDurationMinutes(duration);
  const readPath = current?.path ?? step;
  const read = readPath ? stepAt(workout, readPath) : null;
  if (read?.kind === "segment") {
    name = stripLeadingDuration(pick(read, "description"), read.durationSec);
    const ranks = current
      ? [
          current.totalSets && t("page.rankSet", { n: current.setIndex, total: current.totalSets }),
          current.totalRepetitions &&
            t("page.rankRep", { n: current.repetitionIndex, total: current.totalRepetitions }),
        ]
      : [];
    const target = stepTarget(read.zone, userZones, {
      paces: (workout.discipline ?? "running") === "running",
    });
    info = [...ranks, target ?? stepSize(read)].filter(Boolean).join(" · ");
  } else if (read) {
    name = t(`page.repeatName.${read.unit ?? "reps"}`, { count: read.count });
    const seconds = segments.reduce((sum, s, i) => (lit.has(i) ? sum + s.durationSec : sum), 0);
    info = formatDurationMinutes(seconds / 60);
  }

  const indexAt = (event: PointerEvent<HTMLDivElement>) => {
    const rects = [...event.currentTarget.querySelectorAll(".zn-zonebar__block")];
    const index = rects.findIndex((el) => event.clientX < el.getBoundingClientRect().right);
    return index === -1 ? rects.length - 1 : index;
  };

  return (
    <section className="zn-session__structure" aria-labelledby="session-structure">
      <div className="zn-session__stick">
        <div className="zn-session__graph">
        <p className="zn-sread">
          <span className="zn-sread__name">{name}</span>
          <span className="zn-sread__info">{info}</span>
        </p>
        <div
          className="zn-session__profile"
          onPointerDown={(event) => {
            const index = indexAt(event);
            // Au doigt, un second appui sur le même bloc éteint.
            const off = event.pointerType !== "mouse" && index === seg;
            pressed.current = index;
            setSeg(off ? null : index);
            if (off) setStep(null);
          }}
          onPointerMove={(event) => {
            if (event.pointerType === "mouse" || event.buttons > 0) {
              const index = indexAt(event);
              if (event.pointerType !== "mouse" && index === pressed.current) return;
              pressed.current = null;
              if (index !== seg) setSeg(index);
            }
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") setSeg(null);
          }}
          // Le doigt est parti faire défiler la page.
          onPointerCancel={() => setSeg(null)}
        >
          {/* Origine : le profil grandit depuis la carte ou le héros. */}
          <ZoneBar
            blocks={blocks}
            lit={lit.size > 0 ? lit : undefined}
            style={{ viewTransitionName: sharedTransitionName("wk", workout.id, "profile") }}
          />
          <div className="zn-session__starts" aria-hidden="true">
            {phaseStarts.map((s) => (
              <span key={s.key} style={{ insetInlineStart: `${s.start / elapsed * 100}%` }}>
                {s.start === 0 ? "0" : formatDurationMinutes(s.start / 60)}
              </span>
            ))}
          </div>
        </div>
        </div>
        <div className="zn-session__titlerow" ref={stickRef}>
          <h2 id="session-structure" className="zn-session__h2">
            {t("page.structureTitle")}
          </h2>
          <Segmented<StructureView>
            key={ready ? "ready" : "boot"}
            className="zn-segmented--small"
            label={t("page.viewLabel")}
            value={view}
            onChange={(next) => {
              setView(next);
              setStructureView(next);
              setSwitched(true);
              // La liste reprend du haut si elle était déjà sous la barre.
              const gap = (bodyRef.current?.getBoundingClientRect().top ?? 0) -
                (stickRef.current?.getBoundingClientRect().bottom ?? 0);
              if (gap < 0) window.scrollBy(0, gap);
              // La vue Texte ne montre pas de choix : rien ne reste éclairé.
              setStep(null);
              setSeg(null);
            }}
            options={[
              { value: "visual", label: t("page.viewVisual") },
              { value: "text", label: t("page.viewText") },
            ]}
          />
        </div>
      </div>

      <div ref={bodyRef} key={view} className="zn-session__body" data-switched={switched || undefined}>
      {view === "text" ? (
        <SessionPhrases workout={workout} userZones={userZones} />
      ) : (
        <SessionPhaseList
          workout={workout}
          userZones={userZones}
          selected={step}
          isLit={isLit}
          onPick={(path) => {
            setSeg(null);
            setStep((previous) => (previous === path ? null : path));
          }}
        />
      )}
      </div>

      {children}
    </section>
  );
}
