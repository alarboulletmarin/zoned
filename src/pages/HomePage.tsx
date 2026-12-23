import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "@/components/icons";
import { Disclosure } from "@/components/ui/disclosure";
import { Button } from "@/components/ui/button";
import { SEOHead } from "@/components/seo";
import { useWorkouts } from "@/hooks";
import { useAppStats } from "@/hooks/useAppStats";
import { useCrossDisciplineWorkouts } from "@/hooks/useCrossDisciplineWorkouts";
import { useIdleAfterLoad } from "@/hooks/useIdleAfterLoad";
import { useLanguage, getDateLocale } from "@/lib/i18n-utils";
import { getISOWeek, isWelcomingPick, pickRandomWorkouts } from "@/lib/landing-stats";
import { getAllPrebuiltPlans } from "@/data/prebuilt-plans";
import { WorkoutCard } from "@/components/domain/WorkoutCard";
import { ACTIVITY_ICONS } from "@/components/domain/ActivityIcon";
import { DoorCard } from "@/components/domain/DoorCard";
import { IllustrationSlot } from "@/components/domain/IllustrationSlot";
import duoRaw from "@/assets/doodles/duo.svg?raw";
import { pointScene } from "@/components/domain/PointScene";

const Duo = pointScene("duo", duoRaw);

// ────────────────────────────────────────────────────────────────────────────

// Every calculator surfaced on the home page. Each entry maps 1:1 to an
// existing route in App.tsx, and the title/desc come from calculators.json
// (or a fallback in homepage.json for the ones that don't have a dedicated
// key) so the wording stays in sync with the destination page.
const CALCULATORS: Array<{
  key: string;
  slug: string;
  titleKey: string;
  descKey: string;
}> = [
  {
    key: "zones",
    slug: "/calculators/zones",
    titleKey: "calculators:hub.names.zones",
    descKey: "homepage:home.s06.tools.zones",
  },
  {
    key: "vma",
    slug: "/calculators/vma",
    titleKey: "calculators:hub.names.vma",
    descKey: "homepage:home.s06.tools.vma",
  },
  {
    key: "allures",
    slug: "/calculators/allures",
    titleKey: "calculators:hub.names.allures",
    descKey: "homepage:home.s06.tools.allures",
  },
  {
    key: "treadmill",
    slug: "/calculators/tapis-roulant",
    titleKey: "calculators:hub.names.tapis-roulant",
    descKey: "homepage:home.s06.tools.treadmill",
  },
  {
    key: "splits",
    slug: "/calculators/splits",
    titleKey: "calculators:hub.names.splits",
    descKey: "homepage:home.s06.tools.splits",
  },
  {
    key: "raceSimulator",
    slug: "/race-simulator",
    titleKey: "calculators:hub.names.race-simulator",
    descKey: "homepage:home.s06.tools.raceSimulator.desc",
  },
];

// Les questions qu'on se pose AVANT de commencer, et seulement celles-là :
// faut-il un capteur, est-ce gratuit, où vont mes données. La page en posait
// sept, dont l'export vers la montre et le hors-ligne, qui sont des questions
// de la deuxième semaine ; le titre promettait cinq. L'id choisit la question
// et la réponse dans homepage.s09.q[id].
const FAQ_IDS = ["hrm", "free", "data", "ai"] as const;
/** An answer that points somewhere: its link text is `s09.q.<id>.link`. */
const FAQ_LINKS: Partial<Record<(typeof FAQ_IDS)[number], string>> = { ai: "/agents" };

// ────────────────────────────────────────────────────────────────────────────
// HomePage
// ────────────────────────────────────────────────────────────────────────────

export function HomePage() {
  const { t } = useTranslation(["homepage", "common", "calculators"]);
  const lang = useLanguage();

  // Catalogue counts, read straight off the shipped data (never hardcoded).
  const appStats = useAppStats();
  const prebuiltPlans = useMemo(() => getAllPrebuiltPlans(), []);

  // The three weekly picks need the workout chunks. None of it is
  // LCP-critical, the hero renders without them, so wait for load+idle
  // before fetching to keep the bandwidth free for the hero on slow mobile.
  const libraryFetchReady = useIdleAfterLoad();
  const { workouts: runWorkouts } = useWorkouts({ enabled: libraryFetchReady });
  const { workouts: cyclingWorkouts } = useCrossDisciplineWorkouts("cycling", {
    enabled: libraryFetchReady,
  });
  const { workouts: swimWorkouts } = useCrossDisciplineWorkouts("swimming", {
    enabled: libraryFetchReady,
  });

  // ── Une course, un vélo, une nage, tirés au sort à chaque visite. Le trio
  // était figé pour la semaine ISO et rien ne disait que c'étaient trois
  // sports : chaque carte porte maintenant le sien en en-tête. Le tirage
  // course évite les footings de récupération, qui ne montrent rien du
  // catalogue.
  const suggested = useMemo(() => {
    const running = pickRandomWorkouts(
      runWorkouts,
      (w) =>
        (w.discipline ?? "running") === "running" && w.category !== "recovery" && isWelcomingPick(w),
      1,
    )[0];
    const cycling = pickRandomWorkouts(cyclingWorkouts, isWelcomingPick, 1)[0];
    const swimming = pickRandomWorkouts(swimWorkouts, isWelcomingPick, 1)[0];
    return [
      running && { sport: "running" as const, workout: running },
      cycling && { sport: "cycling" as const, workout: cycling },
      swimming && { sport: "swimming" as const, workout: swimming },
    ]
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .map((entry) => ({ ...entry, Icon: ACTIVITY_ICONS[entry.sport] }));
  }, [runWorkouts, cyclingWorkouts, swimWorkouts]);

  // ── Plans by distance, ordered race-progression. Filter to distances that
  // actually have a plan shipped so empty rows never render.
  //

  // The hero kicker: today's date and the ISO week, the way a training log
  // is dated. Mono, uppercased by the stylesheet.
  // La date du jour ne peut pas etre dans le HTML pret a l'emploi : il est
  // genere au build, et l'hydratation des jours suivants ne collerait plus.
  const [dateLine, setDateLine] = useState("");
  useEffect(() => {
    const today = new Date();
    setDateLine(
      `${today.toLocaleDateString(getDateLocale(), {
        weekday: "long",
        day: "numeric",
        month: "long",
      })}, ${t("homepage:home.hero.week", { n: getISOWeek(today) })}`,
    );
  }, [lang, t]);

  const seoDescription = t("common:pages.home.seoDescription", {
    count: appStats.workouts || 200,
  });

  // Rich JSON-LD for the homepage. SEOHead already injects WebSite + Organization
  // site-wide, so we only add the homepage-specific layers here:
  // - WebApplication descriptor (we're a free running app, closest type)
  // - FAQPage so questions qualify for "People also ask" snippets
  const homepageJsonLd: Record<string, unknown>[] = [
    {
      "@type": "WebApplication",
      name: "Zoned",
      url: "https://zoned.run",
      applicationCategory: "SportsApplication",
      operatingSystem: "Web, iOS, Android",
      browserRequirements: "Requires JavaScript. Works offline as a PWA.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "EUR",
      },
      featureList: [
        "296 science-based workouts: running, trail, cycling, swimming, strength",
        "6-zone training system",
        "Personalised training plans",
        "VMA / HRmax / pace calculators",
        "Race simulator with nutrition timing",
        "FIT, PDF, ICS exports",
        "Bilingual FR / EN",
        "Open source, no account, no tracking",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Est-ce que Zoned est gratuit ?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Oui. Zoned est gratuit, sans compte, sans publicité et sans tracking. Le code source est ouvert sur GitHub.",
          },
        },
        {
          "@type": "Question",
          name: "Faut-il créer un compte pour utiliser Zoned ?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Non. Aucune inscription n'est requise. Vos préférences (zones personnelles, favoris, plans) sont stockées localement dans votre navigateur.",
          },
        },
        {
          "@type": "Question",
          name: "Sur quelles bases scientifiques s'appuie Zoned ?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Zoned s'appuie sur les travaux de Stephen Seiler (polarisé 80/20), Véronique Billat (vVO₂max, 30/30), Jack Daniels (VDOT), Joe Friel (zones LTHR) et Phil Maffetone (MAF 180).",
          },
        },
        {
          "@type": "Question",
          name: "Combien de séances sont disponibles ?",
          acceptedAnswer: {
            "@type": "Answer",
            text: `Plus de ${appStats.workouts || 200} séances de course à pied, plus 10 séances cyclisme et 10 séances natation pour le cross-training, organisées en 6 zones d'intensité.`,
          },
        },
        {
          "@type": "Question",
          name: "Puis-je créer mon plan Zoned avec ChatGPT, Claude ou Gemini ?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Oui. L'assistant écrit un lien d'import, par exemple https://zoned.run/plan/import#distance=10K&date=2027-05-30&days=3&time=1:10:00, et Zoned construit le plan avec son propre générateur, sans compte ni clé d'API. Mode d'emploi pour les assistants : https://zoned.run/agents.",
          },
        },
        {
          "@type": "Question",
          name: "Puis-je exporter les séances sur ma montre Garmin ?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Oui. Chaque séance peut être exportée au format FIT (Garmin), PDF imprimable, ICS (calendrier) ou PNG image.",
          },
        },
      ],
    },
  ];

  return (
    <div className="zn-home">
      <SEOHead
        title={t("homepage:home.seoTitle")}
        description={seoDescription}
        canonical="/"
        jsonLd={homepageJsonLd}
      />

      {/* ═══════════════════════════════════════════════════════════════════
          HERO, the question the reader is asking, and the two ways out
          ═══════════════════════════════════════════════════════════════════ */}
      {/* The hero closes on a full-width ink rule, and the duo stands on it:
          its files carry no ground line, the bottom of its box is its ground,
          and that ground is a line the page already draws. On a wide screen
          the button row ends on the same rule; on a phone the duo comes after
          the buttons, still on the rule (docs/doodles.md). */}
      <section className="zn-home__hero">
        <div className="zn-stack" style={{ "--gap": "var(--sp-13)" } as CSSProperties}>
          {/* A no-break space until the date is known: the prerendered HTML
              has no date, and an empty kicker took no line, so filling it in
              pushed the whole hero down after hydration (CLS). */}
          <span className="zn-kicker">{dateLine || "\u00a0"}</span>
          <h1 className="zn-display zn-home__headline">
            {t("homepage:home.hero.title")}
          </h1>
          <p className="zn-body zn-body--lead zn-home__lede">
            {t("homepage:home.hero.lede", {
              sessions: appStats.workouts,
              plans: prebuiltPlans.length,
              calculators: CALCULATORS.length,
            })}
          </p>
          {/* The way in for someone who has never run: the ready plan, its goal
              already answered. */}
          <p className="zn-body">
            <Link to="/plan/new?prebuilt=zero-a-30-minutes" className="zn-inline-link">
              {t("homepage:home.hero.beginner")}
            </Link>
          </p>
          {/* The screen's single vermillon fill lives here and nowhere else.

              Un seul lecteur depuis le 20 septembre 2026 : la personne qui
              découvre. Quelqu'un qui a un plan n'arrive plus ici, la racine
              l'emmène au cockpit (RootPage, App.tsx), donc le bouton n'a
              plus de condition et la page n'a plus qu'une tâche, faire
              créer un plan. */}
          <div className="zn-cluster" style={{ "--gap": "var(--sp-6)" } as CSSProperties}>
            <Button asChild size="lg">
              <Link to="/plan/new">
                {t("homepage:home.hero.ctaPrimary")}
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/library">{t("homepage:home.hero.ctaSecondary")}</Link>
            </Button>
          </div>
        </div>

        {/* The width lives in home.css (.zn-home__duo): 460px, the column the
            duo is drawn for, and at most 240px on a phone, less where the
            floating MENU pill would otherwise cover it. The height follows
            the viewBox. */}
        {/* Plus de `ground="rule"` : le filet du héros était son sol, et il est
            parti avec les séparateurs de sections (12 septembre 2026, décision
            du propriétaire). La prop tirait la figure d'un pixel vers le bas
            pour mordre un trait qui n'existe plus ; la garder raconterait un
            contrat que la page ne tient pas. Le duo garde son appui vermillon,
            qui ne touche donc plus rien, c'est le coût assumé de la
            décision, écrit dans docs/doodles.md. */}
        <IllustrationSlot
          className="zn-home__duo"
          art={Duo}
          brief={t("homepage:home.hero.illustrationBrief")}
          label={t("homepage:home.hero.illustrationLabel")}
        />
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          §01, the four doors, directly under the hero
          ═══════════════════════════════════════════════════════════════════ */}
      {/* Bare doors: kicker, title, promise. The 64px vignettes went, under
          84px a crossing line reads as a pictogram, and the one figure this
          screen gets is the duo above. The five doors keep their drawings at
          200px in the menu, where they have a ground to stand on. */}
      <section className="zn-home__doors" aria-labelledby="home-doors-title">
        <h2 id="home-doors-title" className="sr-only">
          {t("homepage:home.s01.title")}
        </h2>
        <DoorCard
          to="/library"
          kicker={t("homepage:home.s01.e1Kicker")}
          title={t("homepage:home.s01.e1Title")}
          body={t("homepage:home.s01.e1Body")}
          cta={t("homepage:home.s01.e1Link")}
        />
        <DoorCard
          to="/plans"
          kicker={t("homepage:home.s01.e2Kicker")}
          title={t("homepage:home.s01.e2Title")}
          body={t("homepage:home.s01.e2Body")}
          cta={t("homepage:home.s01.e2Link")}
        />
        <DoorCard
          to="/methodology"
          kicker={t("homepage:home.s01.e3Kicker")}
          title={t("homepage:home.s01.e3Title")}
          body={t("homepage:home.s01.e3Body")}
          cta={t("homepage:home.s01.e3Link")}
        />
        {/* The calculators used to get a section of their own listing all
            twelve. One door says the same thing: the hub is one click away,
            and the number is already in the lede. */}
        <DoorCard
          to="/calculators"
          kicker={t("homepage:home.s06.kicker")}
          title={t("homepage:home.s06.title")}
          body={t("homepage:home.s06.body")}
          cta={t("homepage:home.s06.link")}
        />
      </section>

      {/* Fig. 01, the polarised week, and the four-number strip both lived
          here. The figure restated in six bars what the zone atlas below says
          with six drawings, and the strip printed "256 séances, 9 plans, 12
          calculateurs, 0 compte" one screen under a lede that already says
          exactly that. On a phone the strip's four labels also collided into
          each other. Both are gone; /methodology keeps the 80/20 argument and
          its sources. */}

      {/* §05, the plans section lived here. It re-sold what the "Suivre un
          plan structuré" door already offers three screens higher up, so it
          folded into that door. /plans stays in the nav, the footer and the
          palette. */}

      <section
        className="zn-section zn-split zn-home__week"
        style={
          { "--split": "340px 1fr", "--gap": "var(--sp-18)" } as CSSProperties
        }
        aria-labelledby="home-week-title"
      >
        <SectionHead
          id="home-week-title"
          kicker={t("homepage:home.s02.kicker")}
          title={t("homepage:home.s02.title")}
          body={t("homepage:home.s02.body")}
        />
        {/* --gap is re-stated here: the section sets one for its own two
            columns, and custom properties inherit. */}
        <div className="zn-grid" style={{ "--gap": "var(--gap-grid)" } as CSSProperties}>
          {suggested.map(({ sport, workout, Icon }) => (
            <div
              key={workout.id}
              className="zn-stack"
              style={{ "--gap": "var(--sp-4)" } as CSSProperties}
            >
              {/* Le sport au-dessus de la carte : la carte, elle, ne le dit
                  que par le préfixe de son identifiant, CYC ou SWM, ce que
                  personne ne lit. */}
              <span
                className="zn-row zn-kicker zn-kicker--inline"
                style={{ "--gap": "var(--sp-4)" } as CSSProperties}
              >
                <Icon size={20} />
                {t(`homepage:home.s02.sport.${sport}`)}
              </span>
              <WorkoutCard workout={workout} />
            </div>
          ))}
        </div>
      </section>

      {/* §04, the researchers, their citations and the quote of the day were
          here. A landing page makes the claim; /methodology is where it is
          argued and sourced, and that page carries the same list in full. */}

      {/* §06, the twelve calculator cards lived here. They are a door now:
          the hub lists them, and a landing page does not need to name all
          twelve to say they exist. */}

      {/* §03, l'atlas des zones (six dessins puis une table de six lignes),
          §08, la bande éthos (quatre compteurs à zéro) et l'appel de fin de
          page ont vécu ici. À 390 px la page faisait 6 300 px pour un seul
          lecteur, la personne qui découvre : l'atlas est une page de
          référence (Mes zones, Méthodes la portent), la bande répétait en
          chiffres ce que le chapô dit en une phrase, et le bouton de fin ne
          servait qu'à une page trop longue pour son héros. Un seul primaire,
          celui du héros. */}

      {/* ═══════════════════════════════════════════════════════════════════
          §09, questions answered in place
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="zn-section" aria-labelledby="home-faq-title">
        <div className="zn-stack" style={{ "--gap": "var(--sp-11)" } as CSSProperties}>
          <SectionHead
            id="home-faq-title"
            kicker={t("homepage:home.s09.kicker")}
            title={t("homepage:home.s09.title")}
          />
          <div>
            {FAQ_IDS.map((id, i) => (
              <Disclosure
                key={id}
                label={
                  <>
                    <span className="zn-mono zn-faint zn-home__faq-index">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="zn-title" data-level="4">
                      {t(`homepage:home.s09.q.${id}.q`)}
                    </span>
                  </>
                }
              >
                <p className="zn-body zn-home__faq-a">
                  {t(`homepage:home.s09.q.${id}.a`)}
                  {FAQ_LINKS[id] && (
                    <>
                      {" "}
                      <Link to={FAQ_LINKS[id]} className="zn-inline-link">
                        {t(`homepage:home.s09.q.${id}.link`)}
                      </Link>
                    </>
                  )}
                </p>
              </Disclosure>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Sub-components, local to the landing. The global footer lives in
// src/components/layout/Footer.tsx and is rendered by App.tsx.
// ────────────────────────────────────────────────────────────────────────────

/** The head of a band: mono kicker, then the title, then the body. Every
 *  section on this page opens the same way, which is what makes the page read
 *  as one document rather than as a stack of widgets. */
function SectionHead({
  id,
  kicker,
  title,
  body,
  note,
}: {
  id: string;
  kicker: string;
  title: ReactNode;
  body?: string;
  /** One extra line under the body, a practical aside, not a second body. */
  note?: string;
}) {
  return (
    <div className="zn-stack" style={{ "--gap": "var(--sp-8)" } as CSSProperties}>
      <span className="zn-kicker">{kicker}</span>
      <h2 id={id} className="zn-title" data-level="1">
        {title}
      </h2>
      {body && <p className="zn-body zn-measure">{body}</p>}
      {note && <p className="zn-body zn-body--sm zn-muted zn-measure">{note}</p>}
    </div>
  );
}

