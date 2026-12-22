import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { ZoneBadge } from "@/components/domain/ZoneBadge";
import { formatDurationMinutes } from "@/components/visualization";
import { LANGUAGES } from "@/i18n/languages";
import { useLanguage } from "@/lib/i18n-utils";
import { HR_ZONE_PERCENTAGES } from "@/lib/zones";
import type { ZoneNumber } from "@/types";
import { SheetBars, SheetFigure } from "./SheetBars";

/** The strings of one chart, and numbers written the reader's way. */
function useFigure(name: string) {
  const { t } = useTranslation("content");
  const { hreflang } = LANGUAGES[useLanguage()];
  return {
    t: (key: string) => t(`article.figures.${name}.${key}`),
    n: (value: number) => value.toLocaleString(hreflang),
    hreflang,
  };
}

function ZonesFigure() {
  const { t } = useFigure("zones");
  return (
    <SheetBars
      title={t("title")}
      caption={t("caption")}
      max={100}
      bars={([1, 2, 3, 4, 5, 6] as ZoneNumber[]).map((zone) => {
        const [from, to] = HR_ZONE_PERCENTAGES[zone];
        // Zone 6 has no heart rate of its own: a sprint ends before it catches up.
        const sprint = zone === 6;
        return {
          label: <ZoneBadge zone={zone} showLabel />,
          value: sprint ? t("feel") : `${from}-${to}`,
          from: sprint ? 0 : from,
          to: sprint ? 0 : to,
        };
      })}
    />
  );
}

function VmaFigure() {
  const { t, n } = useFigure("vma");
  return (
    <SheetBars
      layout="columns"
      title={t("title")}
      caption={t("caption")}
      bars={[1000, 1200, 1400, 1600, 1800].map((metres) => ({
        label: n(metres),
        value: n(metres / 100),
        to: metres,
      }))}
    />
  );
}

function WarmupFigure() {
  const { t } = useFigure("warmup");
  return (
    <SheetBars
      title={t("title")}
      caption={t("caption")}
      bars={[
        { label: t("jog"), value: 10, to: 10 },
        { label: t("drills"), value: 5, to: 5 },
        { label: t("strides"), value: 3, to: 3, mark: true },
      ]}
    />
  );
}

/** Stanley 2013. */
function RecoveryFigure() {
  const { t } = useFigure("recovery");
  return (
    <SheetBars
      title={t("title")}
      caption={t("caption")}
      max={60}
      bars={[
        { label: t("easy"), value: t("easyValue"), to: 24 },
        { label: t("steady"), value: t("steadyValue"), to: 48 },
        { label: t("hard"), value: t("hardValue"), to: 60, mark: true },
      ]}
    />
  );
}

function PeriodizationFigure() {
  const { t } = useFigure("periodization");
  const weeks = [25, 28, 31, 22, 30, 34, 37, 26, 38, 40, 28, 18];
  const light = [3, 7, 10, 11];
  return (
    <SheetBars
      layout="columns"
      title={t("title")}
      caption={t("caption")}
      bars={weeks.map((km, i) => ({ label: i + 1, value: km, to: km, mark: light.includes(i) }))}
      legend={[{ label: t("build") }, { label: t("light"), mark: true }]}
    />
  );
}

function TaperingFigure() {
  const { t } = useFigure("tapering");
  return (
    <SheetBars
      layout="columns"
      title={t("title")}
      caption={t("caption")}
      bars={[50, 50, 35, 20].map((km, i) => ({ label: 4 - i, value: km, to: km, mark: i > 1 }))}
    />
  );
}

/** Frandsen 2025, hazard ratios. */
function OverloadFigure() {
  const { t, n } = useFigure("overload");
  return (
    <SheetBars
      title={t("title")}
      caption={t("caption")}
      bars={[
        { label: t("base"), value: n(1), to: 1 },
        { label: t("small"), value: n(1.6), to: 1.64, mark: true },
        { label: t("medium"), value: n(1.5), to: 1.52, mark: true },
        { label: t("large"), value: n(2.3), to: 2.28, mark: true },
      ]}
    />
  );
}

/** Coyle 1984: down 7% after 21 days, stable at 16% below from 56 days on. */
function ConsistencyFigure() {
  const { t } = useFigure("consistency");
  return (
    <SheetBars
      layout="columns"
      title={t("title")}
      caption={t("caption")}
      bars={[
        { label: 0, value: 100, to: 100 },
        { label: 3, value: 93, to: 93, mark: true },
        { label: 8, value: 84, to: 84, mark: true },
        { label: 12, value: 84, to: 84, mark: true },
      ]}
    />
  );
}

/** Monday first, in minutes. 0 is a rest day. */
const WEEK = [0, 50, 45, 40, 0, 45, 90];
/** Tuesday, the one hard session. */
const HARD_DAY = 1;

function PolarizedFigure() {
  const { t, hreflang } = useFigure("polarized");
  const easy = WEEK.reduce((sum, min, i) => (i === HARD_DAY ? sum : sum + min), 0);
  return (
    <SheetBars
      layout="columns"
      title={t("title")}
      caption={t("caption")}
      bars={WEEK.map((min, i) => ({
        // 1 June 2026 is a Monday. Noon UTC keeps the day the same everywhere.
        label: new Date(Date.UTC(2026, 5, 1 + i, 12)).toLocaleDateString(hreflang, {
          weekday: "narrow",
          timeZone: "UTC",
        }),
        value: min || null,
        to: min,
        mark: i === HARD_DAY,
      }))}
      legend={[
        { label: `${t("easy")}, ${formatDurationMinutes(easy)}` },
        { label: `${t("hard")}, ${formatDurationMinutes(WEEK[HARD_DAY])}`, mark: true },
      ]}
    />
  );
}

/** A drawing of the idea, not data: the caption says so. */
function SupercompensationFigure() {
  const { t } = useFigure("supercompensation");
  return (
    <SheetFigure title={t("title")} caption={t("caption")}>
      <div className="zn-sheetcurve">
        <span className="zn-sheetcurve__level">{t("level")}</span>
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" x2="300" y1="40" y2="40" />
          <path d="M0 40 C40 40 60 92 100 92 S165 50 200 40 S265 14 300 14" />
        </svg>
        <ol>
          <li>{t("session")}</li>
          <li>{t("rest")}</li>
          <li>{t("ready")}</li>
        </ol>
      </div>
    </SheetFigure>
  );
}

/** Kato 2016. The first two are the figures it compares itself with. */
function ProteinFigure() {
  const { t, n } = useFigure("protein");
  return (
    <SheetBars
      title={t("title")}
      caption={t("caption")}
      bars={[
        { label: t("adult"), value: n(0.8), to: 0.8 },
        { label: t("old"), value: `${n(1.2)}-${n(1.4)}`, to: 1.4 },
        { label: t("measured"), value: n(1.8), to: 1.83, mark: true },
      ]}
    />
  );
}

/** Bussau 2002: 95 mmol/kg, then 180 after one day, stable after three. */
function LoadingFigure() {
  const { t } = useFigure("loading");
  return (
    <SheetBars
      layout="columns"
      title={t("title")}
      caption={t("caption")}
      bars={[
        { label: 0, value: 100, to: 100 },
        { label: 1, value: 190, to: 190, mark: true },
        { label: 3, value: 190, to: 190 },
      ]}
    />
  );
}

/** Jeukendrup 2014, Burke 2011. */
function FuelingFigure() {
  const { t } = useFigure("fueling");
  return (
    <SheetBars
      title={t("title")}
      caption={t("caption")}
      max={90}
      bars={[
        { label: t("short"), value: t("shortValue"), to: 5 },
        { label: t("medium"), value: t("mediumValue"), from: 30, to: 60 },
        { label: t("long"), value: t("longValue"), from: 30, to: 90, mark: true },
      ]}
    />
  );
}

/** Almond 2005. */
function HydrationFigure() {
  const { t } = useFigure("hydration");
  return (
    <SheetBars
      title={t("title")}
      caption={t("caption")}
      max={100}
      bars={[
        { label: t("low"), value: 13, to: 13, mark: true },
        { label: t("normal"), value: 87, to: 87 },
      ]}
    />
  );
}

/** Miller 2010. */
function CrampsFigure() {
  const { t } = useFigure("cramps");
  return (
    <SheetBars
      title={t("title")}
      caption={t("caption")}
      bars={[
        { label: t("water"), value: 134, to: 134 },
        { label: t("pickle"), value: 85, to: 85, mark: true },
      ]}
    />
  );
}

/** Zurawlew 2016. */
function HeatFigure() {
  const { t, n } = useFigure("heat");
  return (
    <SheetBars
      title={t("title")}
      caption={t("caption")}
      bars={[
        { label: t("hot"), value: n(4.9), to: 4.9, mark: true },
        { label: t("cool"), value: t("none"), to: 0 },
      ]}
    />
  );
}

/** Southward 2018, the low end: 3 mg per kilo. */
function CaffeineFigure() {
  const { t } = useFigure("supplements");
  return (
    <SheetBars
      layout="columns"
      title={t("title")}
      caption={t("caption")}
      bars={[50, 60, 70, 80, 90].map((kg) => ({ label: kg, value: kg * 3, to: kg * 3 }))}
    />
  );
}

/**
 * The articles written as short sheets (#298), each with its chart, or null
 * when a chart would say nothing. A sheet is one centred column: no table of
 * contents, no reading time, no progress bar.
 */
export const ARTICLE_FIGURES: Record<string, ComponentType | null> = {
  zones: ZonesFigure,
  "testing-vma": VmaFigure,
  warmup: WarmupFigure,
  recovery: RecoveryFigure,
  faq: null,
  periodization: PeriodizationFigure,
  supercompensation: SupercompensationFigure,
  tapering: TaperingFigure,
  "polarized-training": PolarizedFigure,
  "progressive-overload": OverloadFigure,
  consistency: ConsistencyFigure,
  "everyday-eating": ProteinFigure,
  "carb-loading": LoadingFigure,
  "race-fueling": FuelingFigure,
  hydration: HydrationFigure,
  cramps: CrampsFigure,
  heat: HeatFigure,
  supplements: CaffeineFigure,
};
