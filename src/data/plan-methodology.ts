import { registerCollection } from "@/i18n/overlay";
/**
 * Plan Methodology, The principles behind Zoned's plan generation
 *
 * Each principle describes what the generator actually does, with the values
 * it uses. When the code changes, this file changes with it: the audit of
 * September 2026 found seven claims here the generator did not honour.
 * Content is bilingual (French-first, English second).
 */

export interface PlanPrinciple {
  id: string;
  title: string;
  titleEn: string;
  summary: string;
  summaryEn: string;
  rules: Array<{ text: string; textEn: string }>;
  references?: Array<{ author: string; year: number; title: string; doi?: string }>;
  relatedArticle?: string;
}

export const PLAN_PRINCIPLES: PlanPrinciple[] = [
  // ── 1. Periodization: Base -> Build -> Peak -> Taper ────────────
  {
    id: "phases",
    title: "Quatre périodes",
    titleEn: "Four periods",
    summary:
      "D'abord tu construis ton endurance, puis tu ajoutes du dur, puis tu t'entraînes comme en course, puis tu te reposes.",
    summaryEn:
      "First you build endurance, then you add hard work, then you train as in the race, then you rest.",
    rules: [
      {
        text: "5K : Base 35 % | Construction 35 % | Pic 30 % | Affûtage 1 semaine",
        textEn: "5K: Base 35% | Build 35% | Peak 30% | Taper 1 wk",
      },
      {
        text: "10K / Semi : Base 40 % | Construction 35 % | Pic 25 % | Affûtage 2 semaines",
        textEn: "10K / Half: Base 40% | Build 35% | Peak 25% | Taper 2 wks",
      },
      {
        text: "Marathon : Base 45 % | Construction 33 % | Pic 22 % | Affûtage 3 semaines",
        textEn: "Marathon: Base 45% | Build 33% | Peak 22% | Taper 3 wks",
      },
      {
        text: "Pic minimum : 2 semaines (5K à semi), 3 semaines (marathon) ; base plafonnée à 12 semaines",
        textEn: "Peak minimum: 2 weeks (5K to half), 3 weeks (marathon); base capped at 12 weeks",
      },
    ],
    references: [
      { author: "Daniels, J.", year: 2014, title: "Daniels' Running Formula, 3rd ed." },
      { author: "Pfitzinger, P.", year: 2009, title: "Advanced Marathoning, 2nd ed." },
      { author: "Lydiard, A.", year: 1962, title: "Sequential periodization model" },
    ],
    relatedArticle: "periodization",
  },

  // ── 2. Intensity distribution ──────────────────────────────────
  {
    id: "polarized",
    title: "Surtout des séances faciles",
    titleEn: "Mostly easy sessions",
    summary:
      "Un jour dur par semaine au début, deux ensuite. Le reste est facile.",
    summaryEn:
      "One hard day a week at first, two later on. The rest is easy.",
    rules: [
      {
        text: "Base : 1 jour dur par semaine (2 à partir de 6 jours) ; Construction et Pic : 2 jours durs",
        textEn: "Base: 1 hard day a week (2 from 6 days); Build and Peak: 2 hard days",
      },
      {
        text: "Une sortie longue à allure est un jour dur : elle prend la place d'une séance clé, une semaine sur deux au plus",
        textEn: "A race-pace long run is a hard day: it takes a key session's place, every other week at most",
      },
      {
        text: "3 jours par semaine : 1 clé + 1 sortie longue facile + 1 facile",
        textEn: "3 days/wk: 1 key + 1 easy long run + 1 easy",
      },
      {
        text: "5 jours par semaine : 1 puis 2 clés + 1 sortie longue + 2 ou 3 faciles",
        textEn: "5 days/wk: 1 then 2 keys + 1 long run + 2 or 3 easy",
      },
      {
        text: "Objectif finir : 1 seule séance clé par semaine, tout le plan",
        textEn: "\"Finish\" goal: a single key session a week, the whole plan",
      },
      {
        text: "3 jours durs seulement pour un coureur avancé ou élite qui vise la performance sur 5 jours ou plus",
        textEn: "3 hard days only for an advanced or elite runner who competes on 5 days or more",
      },
    ],
    references: [
      { author: "Seiler, S.", year: 2010, title: "What is best practice for training intensity and duration distribution in endurance athletes?", doi: "10.1123/ijspp.5.3.276" },
      { author: "Casado, A. et al.", year: 2022, title: "Training periodization, methods, intensity distribution, and volume in highly trained and elite distance runners: a systematic review", doi: "10.1123/ijspp.2021-0435" },
      { author: "Stöggl, T. & Sperlich, B.", year: 2014, title: "Polarized training has greater impact than threshold training on endurance", doi: "10.3389/fphys.2014.00033" },
    ],
    relatedArticle: "polarized-training",
  },

  // ── 3. Recovery Weeks ──────────────────────────────────────────
  {
    id: "recovery-weeks",
    title: "Des semaines plus légères",
    titleEn: "Lighter weeks",
    summary:
      "Après 3 semaines de travail, une semaine avec 18 % de kilomètres en moins et rien de dur.",
    summaryEn:
      "After 3 weeks of work, a week with 18% fewer kilometres and nothing hard.",
    rules: [
      {
        text: "Décharge après 3 semaines de charge consécutives, et avant la phase de pic",
        textEn: "Drop-back after 3 consecutive load weeks, and before the peak phase",
      },
      {
        text: "Volume à 82 % de la semaine de charge précédente (75 % pour l'objectif finir)",
        textEn: "Volume at 82% of the previous load week (75% for the \"finish\" goal)",
      },
      {
        text: "Séances clés remplacées par du facile, sortie longue à 75 %",
        textEn: "Key sessions replaced with easy running, long run at 75%",
      },
      {
        text: "Jamais de décharge dans les 2 semaines précédant l'affûtage",
        textEn: "No drop-back in the 2 weeks before the taper",
      },
    ],
    references: [
      { author: "Pfitzinger, P.", year: 2009, title: "Advanced Marathoning: drop-back weeks" },
      { author: "Kiely, J.", year: 2018, title: "Periodization theory: confronting an inconvenient truth", doi: "10.1007/s40279-017-0823-y" },
    ],
  },

  // ── 4. Volume Progression ──────────────────────────────────────
  {
    id: "volume",
    title: "Des kilomètres qui montent doucement",
    titleEn: "Kilometres that rise gently",
    summary:
      "Le plan part de ce que tu cours déjà et monte de 10 % par semaine au maximum.",
    summaryEn:
      "The plan starts from what you already run and rises by 10% a week at most.",
    rules: [
      {
        text: "Départ : ton volume déclaré, sinon le repère de ton niveau",
        textEn: "Start: the volume you declare, or your level's usual volume",
      },
      {
        text: "Pente calculée pour atteindre le pic 2-3 semaines avant l'affûtage ; +10 % par semaine en plafond",
        textEn: "Slope computed to reach the peak 2-3 weeks before the taper; +10% a week as a ceiling",
      },
      {
        text: "Ondulation au pic : alternance 100 % / 93 %",
        textEn: "Undulation at peak: alternating 100% / 93%",
      },
      {
        text: "Objectif finir : volume réduit de 10 % | performer : +12 %",
        textEn: "Goal \"finish\": volume reduced by 10% | \"compete\": +12%",
      },
      {
        text: "Plancher de pic par distance : 15 km (5K), 25 (10K), 35 (semi), 50 (marathon)",
        textEn: "Peak floor per distance: 15 km (5K), 25 (10K), 35 (half), 50 (marathon)",
      },
    ],
    references: [
      { author: "Buist, I. et al.", year: 2008, title: "No effect of a graded training program on the number of running-related injuries in novice runners", doi: "10.1177/0363546507307505" },
      { author: "Nielsen, R. et al.", year: 2014, title: "Excessive progression in weekly running distance and risk of running-related injuries", doi: "10.2519/jospt.2014.5164" },
      { author: "Pfitzinger, P.", year: 2009, title: "Advanced Marathoning, 2nd ed." },
    ],
    relatedArticle: "progressive-overload",
  },

  // ── 5. Long Run Progression ────────────────────────────────────
  {
    id: "long-run",
    title: "Une sortie longue qui s'allonge",
    titleEn: "A long run that gets longer",
    summary:
      "Elle grandit pendant 2 semaines et raccourcit la 3e. La plus longue tombe 2 à 4 semaines avant la course.",
    summaryEn:
      "It grows for 2 weeks and shortens on the 3rd. The longest one falls 2 to 4 weeks before the race.",
    rules: [
      {
        text: "Cycle 3 semaines : montée, montée, allègement à 85 %",
        textEn: "3-week cycle: build, build, step-back at 85%",
      },
      {
        text: "Pic = max(cible par distance, 27 % du volume hebdomadaire de pic)",
        textEn: "Peak = max(distance target, 27% of peak weekly volume)",
      },
      {
        text: "Plafonds : 36 km ou 3 h 15 (marathon), 30 km ou 150 min (semi), 4 h (trail)",
        textEn: "Caps: 36 km or 3 h 15 (marathon), 30 km or 150 min (half), 4 h (trail)",
      },
      {
        text: "Pic 2 semaines avant la course (5K/10K), 3 (semi), 4 (marathon)",
        textEn: "Peak 2 weeks before the race (5K/10K), 3 (half), 4 (marathon)",
      },
      {
        text: "Facile en base et en décharge ; un bloc à allure une semaine sur deux au plus ensuite",
        textEn: "Easy in base and drop-back weeks; a pace block every other week at most after that",
      },
    ],
    references: [
      { author: "Pfitzinger, P.", year: 2009, title: "Advanced Marathoning: long run progression model" },
      { author: "Daniels, J.", year: 2014, title: "Daniels' Running Formula, 3rd ed." },
      { author: "Humphrey, L. & Hanson, K.", year: 2012, title: "Hansons Marathon Method: the 16-mile long run" },
    ],
  },

  // ── 6. Session Types per Phase ─────────────────────────────────
  {
    id: "session-types",
    title: "Des séances pour ta distance",
    titleEn: "Sessions for your distance",
    summary:
      "Plus de vitesse pour un 5 km, plus d'allure de course pour un marathon. Jamais une séance au-dessus de ton niveau.",
    summaryEn:
      "More speed for a 5K, more race pace for a marathon. Never a session above your level.",
    rules: [
      {
        text: "5K / 10K : base fartlek et côtes, construction VO2max et seuil, pic VO2max et allure de course",
        textEn: "5K / 10K: base fartlek and hills, build VO2max and threshold, peak VO2max and race pace",
      },
      {
        text: "Semi / Marathon : base tempo et côtes, construction seuil et tempo, pic allure spécifique puis VO2max",
        textEn: "Half / Marathon: base tempo and hills, build threshold and tempo, peak race pace then VO2max",
      },
      {
        text: "Trail : côtes en base et en construction, allure spécifique et côtes en pic",
        textEn: "Trail: hills in base and build, race pace and hills in peak",
      },
      {
        text: "Toute séance de ton niveau ou en dessous, jamais au-dessus",
        textEn: "Every session at or below your level, never above",
      },
      {
        text: "Débutant et intermédiaire : la même séance clé deux semaines de suite, puis la suivante",
        textEn: "Beginner and intermediate: the same key session two weeks running, then the next one",
      },
      {
        text: "Retour de blessure et reprise : marche-course les premières semaines, aucune séance dure avant la 4e ou 5e",
        textEn: "Return from injury and restart: walk-run in the first weeks, no hard session before week 4 or 5",
      },
    ],
    references: [
      { author: "Daniels, J.", year: 2014, title: "Daniels' Running Formula: Phases I-IV model" },
      { author: "Pfitzinger, P. & Latter, P.", year: 2015, title: "Faster Road Racing: 5K to Half Marathon" },
      { author: "Warden, S. et al.", year: 2014, title: "Management and prevention of bone stress injuries in long-distance runners", doi: "10.2519/jospt.2014.5334" },
    ],
  },

  // ── 7. Taper ───────────────────────────────────────────────────
  {
    id: "taper",
    title: "Moins de kilomètres avant la course",
    titleEn: "Fewer kilometres before the race",
    summary:
      "Les 1 à 3 dernières semaines, tu cours de moins en moins, mais tu gardes un peu de vitesse.",
    summaryEn:
      "In the last 1 to 3 weeks, you run less and less, but you keep a little speed.",
    rules: [
      {
        text: "Marathon : 78 % → 60 % → 40 % du pic (semaine de course)",
        textEn: "Marathon: 78% → 60% → 40% of peak (race week)",
      },
      {
        text: "10K / Semi / Trail : 72 % → 45 % ; 5K : 55 % en semaine de course",
        textEn: "10K / Half / Trail: 72% → 45%; 5K: 55% in race week",
      },
      {
        text: "L'intensité est maintenue, seul le volume diminue",
        textEn: "Intensity is maintained, only volume decreases",
      },
      {
        text: "Veille de course au repos, activation légère à J−2",
        textEn: "Rest the day before, light activation two days out",
      },
    ],
    references: [
      { author: "Bosquet, L. et al.", year: 2007, title: "Effects of tapering on performance: a meta-analysis", doi: "10.1249/mss.0b013e31806010e0" },
      { author: "Mujika, I. & Padilla, S.", year: 2003, title: "Scientific bases for precompetition tapering strategies", doi: "10.1249/01.MSS.0000074448.73931.11" },
      { author: "Smyth, B. & Lawlor, A.", year: 2021, title: "Longer disciplined tapers improve marathon performance for recreational runners", doi: "10.3389/fspor.2021.735220" },
    ],
    relatedArticle: "tapering",
  },

  // ── 8. Paces and prediction ────────────────────────────────────
  {
    id: "paces",
    title: "Des allures calculées pour toi",
    titleEn: "Paces worked out for you",
    summary:
      "Elles viennent de ta VMA, la vitesse que tu tiens quelques minutes à fond, et du temps que durera ta course.",
    summaryEn:
      "They come from your VMA, the speed you can hold flat out for a few minutes, and from how long your race will last.",
    rules: [
      {
        text: "E 65-76 % | T 86-90 % | I 95-100 % | R 104-108 % de la VMA",
        textEn: "E 65-76% | T 86-90% | I 95-100% | R 104-108% of VMA",
      },
      {
        text: "Allure marathon dérivée du temps prédit (≈ 80 % pour 3 h, ≈ 72 % pour 4 h 30)",
        textEn: "Marathon pace derived from the predicted time (≈ 80% at 3 h, ≈ 72% at 4h30)",
      },
      {
        text: "Prédiction : %VMA = 100 − E × ln(t / 7 min), E = 8 (débutant) à 5 (élite)",
        textEn: "Prediction: %VMA = 100 − E × ln(t / 7 min), E = 8 (beginner) to 5 (elite)",
      },
    ],
    references: [
      { author: "Péronnet, F. & Thibault, G.", year: 1989, title: "Mathematical analysis of running performance and world running records", doi: "10.1152/jappl.1989.67.1.453" },
      { author: "Billat, V. & Koralsztein, J.P.", year: 1996, title: "Significance of the velocity at VO2max and time to exhaustion at this velocity" },
      { author: "Daniels, J.", year: 2014, title: "Daniels' Running Formula, 3rd ed." },
    ],
  },
];

// Overlay keys use id.
registerCollection("plan-methodology", PLAN_PRINCIPLES, "id");
