import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import duoRaw from "@/assets/doodles/duo.svg?raw";
import Stretch from "@/assets/doodles/stretch.svg?react";
import { ArrowRight, ChevronLeft, ChevronRight, Dices } from "@/components/icons";
import { CategoryIcon } from "@/components/domain/CategoryIcon";
import { DrawResultCard } from "@/components/domain/DrawResultCard";
import { HomeWeeks } from "@/components/domain/home/HomeWeeks";
import { PlanSentence } from "@/components/domain/home/PlanSentence";
import { WalkRunSteps } from "@/components/domain/home/WalkRunSteps";
import { IllustrationSlot } from "@/components/domain/IllustrationSlot";
import { RaceDay } from "@/components/domain/plan/RaceDay";
import { usePlanFormats } from "@/components/domain/plan/planFormat";
import { pointScene } from "@/components/domain/PointScene";
import { WorkoutCard } from "@/components/domain/WorkoutCard";
import { SEOHead } from "@/components/seo";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { toast } from "@/components/ui/toast";
import { ZoneScale } from "@/components/visualization/ZoneScale";
import { HOME_SNAPSHOT } from "@/data/home-snapshot";
import { loadAllWorkouts } from "@/data/workouts";
import { useHomePlan } from "@/hooks/useHomePlan";
import { useKeptState } from "@/hooks/useKeptState";
import { formatDate } from "@/lib/i18n-utils";
import {
  INITIAL_ANSWERS,
  isTooSoon,
  minWeeksOf,
  openingWeek,
  RACE_DAY,
  raceDateOf,
  samePlace,
  startHref,
  ZERO_SLUG,
  type HomeAnswers,
  type HomeSession,
} from "@/lib/homePlan";
import { isWelcomingPick } from "@/lib/landing-stats";
import { addDaysToDate, defaultPlanStart, planLastDay } from "@/lib/planDates";
import { MAX_PLAN_WEEKS } from "@/lib/planGenerator/constants";
import { planSessionWorkout } from "@/lib/planSessionWorkout";
import { isStrengthWorkout } from "@/types";
import { getTodayDateInputValue } from "./plan-create/helpers";

const Duo = pointScene("duo", duoRaw);

// Les questions qu'on se pose AVANT de commencer, et seulement celles-là.
// L'id choisit la question et la réponse dans homepage.faq.q[id].
const FAQ_IDS = ["hrm", "free", "data", "ai"] as const;
/** An answer that points somewhere: its link text is `faq.q.<id>.link`. */
const FAQ_LINKS: Partial<Record<(typeof FAQ_IDS)[number], string>> = { ai: "/agents" };

/** Un lundi quelconque : de quoi nommer les jours sans connaître la date. */
const A_MONDAY = "2026-01-05";
const ZERO_WEEKS = Math.max(...HOME_SNAPSHOT.walkRun.map((step) => step.week));

/**
 * L'accueil, pour quelqu'un qui découvre : son plan d'abord, composé dans le
 * titre, puis une séance pour aujourd'hui, la bibliothèque, et le chemin de
 * qui n'a jamais couru. Décisions et repères : docs/accueil.md.
 */
export function HomePage() {
  const { t } = useTranslation(["homepage", "common"]);

  // Rich JSON-LD for the homepage. SEOHead already injects WebSite and
  // Organization site-wide. The FAQ is the one printed on the page.
  const jsonLd: Record<string, unknown>[] = [
    {
      "@type": "WebApplication",
      name: "Zoned",
      url: "https://zoned.run",
      applicationCategory: "SportsApplication",
      operatingSystem: "Web, iOS, Android",
      browserRequirements: "Requires JavaScript. Works offline as a PWA.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      featureList: [
        `${HOME_SNAPSHOT.sessions} science-based workouts: running, trail, cycling, swimming, strength`,
        "6-zone training system",
        "Personalised training plans",
        "VMA / HRmax / pace calculators",
        "Race simulator with nutrition timing",
        "FIT, PDF, ICS exports",
        "Available in several languages",
        "Open source, no account, no tracking",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ_IDS.map((id) => ({
        "@type": "Question",
        name: t(`homepage:home.faq.q.${id}.q`),
        acceptedAnswer: { "@type": "Answer", text: t(`homepage:home.faq.q.${id}.a`) },
      })),
    },
  ];

  return (
    <div className="zn-home">
      <SEOHead
        title={t("homepage:home.seoTitle")}
        description={t("common:pages.home.seoDescription", { count: HOME_SNAPSHOT.running })}
        canonical="/"
        jsonLd={jsonLd}
      />
      <PlanBand />
      <div className="zn-home__band zn-home__band--ruled">
        <DrawSection />
        <LibrarySection />
      </div>
      <ZeroBand />
      <EndBand />
    </div>
  );
}

// ── Le plan ─────────────────────────────────────────────────────────────────

function PlanBand() {
  const { t } = useTranslation(["homepage", "common", "plan"]);
  const f = usePlanFormats();
  const [answers, setAnswers] = useKeptState<HomeAnswers>("home-answers", INITIAL_ANSWERS);

  // Le HTML est écrit au build : la date du jour n'arrive qu'après.
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(getTodayDateInputValue()), []);
  // Les dates s'écrivent à l'arrivée : on n'annonce que ce qui change ensuite.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(today !== null), [today]);

  const { plan, answers: shown, error } = useHomePlan(answers, today);
  const total = plan.weeks.length;

  // La semaine choisie garde sa place quand le plan change de longueur.
  const [picked, setPicked] = useKeptState("home-week", { total, index: openingWeek(plan.weeks) });
  if (picked.total !== total) setPicked({ total, index: samePlace(picked.index, picked.total, total) });
  const index = Math.min(picked.index, total - 1);
  const select = (next: number) => setPicked({ total, index: next });

  const problem =
    today && isTooSoon(answers, today)
      ? t("plan:date.tooSoon", { min: minWeeksOf(answers.goal) })
      : error && t(`common:failure.${error}`);

  const week = plan.weeks[index];
  const start = today && defaultPlanStart(today);
  const monday = start && addDaysToDate(start, index * 7);
  const km = (value: number) => `${new Intl.NumberFormat(f.locale, { maximumFractionDigits: 1 }).format(value)}\u00a0km`;
  const phase = f.phase(week.phase);
  const raceWeek = week.sessions.some((s) => s.workoutId === RACE_DAY);

  const dayOf = (session: HomeSession) => {
    const name = f.dayLong(addDaysToDate(A_MONDAY, session.dayOfWeek));
    if (session.workoutId === RACE_DAY) {
      return today
        ? formatDate(raceDateOf(shown, today), { weekday: "long", day: "numeric", month: "long" })
        : name;
    }
    return session.targetDistanceKm ? `${name}, ${km(session.targetDistanceKm)}` : name;
  };

  return (
    <section className="zn-home__band zn-home__plan">
      <PlanSentence
        answers={answers}
        onAnswer={(next) => setAnswers((a) => ({ ...a, ...next }))}
        minDate={start ? addDaysToDate(start, (minWeeksOf(answers.goal) - 1) * 7) : undefined}
        maxDate={start ? planLastDay(start, MAX_PLAN_WEEKS) : undefined}
        zeroWeeks={ZERO_WEEKS}
      />
      <div className="zn-home__pitch">
        {/* Le message prend la place du texte, qui la garde : rien ne descend. */}
        <div className="zn-home__say">
          <p className="zn-body zn-body--lead" data-covered={problem ? "" : undefined}>
            {t("homepage:home.build.lede")}
          </p>
          <p className="zn-body zn-body--lead" role="status">
            {problem && (
              <>
                <strong>{problem}</strong> {t("homepage:home.plan.kept")}
              </>
            )}
          </p>
        </div>
        <div className="zn-home__actions">
          <Button asChild size="lg">
            <Link to={startHref(answers, today)}>
              {t("homepage:home.build.start")}
              <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/library">{t("homepage:home.build.explore")}</Link>
          </Button>
        </div>
      </div>

      <HomeWeeks weeks={plan.weeks} selected={index} onSelect={select} />

      <div className="zn-home__weekhead">
        <div aria-live={live ? "polite" : "off"}>
          <h2 className="zn-title" data-level="2">
            {t("homepage:home.plan.title", { n: index + 1, total })}
          </h2>
          <p className="zn-body zn-muted zn-home__weekmeta">
            {[
              monday
                ? t("plan:page.week.meta", { phase, dates: f.range(monday, addDaysToDate(monday, 6)) })
                : phase,
              // La distance de la course n'est pas comptée : le dire, ou ne rien dire.
              !raceWeek ? km(week.km) : week.km > 0 && t("homepage:home.plan.beforeRace", { distance: km(week.km) }),
              week.light && t("homepage:home.plan.light"),
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
        <Button
          variant="outline"
          size="icon-lg"
          aria-label={t("plan:page.week.prev")}
          disabled={index === 0}
          onClick={() => select(index - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-lg"
          aria-label={t("plan:page.week.next")}
          disabled={index === total - 1}
          onClick={() => select(index + 1)}
        >
          <ChevronRight />
        </Button>
      </div>

      <ul className="zn-home__sessions" data-count={week.sessions.length}>
        {week.sessions.map((session, i) => {
          const workout = plan.workouts[session.workoutId];
          return (
            <li key={`${index}-${i}`}>
              <span className="zn-home__day">{dayOf(session)}</span>
              {session.workoutId === RACE_DAY ? (
                <div className="zn-plansess" data-kind="race">
                  <RaceDay
                    title={t("plan:page.race.title")}
                    lines={[t("homepage:home.plan.goal", { goal: t(`homepage:home.build.goal.${shown.goal}`) })]}
                  />
                </div>
              ) : (
                <WorkoutCard workout={isStrengthWorkout(workout) ? workout : planSessionWorkout(workout, session)} />
              )}
            </li>
          );
        })}
      </ul>
      <p className="zn-body zn-body--sm zn-muted">
        {t(shown.goal === "zero" ? "homepage:home.plan.noteZero" : "homepage:home.plan.note")}
      </p>
    </section>
  );
}

// ── Une séance pour aujourd'hui ─────────────────────────────────────────────

function DrawSection() {
  const { t } = useTranslation(["homepage", "library", "common"]);
  const [workout, setWorkout] = useKeptState("home-draw", HOME_SNAPSHOT.draw);
  // Pas gardé : au retour sur la page, le dé ne tourne pas tout seul.
  const [rolls, setRolls] = useState(0);

  const draw = async () => {
    try {
      const runs = await loadAllWorkouts();
      setRolls((n) => n + 1);
      setWorkout((last) => {
        const others = runs.filter((w) => isWelcomingPick(w) && w.id !== last.id);
        return others[Math.floor(Math.random() * others.length)];
      });
    } catch (cause) {
      toast.failure(t("common:errors.generic"), cause);
    }
  };

  return (
    <section className="zn-home__block" aria-labelledby="home-draw">
      <h2 id="home-draw" className="zn-display" data-level="3">
        {t("homepage:home.draw.title")}
      </h2>
      <div className="zn-draw__stage">
        <div className="zn-draw__controls">
          <Button size="lg" className="zn-draw__cta" onClick={() => void draw()}>
            <span key={rolls} className="zn-draw__dice" data-rolled={rolls > 0 || undefined}>
              <Dices size={18} />
            </span>
            {t("library:draw.redraw")}
          </Button>
        </div>
        <div className="zn-draw__landing" aria-live="polite">
          {/* La carte seule entre : pas de transition de vue, qui refait toute la page. */}
          <div key={rolls} className="zn-draw__fresh" data-rolled={rolls > 0 || undefined}>
            <DrawResultCard workout={workout} />
          </div>
        </div>
      </div>
    </section>
  );
}

// ── La bibliothèque ─────────────────────────────────────────────────────────

function LibrarySection() {
  const { t } = useTranslation(["homepage", "library"]);
  return (
    <section className="zn-home__block" aria-labelledby="home-library">
      <div className="zn-home__pitch">
        <div>
          <h2 id="home-library" className="zn-display" data-level="3">
            {t("homepage:home.library.title", { count: HOME_SNAPSHOT.sessions })}
          </h2>
          <p className="zn-body zn-body--lead">{t("homepage:home.library.body")}</p>
        </div>
        <Button asChild size="lg">
          <Link to="/library">
            {t("homepage:home.library.open")}
            <ArrowRight />
          </Link>
        </Button>
      </div>
      <ul className="zn-lib__indexlist zn-home__families">
        {HOME_SNAPSHOT.families.map(({ category, count }) => (
          <li key={category}>
            <Link to={`/library?category=${category}`} className="zn-lib__indexrow">
              <span className="zn-lib__indexname zn-category-label">
                <CategoryIcon category={category} size="sm" />
                {t(`library:categories.${category}`)}
              </span>
              <span className="zn-lib__indexmeta">{t("library:meta.results", { count })}</span>
              <ChevronRight size={16} className="zn-lib__indexchevron" />
            </Link>
          </li>
        ))}
      </ul>
      <ZoneScale title={t("homepage:home.library.peak")} linkTo={(zone) => `/library?peak=${zone}`} />
    </section>
  );
}

// ── De zéro ─────────────────────────────────────────────────────────────────

function ZeroBand() {
  const { t } = useTranslation("homepage");
  return (
    <section className="zn-home__band zn-home__band--accent zn-home__split" aria-labelledby="home-zero">
      <div>
        <IllustrationSlot
          className="zn-home__stretch"
          art={Stretch}
          brief={t("home.zero.figure")}
          label={t("home.zero.figure")}
        />
        <h2 id="home-zero" className="zn-display" data-level="3">
          {t("home.zero.title")}
        </h2>
        <p className="zn-body zn-body--lead">{t("home.zero.body")}</p>
        <Button asChild size="lg">
          <Link to={`/plan/new?prebuilt=${ZERO_SLUG}`}>
            {t("home.zero.start")}
            <ArrowRight />
          </Link>
        </Button>
      </div>
      <WalkRunSteps steps={HOME_SNAPSHOT.walkRun} />
    </section>
  );
}

// ── Un chiffre, quatre questions, et le duo sur le pied de page ─────────────

function EndBand() {
  const { t } = useTranslation("homepage");
  return (
    <div className="zn-home__band zn-home__split zn-home__end">
      <section aria-labelledby="home-faq">
        <h2 id="home-faq" className="zn-title" data-level="2">
          {t("home.faq.title")}
        </h2>
        <div>
          {FAQ_IDS.map((id) => (
            <Disclosure
              key={id}
              label={
                <span className="zn-title" data-level="4">
                  {t(`home.faq.q.${id}.q`)}
                </span>
              }
            >
              <p className="zn-body zn-home__faq-a">
                {t(`home.faq.q.${id}.a`)}
                {FAQ_LINKS[id] && (
                  <>
                    {" "}
                    <Link to={FAQ_LINKS[id]} className="zn-inline-link">
                      {t(`home.faq.q.${id}.link`)}
                    </Link>
                  </>
                )}
              </p>
            </Disclosure>
          ))}
        </div>
      </section>
      <section className="zn-home__numbers" aria-labelledby="home-numbers">
        <h2 id="home-numbers" className="zn-title" data-level="1">
          {t("home.numbers.title")}
        </h2>
        <p className="zn-body zn-body--lead">
          <Trans
            t={t}
            i18nKey="home.numbers.body"
            components={{
              vma: <Link to="/calculators/vma" className="zn-inline-link" />,
              zones: <Link to="/calculators/zones" className="zn-inline-link" />,
              paces: <Link to="/calculators/allures" className="zn-inline-link" />,
              race: <Link to="/race-simulator" className="zn-inline-link" />,
              methods: <Link to="/methodology" className="zn-inline-link" />,
            }}
          />
        </p>
        <IllustrationSlot
          className="zn-home__duo"
          art={Duo}
          brief={t("home.numbers.figure")}
          label={t("home.numbers.figure")}
        />
      </section>
    </div>
  );
}
