import { registerCollection } from "@/i18n/overlay";
import type { RacePrepSection, RecoveryTimeline } from "./types";

export const racePrepSections: RacePrepSection[] = [
  {
    id: "pre-race-checklist",
    title: "Checklist avant course",
    titleEn: "Pre-Race Checklist",
    content: [
      {
        type: "paragraph",
        text: "Prépare tout la veille au soir, coche au fur et à mesure.",
        textEn: "Get everything ready the evening before, and tick as you go.",
      },
      {
        type: "checklist",
        text: "Équipement",
        textEn: "Gear",
        items: [
          {
            text: "Chaussures de course (rodées, pas neuves, au moins 50 km avec)",
            textEn: "Running shoes (broken in, not new, at least 50 km in them)",
            checked: false,
          },
          {
            text: "Tenue de course (testée à l'entraînement, pas de surprise)",
            textEn: "Race outfit (tested in training, no surprises)",
            checked: false,
          },
          {
            text: "Dossard et épingles à nourrice",
            textEn: "Bib number and safety pins",
            checked: false,
          },
          {
            text: "Puce de chronométrage (si séparée du dossard)",
            textEn: "Timing chip (if separate from bib)",
            checked: false,
          },
          {
            text: "Casquette ou lunettes de soleil (selon météo)",
            textEn: "Hat or sunglasses (depending on weather)",
            checked: false,
          },
          {
            text: "Vaseline ou crème anti-frottement (aisselles, cuisses, mamelons)",
            textEn: "Vaseline or anti-chafe cream (armpits, thighs, nipples)",
            checked: false,
          },
        ],
      },
      {
        type: "checklist",
        text: "Nutrition",
        textEn: "Nutrition",
        items: [
          {
            text: "Gels et barres comptés et emballés (testés à l'entraînement)",
            textEn: "Gels and bars counted and packed (tested in training)",
            checked: false,
          },
          {
            text: "Poudre d'électrolytes ou boisson de l'effort",
            textEn: "Electrolyte powder or sports drink mix",
            checked: false,
          },
          {
            text: "Bouteille d'eau ou flasque souple",
            textEn: "Water bottle or soft flask",
            checked: false,
          },
          {
            text: "Ingrédients du repas d'avant-course (testé et approuvé)",
            textEn: "Pre-race meal ingredients (tested and approved)",
            checked: false,
          },
        ],
      },
      {
        type: "checklist",
        text: "Logistique",
        textEn: "Logistics",
        items: [
          {
            text: "Parcours étudié (dénivelé, ravitaillements, virages clés)",
            textEn: "Course map reviewed (elevation, aid stations, key turns)",
            checked: false,
          },
          {
            text: "Heure de départ confirmée et heure d'arrivée sur place calculée",
            textEn: "Start time confirmed and arrival time calculated",
            checked: false,
          },
          {
            text: "Transport planifié (parking, transports en commun, covoiturage)",
            textEn: "Transport planned (parking, public transit, carpool)",
            checked: false,
          },
          {
            text: "Réveil programmé (au moins 3h avant le départ pour un marathon)",
            textEn: "Alarm set (at least 3h before start for a marathon)",
            checked: false,
          },
          {
            text: "Sac de consigne préparé (vêtements chauds, chaussures de rechange)",
            textEn: "Drop bag packed (warm clothes, change of shoes)",
            checked: false,
          },
        ],
      },
      {
        type: "checklist",
        text: "La veille",
        textEn: "Day before",
        items: [
          {
            text: "Footing léger de 15-20 min pour déverrouiller les jambes",
            textEn: "Light shakeout jog of 15-20 min to loosen up the legs",
            checked: false,
          },
          {
            text: "Préparer et disposer tout l'équipement la veille au soir",
            textEn: "Lay out all gear the evening before",
            checked: false,
          },
          {
            text: "Épingler le dossard sur le maillot",
            textEn: "Pin bib on the shirt",
            checked: false,
          },
          {
            text: "Charger la montre GPS à 100%",
            textEn: "Charge GPS watch to 100%",
            checked: false,
          },
        ],
      },
    ],
  },
  {
    id: "race-week",
    title: "La semaine d'avant",
    titleEn: "The week before",
    sheets: ["tapering", "carb-loading"],
    content: [
      {
        type: "list",
        items: [
          {
            text: "Cours environ deux fois moins, avec quelques accélérations courtes.",
            textEn: "Run about half as much, with a few short bursts of speed.",
          },
          {
            text: "Rien de nouveau : ni chaussures, ni aliments, ni exercices.",
            textEn: "Nothing new: no new shoes, food or exercises.",
          },
        ],
      },
    ],
  },
  {
    id: "race",
    title: "Pendant la course",
    titleEn: "During the race",
    sheets: ["race-fueling", "warmup"],
    content: [
      {
        type: "list",
        items: [
          {
            text: "Pars un peu plus lentement que ton allure prévue : l'excitation du départ te trompe.",
            textEn: "Start a little slower than your planned pace: the excitement of the start misleads you.",
          },
          {
            text: "En côte, garde le même effort, pas la même allure.",
            textEn: "Uphill, keep the same effort, not the same pace.",
          },
          {
            text: "Mange comme tu l'as testé à l'entraînement, et bois quand tu as soif.",
            textEn: "Eat what you tested in training, and drink when you are thirsty.",
          },
        ],
      },
    ],
  },
  {
    id: "after",
    title: "Après la course",
    titleEn: "After the race",
    sheets: ["recovery"],
    content: [
      {
        type: "list",
        items: [
          {
            text: "Marche 5 à 10 min, puis mange un vrai repas.",
            textEn: "Walk for 5 to 10 min, then eat a proper meal.",
          },
          {
            text: "Première sortie : 20 à 30 min, très facile.",
            textEn: "First run back: 20 to 30 min, very easy.",
          },
          {
            text: "Attends de ne plus avoir de courbatures avant une séance dure.",
            textEn: "Wait until you are no longer sore before a hard session.",
          },
          {
            text: "Douleur vive ou articulation gonflée : arrête et vois un médecin.",
            textEn: "Sharp pain or a swollen joint: stop and see a doctor.",
          },
        ],
      },
    ],
  },
];

/** Coaches' usual marks, not a study. */
export const recoveryTimelines: RecoveryTimeline[] = [
  { distance: "5 km", distanceEn: "5K", totalDays: 5 },
  { distance: "10 km", distanceEn: "10K", totalDays: 7 },
  { distance: "Semi-marathon", distanceEn: "Half-marathon", totalDays: 14 },
  { distance: "Marathon", distanceEn: "Marathon", totalDays: 30 },
];

// Overlay ids name the exported arrays; paths start with items and an index.
registerCollection("guides-race-prep", [{ id: "racePrepSections", items: racePrepSections }]);
registerCollection("guides-race-prep", [{ id: "recoveryTimelines", items: recoveryTimelines }]);
