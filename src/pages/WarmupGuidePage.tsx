import { PageLine } from "@/components/layout/PageLine";
import { useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  Zap,
  Activity,
  ArrowLeft,
  Clock,
  Flame,
} from "@/components/icons";
import type { IconProps } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { SEOHead } from "@/components/seo";
import { SheetRow } from "@/components/domain/article/SheetList";
import { warmupRoutines } from "@/data/guides/warmup";
import stretchRaw from "@/assets/doodles/stretch.svg?raw";
import type { Exercise, WarmupRoutine } from "@/data/guides/warmup";
import { pickLang } from "@/lib/i18n-utils";
import { LocalText } from "@/components/domain/translate";
import { getArticleMetaBySlug } from "@/data/articles";
import { pointScene } from "@/components/domain/PointScene";

const Stretch = pointScene("stretch", stretchRaw);

const ROUTINE_ICONS: Record<string, React.ComponentType<IconProps>> = {
  easy: Activity,
  intervals: Zap,
  long_run: Clock,
  race: Flame,
};

function formatDuration(seconds: number): string {
  if (seconds >= 60) {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return sec > 0 ? `${min} min ${sec} s` : `${min} min`;
  }
  return `${seconds} s`;
}

/**
 * One drill of a routine: its rank in mono, its name, its dose in one outlined
 * badge, then the sentence that says how to do it.
 */
function ExerciseItem({
  exercise,
  index,
}: {
  exercise: Exercise;
  index: number;
}) {
  const { t } = useTranslation("guides");
  const { durationSeconds, repetitions, sets = 1 } = exercise;
  const times = (count: number) => t("warmup.times", { count });
  const dose = [
    durationSeconds && formatDuration(durationSeconds),
    repetitions ? (sets > 1 ? t("warmup.setsOf", { sets: times(sets), reps: repetitions }) : times(repetitions)) : sets > 1 && times(sets),
  ].filter(Boolean).join(", ");

  return (
    <li className="zn-guide__exercise">
      <span className="zn-mono zn-guide__rank">{index + 1}</span>
      <div
        className="zn-stack zn-fill"
        style={{ "--gap": "var(--sp-4)" } as CSSProperties}
      >
        <div
          className="zn-cluster"
          style={{ "--gap": "var(--sp-5)" } as CSSProperties}
        >
          <span className="zn-guide__exname"><LocalText of={exercise} field="name" /></span>
          {dose && <Badge variant="outline">{dose}</Badge>}
        </div>
        <p className="zn-body zn-body--sm zn-muted"><LocalText of={exercise} field="description" /></p>
      </div>
    </li>
  );
}

export function WarmupGuidePage() {
  const { t } = useTranslation("guides");

  const [selected, setSelected] = useState(warmupRoutines[0].id);
  const active = warmupRoutines.find((r) => r.id === selected)!;

  /**
   * One of the four routines. One is always open below: `aria-pressed` says
   * which. Chosen is the 2.5px vermillon frame, never a tint.
   */
  function renderRoutineCard(routine: WarmupRoutine) {
    const name = pickLang(routine, "name");
    const isActive = selected === routine.id;
    const Icon = ROUTINE_ICONS[routine.targetSessionType] ?? Activity;

    return (
      <button
        key={routine.id}
        type="button"
        aria-pressed={isActive}
        onClick={() => setSelected(routine.id)}
        className="zn-guide__routine"
      >
        <Icon aria-hidden="true" />
        <span className="zn-guide__routinename">{name}</span>
        <span className="zn-mono zn-faint">
          {routine.totalDurationMin} {t("min")}
        </span>
      </button>
    );
  }

  return (
    <>
      <SEOHead
        title={t("warmup.title")}
        description={t("warmup.seoDescription")}
        canonical="/guides/warmup"
        jsonLd={[
          {
            "@type": "Article",
            name: t("warmup.seoArticleName"),
            description: t("warmup.seoArticleDescription"),
            url: "https://zoned.run/guides/warmup",
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("home"), item: "https://zoned.run/" },
              { "@type": "ListItem", position: 2, name: "Guides", item: "https://zoned.run/guides" },
              { "@type": "ListItem", position: 3, name: t("warmup.title") },
            ],
          },
        ]}
      />

      <div className="zn-sheetpage">
        <header className="zn-sheetpage__head">
          <PageLine>
            <Link to="/guides" className="zn-back">
              <ArrowLeft />
              {t("backToGuides")}
            </Link>
          </PageLine>
          <h1 className="zn-display" data-level="3">
            {t("warmup.title")}
          </h1>
          <p className="zn-body zn-body--lead">{t("warmup.subtitle")}</p>
          {/* Le seul guide dont le sujet est une posture : le dessin y dit en
              un coup d'œil ce que le titre met une phrase à dire. */}
          <Stretch className="zn-figure zn-guide__art" aria-hidden="true" focusable="false" />
        </header>

        <section aria-label={t("warmup.routines")}>
          <div className="zn-grid" style={{ "--cols": 4, "--cols-md": 2 } as CSSProperties}>
            {warmupRoutines.map(renderRoutineCard)}
          </div>
          <h2 className="zn-title zn-guide__bandhead" data-level="4" style={{ marginBlockStart: "var(--sp-13)" }}>
            {pickLang(active, "name")}
          </h2>
          <ul
            className="zn-stack"
            style={
              { "--gap": "var(--sp-9)", listStyle: "none", margin: 0, padding: 0 } as CSSProperties
            }
          >
            {active.exercises.map((ex, i) => (
              <ExerciseItem key={i} exercise={ex} index={i} />
            ))}
          </ul>
        </section>

        <div className="zn-sheetpage__block">
          <ul className="zn-sheetlist">
          <SheetRow to="/learn/warmup" title={<LocalText of={getArticleMetaBySlug("warmup")!} field="title" />}>
            <LocalText of={getArticleMetaBySlug("warmup")!} field="description" />
          </SheetRow>
          </ul>
        </div>
      </div>
    </>
  );
}
