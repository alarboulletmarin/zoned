import type { PrebuiltPlan } from "../types";

export const planRepriseLonguePause: PrebuiltPlan = {
  "id": "reprise-longue-pause",
  "slug": "reprise-longue-pause",
  "name": "Reprise après longue pause",
  "nameEn": "Return After Long Break",
  "description": "Plan de 10 semaines pour reprendre après plusieurs mois d'arrêt. Marche et course alternées au début, puis des footings de plus en plus longs.",
  "descriptionEn": "10-week plan to resume running after months off. Walking and running in turn at first, then longer and longer easy runs.",
  "icon": "RotateCcw",
  "difficulty": "beginner",
  "sessionsPerWeek": 3,
  "totalWeeks": 10,
  "phases": [
    {
      "phase": "base",
      "startWeek": 1,
      "endWeek": 6
    },
    {
      "phase": "build",
      "startWeek": 7,
      "endWeek": 9
    },
    {
      "phase": "peak",
      "startWeek": 10,
      "endWeek": 10
    }
  ],
  "weeks": [
    {
      "weekNumber": 1,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 71,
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
      "weekLabel": "S1",
      "weekLabelEn": "W1"
    },
    {
      "weekNumber": 2,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 79,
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
      "weekLabel": "S2",
      "weekLabelEn": "W2"
    },
    {
      "weekNumber": 3,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 71,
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
      "weekLabel": "S3",
      "weekLabelEn": "W3"
    },
    {
      "weekNumber": 4,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 74,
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
      "weekLabel": "S4",
      "weekLabelEn": "W4"
    },
    {
      "weekNumber": 5,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 71,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 35,
          "loadScore": 24.5,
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
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 4 km (~35 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 4 km (~35 min)",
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
          "targetDistanceKm": 4
        }
      ],
      "weekLabel": "S5",
      "weekLabelEn": "W5",
      "targetKm": 12,
      "targetLongRunKm": 4,
      "weeklyLoadScore": 101
    },
    {
      "weekNumber": 6,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 82,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 35,
          "loadScore": 24.5,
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
          "estimatedDurationMin": 35,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 35,
          "loadScore": 24.5,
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
          "targetDistanceKm": 4.5
        }
      ],
      "weekLabel": "S6",
      "weekLabelEn": "W6",
      "targetKm": 14,
      "targetLongRunKm": 4.5,
      "weeklyLoadScore": 113
    },
    {
      "weekNumber": 7,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 88,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 35,
          "loadScore": 24.5,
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
          "estimatedDurationMin": 35,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 35,
          "loadScore": 24.5,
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
          "estimatedDurationMin": 50,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 6 km (~50 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 6 km (~50 min)",
          "targetDurationMin": 50,
          "loadScore": 34.3,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 6
        }
      ],
      "weekLabel": "S7",
      "weekLabelEn": "W7",
      "targetKm": 15,
      "targetLongRunKm": 6,
      "weeklyLoadScore": 115
    },
    {
      "weekNumber": 8,
      "phase": "build",
      "isRecoveryWeek": true,
      "volumePercent": 65,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 25,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 25,
          "loadScore": 17.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 3
        },
        {
          "dayOfWeek": 2,
          "workoutId": "STR-014",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 7
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 25,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 25,
          "loadScore": 17.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 3
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 40,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 5 km (~40 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 5 km (~40 min)",
          "targetDurationMin": 40,
          "loadScore": 28.7,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 5
        }
      ],
      "weekLabel": "Semaine de récupération",
      "weekLabelEn": "Recovery Week",
      "targetKm": 11,
      "targetLongRunKm": 5,
      "weeklyLoadScore": 71
    },
    {
      "weekNumber": 9,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 94,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 35,
          "loadScore": 24.5,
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
        },
        {
          "dayOfWeek": 1,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 3,
          "workoutId": "FAR-017",
          "sessionType": "fartlek",
          "isKeySession": true,
          "estimatedDurationMin": 31,
          "notes": "Plus vif que ton footing, sans sprinter",
          "notesEn": "Livelier than your easy run, not a sprint",
          "targetDurationMin": 31,
          "loadScore": 39.1,
          "targetDistanceKm": 4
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
          "estimatedDurationMin": 55,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 7 km (~55 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 7 km (~55 min)",
          "targetDurationMin": 55,
          "loadScore": 38.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        }
      ],
      "weekLabel": "S9",
      "weekLabelEn": "W9",
      "targetKm": 16,
      "targetLongRunKm": 7,
      "weeklyLoadScore": 134
    },
    {
      "weekNumber": 10,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 100,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 40,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
          "targetDurationMin": 40,
          "loadScore": 28,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 5
        },
        {
          "dayOfWeek": 1,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 3,
          "workoutId": "FAR-018",
          "sessionType": "fartlek",
          "isKeySession": true,
          "estimatedDurationMin": 36,
          "notes": "Plus vif que ton footing, sans sprinter",
          "notesEn": "Livelier than your easy run, not a sprint",
          "targetDurationMin": 36,
          "loadScore": 44.2,
          "targetDistanceKm": 4.5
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
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 7.5 km (~60 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 7.5 km (~60 min)",
          "targetDurationMin": 60,
          "loadScore": 44.1,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7.5
        }
      ],
      "weekLabel": "S10",
      "weekLabelEn": "W10",
      "targetKm": 17,
      "targetLongRunKm": 7.5,
      "weeklyLoadScore": 148
    }
  ],
  "tags": [
    "return",
    "break",
    "progressive",
    "beginner"
  ],
  "version": 2,
  "planPurpose": "return_from_injury",
  "trainingGoal": "finish",
  "peakWeeklyKm": 17
};
