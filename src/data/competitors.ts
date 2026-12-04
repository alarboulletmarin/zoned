export type ComparisonValue =
  | { type: "yes" }
  | { type: "no" }
  | { type: "unknown" }
  | { type: "count"; of: "workouts" | "calculators" }
  | { type: "partial"; labelFr: string; labelEn: string }
  | { type: "text"; valueFr: string; valueEn: string };

export interface ComparisonCriterion {
  key: string;
  labelFr: string;
  labelEn: string;
  zoned: ComparisonValue;
  competitor: ComparisonValue;
}

export interface Competitor {
  slug: string;
  nameFr: string;
  nameEn: string;
  taglineFr: string;
  taglineEn: string;
  descriptionFr: string;
  descriptionEn: string;
  priceFr: string;
  priceEn: string;
  /** Day the competitor values were last read on the sources below. */
  checkedAt: string;
  sources: { label: string; url: string }[];
  criteria: ComparisonCriterion[];
}

const criteriaLabels: Array<{ key: string; labelFr: string; labelEn: string }> = [
  { key: "price", labelFr: "Prix", labelEn: "Price" },
  { key: "account", labelFr: "Compte requis", labelEn: "Account required" },
  { key: "dataCollection", labelFr: "Données collectées", labelEn: "Data collected" },
  { key: "personalizedPlans", labelFr: "Plans personnalisés", labelEn: "Personalized plans" },
  { key: "useCases", labelFr: "Usages couverts", labelEn: "Use cases" },
  { key: "exportFit", labelFr: "Export FIT / GPX", labelEn: "FIT / GPX export" },
  { key: "exportPdf", labelFr: "Export PDF / ICS", labelEn: "PDF / ICS export" },
  { key: "library", labelFr: "Bibliothèque de séances", labelEn: "Workout library" },
  { key: "calculators", labelFr: "Calculateurs", labelEn: "Calculators" },
  { key: "openSource", labelFr: "Open Source", labelEn: "Open Source" },
];

const zonedValues: Record<string, ComparisonValue> = {
  price: { type: "text", valueFr: "Gratuit", valueEn: "Free" },
  account: { type: "no" },
  dataCollection: { type: "no" },
  personalizedPlans: { type: "yes" },
  useCases: { type: "text", valueFr: "Route, trail, ultra et triathlon, séances et plans", valueEn: "Road, trail, ultra and triathlon, workouts and plans" },
  exportFit: { type: "yes" },
  exportPdf: { type: "yes" },
  library: { type: "count", of: "workouts" },
  calculators: { type: "count", of: "calculators" },
  openSource: { type: "yes" },
};

function buildCriteria(competitorValues: Record<string, ComparisonValue>): ComparisonCriterion[] {
  return criteriaLabels.map(({ key, labelFr, labelEn }) => ({
    key,
    labelFr,
    labelEn,
    zoned: zonedValues[key],
    competitor: competitorValues[key],
  }));
}

export const competitors: Competitor[] = [
  {
    slug: "runna",
    nameFr: "Runna",
    nameEn: "Runna",
    taglineFr: "App de coaching running par abonnement, rachetée par Strava en 2025",
    taglineEn: "Subscription running coaching app, acquired by Strava in 2025",
    descriptionFr:
      "Runna est un coach de course personnalisé par abonnement, racheté par Strava en 2025. Comparez avec Zoned : gratuit, sans compte et sans collecte de données.",
    descriptionEn:
      "Runna is a subscription personal running coach, acquired by Strava in 2025. Compare with Zoned: free, no account required, zero data collection.",
    priceFr: "19,99 €/mois",
    priceEn: "$19.99/month",
    checkedAt: "2026-12-04",
    sources: [
      { label: "Runna pricing", url: "https://www.runna.com/pricing" },
      { label: "App Store listing", url: "https://apps.apple.com/fr/app/id1594204443" },
      { label: "Runna Support: smart watches", url: "https://support.runna.com/en/articles/14302433-using-your-smart-watch-with-runna" },
      { label: "Runna Support: plan PDF", url: "https://support.runna.com/en/articles/15443877-how-to-create-a-training-plan-in-runna" },
      { label: "Runna Support: calendar sync", url: "https://support.runna.com/en/articles/8601606-syncing-runna-to-your-calendar-scheduling-your-workouts" },
      { label: "Runna Support: instant workouts", url: "https://support.runna.com/en/articles/10116460-how-to-use-instant-workouts" },
      { label: "Strava: Runna acquisition", url: "https://www.prnewswire.com/apac/news-releases/strava-to-acquire-runna-a-leading-running-training-app-302430970.html" },
    ],
    criteria: buildCriteria({
      price: { type: "text", valueFr: "19,99 €/mois ou 119,99 €/an, 7 jours d'essai", valueEn: "$19.99/month or $119.99/year, 7-day trial" },
      account: { type: "yes" },
      dataCollection: { type: "text", valueFr: "Santé, localisation, contact, achats, identifiants, usage ; identifiants utilisés pour le suivi publicitaire", valueEn: "Health, location, contact, purchases, identifiers, usage; identifiers used for tracking" },
      personalizedPlans: { type: "yes" },
      useCases: { type: "text", valueFr: "Plans du 5 km à l'ultra, séances à la demande", valueEn: "Plans from 5K to ultra, on-demand workouts" },
      exportFit: { type: "partial", labelFr: "Synchronisation montre, export de fichier non documenté", labelEn: "Watch sync, no file export documented" },
      exportPdf: { type: "partial", labelFr: "Plan en PDF, calendrier au format iCalendar", labelEn: "Plan as PDF, iCalendar feed" },
      library: { type: "partial", labelFr: "Séances à la demande", labelEn: "On-demand workouts" },
      calculators: { type: "partial", labelFr: "Calculateur d'allure", labelEn: "Pace calculator" },
      openSource: { type: "unknown" },
    }),
  },
  {
    slug: "kiprun-pacer",
    nameFr: "Kiprun Pacer",
    nameEn: "Kiprun Pacer",
    taglineFr: "App de running gratuite de Decathlon, avec un compte Decathlon",
    taglineEn: "Decathlon's free running app, with a Decathlon account",
    descriptionFr:
      "Kiprun Pacer est l'app de running gratuite de Decathlon. Elle demande un compte Decathlon et collecte des données. Comparez avec Zoned : aucun compte, aucune donnée collectée.",
    descriptionEn:
      "Kiprun Pacer is Decathlon's free running app. It asks for a Decathlon account and collects data. Compare with Zoned: no account, no data collected.",
    priceFr: "Gratuit",
    priceEn: "Free",
    checkedAt: "2026-12-04",
    sources: [
      { label: "kiprun.com: Kiprun Pacer", url: "https://www.kiprun.com/en-GB/c/lp/pacer" },
      { label: "Kiprun Pacer help: pricing", url: "https://kiprunpacer.zendesk.com/hc/fr/articles/22921404594193" },
      { label: "Kiprun Pacer help: account", url: "https://kiprunpacer.zendesk.com/hc/fr/articles/23191059909777" },
      { label: "Kiprun Pacer help: data export", url: "https://kiprunpacer.zendesk.com/hc/fr/articles/42155138265745" },
      { label: "App Store listing", url: "https://apps.apple.com/fr/app/kiprun-pacer-courir-running/id1597264549" },
    ],
    criteria: buildCriteria({
      price: { type: "text", valueFr: "Gratuit", valueEn: "Free" },
      account: { type: "yes" },
      dataCollection: { type: "text", valueFr: "Santé, localisation, contact, identifiants ; identifiants utilisés pour le suivi publicitaire", valueEn: "Health, location, contact, identifiers; identifiers used for tracking" },
      personalizedPlans: { type: "yes" },
      useCases: { type: "text", valueFr: "Plans 5 km, 10 km, semi, marathon, trail et maintien en forme", valueEn: "5K, 10K, half, marathon, trail and keep-fit plans" },
      exportFit: { type: "partial", labelFr: "Séance vers montre Garmin, Coros ou Apple, pas d'export des données", labelEn: "Session to Garmin, Coros or Apple watch, no data export" },
      exportPdf: { type: "unknown" },
      library: { type: "unknown" },
      calculators: { type: "unknown" },
      openSource: { type: "unknown" },
    }),
  },
  {
    slug: "campus-coach",
    nameFr: "Campus Coach",
    nameEn: "Campus Coach",
    taglineFr: "App de coaching running et trail par abonnement, avec essai gratuit",
    taglineEn: "Subscription running and trail coaching app, with a free trial",
    descriptionFr:
      "Campus Coach est une app de coaching running et trail par abonnement, avec des plans qui s'adaptent. Comparez avec Zoned : entièrement gratuit, sans compte, open source.",
    descriptionEn:
      "Campus Coach is a subscription running and trail coaching app with adaptive plans. Compare with Zoned: completely free, no account required, open source.",
    priceFr: "15 €/mois",
    priceEn: "€15/month",
    checkedAt: "2026-12-04",
    sources: [
      { label: "campus.coach: pricing", url: "https://www.campus.coach/tarifs-campus" },
      { label: "Campus FAQ: subscription", url: "https://faq.campus.coach/fr/article/combien-coute-un-abonnement-campus-1ydseg8/" },
      { label: "Campus FAQ: free trial", url: "https://faq.campus.coach/fr/article/comment-fonctionne-la-periode-dessai-sur-campus-1tlv6vq/" },
      { label: "Campus FAQ: watch export", url: "https://faq.campus.coach/fr/article/comment-exporter-mes-seances-sur-ma-montre-1xcyc69/" },
      { label: "App Store listing", url: "https://apps.apple.com/fr/app/running-trail-campus-coach/id6446962176" },
    ],
    criteria: buildCriteria({
      price: { type: "text", valueFr: "15 €/mois ou 119 €/an sur le web, 19 €/mois ou 149 €/an sur l'App Store, 14 jours d'essai", valueEn: "€15/month or €119/year on the web, €19/month or €149/year on the App Store, 14-day trial" },
      account: { type: "yes" },
      dataCollection: { type: "text", valueFr: "Contact, identifiants, données d'usage ; données d'usage utilisées pour le suivi publicitaire", valueEn: "Contact, identifiers, usage data; usage data used for tracking" },
      personalizedPlans: { type: "yes" },
      useCases: { type: "text", valueFr: "Plans route et trail, renforcement et nutrition à l'effort", valueEn: "Road and trail plans, strength and gut training" },
      exportFit: { type: "partial", labelFr: "Séances de la semaine vers montre Garmin, Coros, Suunto ou Apple", labelEn: "Current week's sessions to Garmin, Coros, Suunto or Apple watch" },
      exportPdf: { type: "unknown" },
      library: { type: "unknown" },
      calculators: { type: "unknown" },
      openSource: { type: "unknown" },
    }),
  },
];

export function getCompetitorBySlug(slug: string): Competitor | undefined {
  return competitors.find((c) => c.slug === slug);
}
