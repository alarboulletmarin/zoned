import type { PrebuiltPlan } from "../types";

export const planRetourBlessure: PrebuiltPlan = {
  "id": "retour-blessure",
  "slug": "retour-blessure",
  "name": "Retour de blessure",
  "nameEn": "Return from Injury",
  "description": "Plan de 8 semaines pour reprendre après une blessure ou un arrêt prolongé. Tu alternes marche et course, jusqu'à courir 30 minutes sans t'arrêter.",
  "descriptionEn": "8-week plan to return after an injury or a long break. You alternate walking and running, until you run 30 minutes without stopping.",
  "icon": "Heart",
  "difficulty": "beginner",
  "sessionsPerWeek": 3,
  "totalWeeks": 8,
  "phases": [
    {
      "phase": "base",
      "startWeek": 1,
      "endWeek": 5
    },
    {
      "phase": "build",
      "startWeek": 6,
      "endWeek": 7
    },
    {
      "phase": "peak",
      "startWeek": 8,
      "endWeek": 8
    }
  ],
  "weeks": [
    {
      "weekNumber": 1,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 67,
      "sessions": [
        {
          "dayOfWeek": 0,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 1,
          "workoutId": "END-025",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 29,
          "targetDurationMin": 29,
          "targetDistanceKm": 3,
          "notes": "Cours assez lentement pour pouvoir parler",
          "notesEn": "Run slowly enough to talk"
        },
        {
          "dayOfWeek": 2,
          "workoutId": "STR-008",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 28,
          "loadScore": 14
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-025",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 29,
          "targetDurationMin": 29,
          "targetDistanceKm": 3,
          "notes": "Cours assez lentement pour pouvoir parler",
          "notesEn": "Run slowly enough to talk"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "END-025",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 29,
          "targetDurationMin": 29,
          "targetDistanceKm": 3,
          "notes": "Semaine trop dure ? Refais-la avant de passer à la suivante.",
          "notesEn": "Week too hard? Do it again before moving on."
        }
      ],
      "targetKm": 9,
      "weekLabel": "S1",
      "weekLabelEn": "W1"
    },
    {
      "weekNumber": 2,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 78,
      "sessions": [
        {
          "dayOfWeek": 0,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 1,
          "workoutId": "END-027",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 33,
          "targetDurationMin": 33,
          "targetDistanceKm": 3.5,
          "notes": "Cours assez lentement pour pouvoir parler",
          "notesEn": "Run slowly enough to talk"
        },
        {
          "dayOfWeek": 2,
          "workoutId": "STR-008",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 28,
          "loadScore": 14
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-027",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 33,
          "targetDurationMin": 33,
          "targetDistanceKm": 3.5,
          "notes": "Cours assez lentement pour pouvoir parler",
          "notesEn": "Run slowly enough to talk"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "END-027",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 33,
          "targetDurationMin": 33,
          "targetDistanceKm": 3.5,
          "notes": "Semaine trop dure ? Refais-la avant de passer à la suivante.",
          "notesEn": "Week too hard? Do it again before moving on."
        }
      ],
      "targetKm": 10.5,
      "weekLabel": "S2",
      "weekLabelEn": "W2"
    },
    {
      "weekNumber": 3,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 89,
      "sessions": [
        {
          "dayOfWeek": 0,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 1,
          "workoutId": "END-029",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 36,
          "targetDurationMin": 36,
          "targetDistanceKm": 4,
          "notes": "Cours assez lentement pour pouvoir parler",
          "notesEn": "Run slowly enough to talk"
        },
        {
          "dayOfWeek": 2,
          "workoutId": "STR-008",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 28,
          "loadScore": 14
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-029",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 36,
          "targetDurationMin": 36,
          "targetDistanceKm": 4,
          "notes": "Cours assez lentement pour pouvoir parler",
          "notesEn": "Run slowly enough to talk"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "END-029",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 36,
          "targetDurationMin": 36,
          "targetDistanceKm": 4,
          "notes": "Semaine trop dure ? Refais-la avant de passer à la suivante.",
          "notesEn": "Week too hard? Do it again before moving on."
        }
      ],
      "targetKm": 12,
      "weekLabel": "S3",
      "weekLabelEn": "W3"
    },
    {
      "weekNumber": 4,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 100,
      "sessions": [
        {
          "dayOfWeek": 0,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 1,
          "workoutId": "END-031",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 38,
          "targetDurationMin": 38,
          "targetDistanceKm": 4.5,
          "notes": "Cours assez lentement pour pouvoir parler",
          "notesEn": "Run slowly enough to talk"
        },
        {
          "dayOfWeek": 2,
          "workoutId": "STR-008",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 28,
          "loadScore": 14
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-031",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 38,
          "targetDurationMin": 38,
          "targetDistanceKm": 4.5,
          "notes": "Cours assez lentement pour pouvoir parler",
          "notesEn": "Run slowly enough to talk"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "END-031",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 38,
          "targetDurationMin": 38,
          "targetDistanceKm": 4.5,
          "notes": "Semaine trop dure ? Refais-la avant de passer à la suivante.",
          "notesEn": "Week too hard? Do it again before moving on."
        }
      ],
      "targetKm": 13.5,
      "weekLabel": "S4",
      "weekLabelEn": "W4"
    },
    {
      "weekNumber": 5,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 89,
      "sessions": [
        {
          "dayOfWeek": 0,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 1,
          "workoutId": "END-032",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 36,
          "targetDurationMin": 36,
          "targetDistanceKm": 4,
          "notes": "Cours assez lentement pour pouvoir parler",
          "notesEn": "Run slowly enough to talk"
        },
        {
          "dayOfWeek": 2,
          "workoutId": "STR-008",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 28,
          "loadScore": 14
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-032",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 36,
          "targetDurationMin": 36,
          "targetDistanceKm": 4,
          "notes": "Cours assez lentement pour pouvoir parler",
          "notesEn": "Run slowly enough to talk"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "END-032",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 36,
          "targetDurationMin": 36,
          "targetDistanceKm": 4,
          "notes": "Semaine trop dure ? Refais-la avant de passer à la suivante.",
          "notesEn": "Week too hard? Do it again before moving on."
        }
      ],
      "targetKm": 12,
      "weekLabel": "S5",
      "weekLabelEn": "W5"
    },
    {
      "weekNumber": 6,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 93,
      "sessions": [
        {
          "dayOfWeek": 0,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 1,
          "workoutId": "END-034",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "targetDurationMin": 35,
          "targetDistanceKm": 4,
          "notes": "25 min de course sans marcher, assez lentement pour pouvoir parler",
          "notesEn": "25 min of running without walking, slowly enough to talk"
        },
        {
          "dayOfWeek": 2,
          "workoutId": "STR-008",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 28,
          "loadScore": 14
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-034",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "targetDurationMin": 35,
          "targetDistanceKm": 4,
          "notes": "25 min de course sans marcher, assez lentement pour pouvoir parler",
          "notesEn": "25 min of running without walking, slowly enough to talk"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "END-034",
          "sessionType": "endurance",
          "isKeySession": true,
          "estimatedDurationMin": 40,
          "targetDurationMin": 40,
          "targetDistanceKm": 4.5,
          "notes": "30 min de course sans marcher, assez lentement pour pouvoir parler",
          "notesEn": "30 min of running without walking, slowly enough to talk"
        }
      ],
      "targetKm": 12.5,
      "weekLabel": "S6",
      "weekLabelEn": "W6"
    },
    {
      "weekNumber": 7,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 89,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 30,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 30,
          "loadScore": 21,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 3.5
        },
        {
          "dayOfWeek": 2,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 30,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 30,
          "loadScore": 21,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 3.5
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-008",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 28,
          "loadScore": 14
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 4.5 km (~35 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 4.5 km (~35 min)",
          "targetDurationMin": 35,
          "loadScore": 23.1,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 4.5
        }
      ],
      "weekLabel": "S7",
      "weekLabelEn": "W7",
      "targetKm": 12,
      "targetLongRunKm": 4.5,
      "weeklyLoadScore": 97
    },
    {
      "weekNumber": 8,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 96,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 30,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 30,
          "loadScore": 21,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 3.5
        },
        {
          "dayOfWeek": 2,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 30,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 30,
          "loadScore": 21,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 3.5
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-008",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 28,
          "loadScore": 14
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 5.5 km (~45 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 5.5 km (~45 min)",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 5.5
        }
      ],
      "weekLabel": "S8",
      "weekLabelEn": "W8",
      "targetKm": 13,
      "targetLongRunKm": 5.5,
      "weeklyLoadScore": 106
    }
  ],
  "tags": [
    "injury",
    "return",
    "progressive",
    "beginner"
  ],
  "version": 2,
  "planPurpose": "return_from_injury",
  "trainingGoal": "finish",
  "peakWeeklyKm": 13.5
};
