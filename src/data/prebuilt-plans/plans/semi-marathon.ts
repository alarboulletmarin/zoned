import type { PrebuiltPlan } from "../types";

export const planSemiMarathon: PrebuiltPlan = {
  "id": "semi-marathon",
  "slug": "semi-marathon",
  "name": "Semi-marathon intermédiaire",
  "nameEn": "Intermediate Half Marathon",
  "description": "Plan de 14 semaines pour le semi-marathon. Une séance soutenue par semaine, surtout à ton allure de course, et des sorties longues tranquilles. Commence à 30 km par semaine.",
  "descriptionEn": "14-week half marathon plan. One harder session a week, mostly at your race pace, and easy long runs. Starts at 30 km a week.",
  "icon": "Route",
  "difficulty": "intermediate",
  "raceDistance": "semi",
  "sessionsPerWeek": 4,
  "totalWeeks": 14,
  "phases": [
    {
      "phase": "base",
      "startWeek": 1,
      "endWeek": 5
    },
    {
      "phase": "build",
      "startWeek": 6,
      "endWeek": 9
    },
    {
      "phase": "peak",
      "startWeek": 10,
      "endWeek": 12
    },
    {
      "phase": "taper",
      "startWeek": 13,
      "endWeek": 14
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
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 2,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 3,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-036",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7,
          "standsFor": "END-035"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 9 km (~60 min)",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 9 km (~60 min)",
          "targetDurationMin": 60,
          "loadScore": 41.3,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 9
        }
      ],
      "weekLabel": "S1",
      "weekLabelEn": "W1",
      "targetKm": 30,
      "targetLongRunKm": 9,
      "weeklyLoadScore": 154
    },
    {
      "weekNumber": 2,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 67,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 2,
          "workoutId": "FAR-018",
          "sessionType": "fartlek",
          "isKeySession": true,
          "estimatedDurationMin": 36,
          "notes": "Plus vif que ton footing, sans sprinter",
          "notesEn": "Livelier than your easy run, not a sprint",
          "targetDurationMin": 36,
          "loadScore": 44.2,
          "targetDistanceKm": 5.5
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 65,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 10 km (~65 min)",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 10 km (~65 min)",
          "targetDurationMin": 65,
          "loadScore": 46.2,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 10
        }
      ],
      "weekLabel": "S2",
      "weekLabelEn": "W2",
      "targetKm": 30,
      "targetLongRunKm": 10,
      "weeklyLoadScore": 171
    },
    {
      "weekNumber": 3,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 69,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 2,
          "workoutId": "HIL-008",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 36,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n8 fois 60 m",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n8 times 60 m",
          "targetDurationMin": 36,
          "loadScore": 44.2,
          "scaledRepetitions": 8,
          "targetDistanceKm": 5.5,
          "standsFor": "FAR-018"
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 75,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 11.5 km (~75 min)",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 11.5 km (~75 min)",
          "targetDurationMin": 75,
          "loadScore": 53.2,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 11.5
        }
      ],
      "weekLabel": "S3",
      "weekLabelEn": "W3",
      "targetKm": 31,
      "targetLongRunKm": 11.5,
      "weeklyLoadScore": 178
    },
    {
      "weekNumber": 4,
      "phase": "base",
      "isRecoveryWeek": true,
      "volumePercent": 56,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 35,
          "loadScore": 24.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 5.5
        },
        {
          "dayOfWeek": 2,
          "workoutId": "ASS-001",
          "sessionType": "vo2max",
          "isKeySession": false,
          "estimatedDurationMin": 31,
          "notes": "Cours 6 min aussi loin que tu peux, à effort régulier, et note la distance : divisée par 100, elle donne ta VMA en km/h. Entre-la dans l'application pour avoir tes allures",
          "notesEn": "Run as far as you can in 6 min, at an even effort, and note the distance: divided by 100, it gives your VMA in km/h. Enter it in the app to get your paces",
          "targetDurationMin": 31,
          "loadScore": 52.7,
          "targetDistanceKm": 5,
          "standsFor": "END-035"
        },
        {
          "dayOfWeek": 3,
          "workoutId": "STR-014",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 35,
          "loadScore": 24.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 5.5
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 55,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 8 km (~55 min)",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 8 km (~55 min)",
          "targetDurationMin": 55,
          "loadScore": 39.2,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 8
        }
      ],
      "weekLabel": "Semaine de récupération",
      "weekLabelEn": "Recovery Week",
      "targetKm": 25,
      "targetLongRunKm": 8,
      "weeklyLoadScore": 148
    },
    {
      "weekNumber": 5,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 76,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 2,
          "workoutId": "VMA-006",
          "sessionType": "vo2max",
          "isKeySession": true,
          "estimatedDurationMin": 45,
          "notes": "Vite, mais au même rythme de la première à la dernière\n8 fois 1 min",
          "notesEn": "Fast, but at the same pace from the first one to the last\n8 times 1 min",
          "targetDurationMin": 45,
          "loadScore": 64.6,
          "scaledRepetitions": 8,
          "targetDistanceKm": 7.5
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 80,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 12.5 km (~80 min)",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 12.5 km (~80 min)",
          "targetDurationMin": 80,
          "loadScore": 57.4,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 12.5
        }
      ],
      "weekLabel": "S5",
      "weekLabelEn": "W5",
      "targetKm": 34,
      "targetLongRunKm": 12.5,
      "weeklyLoadScore": 203
    },
    {
      "weekNumber": 6,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 82,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 2,
          "workoutId": "RP-024",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 55,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n3 fois 8 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n3 times 8 min",
          "targetDurationMin": 55,
          "loadScore": 63.7,
          "scaledRepetitions": 3,
          "targetDistanceKm": 9
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 90,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 13.5 km (~90 min)\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 13.5 km (~90 min)\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 90,
          "loadScore": 62.3,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 13.5
        }
      ],
      "weekLabel": "S6",
      "weekLabelEn": "W6",
      "targetKm": 37,
      "targetLongRunKm": 13.5,
      "weeklyLoadScore": 207
    },
    {
      "weekNumber": 7,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 84,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 2,
          "workoutId": "THR-002",
          "sessionType": "threshold",
          "isKeySession": true,
          "estimatedDurationMin": 58,
          "notes": "Soutenu et régulier : l'allure que tu pourrais tenir une heure\n3 fois 8 min",
          "notesEn": "Hard but even: the pace you could hold for an hour\n3 times 8 min",
          "targetDurationMin": 58,
          "loadScore": 70.2,
          "scaledRepetitions": 3,
          "targetDistanceKm": 9.5
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 95,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 14.5 km (~95 min)\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 14.5 km (~95 min)\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 95,
          "loadScore": 66.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 14.5
        }
      ],
      "weekLabel": "S7",
      "weekLabelEn": "W7",
      "targetKm": 38,
      "targetLongRunKm": 14.5,
      "weeklyLoadScore": 218
    },
    {
      "weekNumber": 8,
      "phase": "build",
      "isRecoveryWeek": true,
      "volumePercent": 64,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 40,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 40,
          "loadScore": 28,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 6
        },
        {
          "dayOfWeek": 2,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 40,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 40,
          "loadScore": 28,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 6
        },
        {
          "dayOfWeek": 3,
          "workoutId": "STR-014",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 40,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 40,
          "loadScore": 28,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 6
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 70,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 11 km (~70 min)",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 11 km (~70 min)",
          "targetDurationMin": 70,
          "loadScore": 50.4,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 11
        }
      ],
      "weekLabel": "Semaine de récupération",
      "weekLabelEn": "Recovery Week",
      "targetKm": 29,
      "targetLongRunKm": 11,
      "weeklyLoadScore": 141
    },
    {
      "weekNumber": 9,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 91,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 2,
          "workoutId": "RP-024",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 66,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n4 fois 8 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n4 times 8 min",
          "targetDurationMin": 66,
          "loadScore": 74.1,
          "scaledRepetitions": 4,
          "targetDistanceKm": 11
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 105,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 16 km (~105 min)\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 16 km (~105 min)\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 105,
          "loadScore": 73.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 16
        }
      ],
      "weekLabel": "S9",
      "weekLabelEn": "W9",
      "targetKm": 41,
      "targetLongRunKm": 16,
      "weeklyLoadScore": 229
    },
    {
      "weekNumber": 10,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 96,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 2,
          "workoutId": "RP-026",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 74,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n4 fois 10 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n4 times 10 min",
          "targetDurationMin": 74,
          "loadScore": 84.5,
          "scaledRepetitions": 4,
          "targetDistanceKm": 12
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 110,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 17 km (~110 min)\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 17 km (~110 min)\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 110,
          "loadScore": 78.4,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 17
        }
      ],
      "weekLabel": "S10",
      "weekLabelEn": "W10",
      "targetKm": 43,
      "targetLongRunKm": 17,
      "weeklyLoadScore": 244
    },
    {
      "weekNumber": 11,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 100,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 50,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 50,
          "loadScore": 35,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7.5
        },
        {
          "dayOfWeek": 2,
          "workoutId": "RP-024",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 77,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n5 fois 8 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n5 times 8 min",
          "targetDurationMin": 77,
          "loadScore": 84.5,
          "scaledRepetitions": 5,
          "targetDistanceKm": 12.5,
          "standsFor": "RP-026 x4"
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-036",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 50,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 50,
          "loadScore": 35,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7.5,
          "standsFor": "END-035"
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-010",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 12
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 120,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 18 km (~120 min)\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 18 km (~120 min)\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 120,
          "loadScore": 83.3,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 18
        }
      ],
      "weekLabel": "S11",
      "weekLabelEn": "W11",
      "targetKm": 45,
      "targetLongRunKm": 18,
      "weeklyLoadScore": 250
    },
    {
      "weekNumber": 12,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 96,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 2,
          "workoutId": "RP-030",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 76,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n3 fois 15 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n3 times 15 min",
          "targetDurationMin": 76,
          "loadScore": 91,
          "scaledRepetitions": 3,
          "targetDistanceKm": 12.5
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-004",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "targetDistanceKm": 7,
          "standsFor": "END-035"
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-010",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 12
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 105,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 16 km (~105 min)\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 16 km (~105 min)\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 105,
          "loadScore": 73.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 16
        }
      ],
      "weekLabel": "S12",
      "weekLabelEn": "W12",
      "targetKm": 43,
      "targetLongRunKm": 16,
      "weeklyLoadScore": 240
    },
    {
      "weekNumber": 13,
      "phase": "taper",
      "isRecoveryWeek": false,
      "volumePercent": 71,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 35,
          "loadScore": 24.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 5.5
        },
        {
          "dayOfWeek": 2,
          "workoutId": "RP-024",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 55,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n3 fois 8 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n3 times 8 min",
          "targetDurationMin": 55,
          "loadScore": 63.7,
          "scaledRepetitions": 3,
          "targetDistanceKm": 9
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-036",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 35,
          "loadScore": 24.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 5.5,
          "standsFor": "END-035"
        },
        {
          "dayOfWeek": 4,
          "workoutId": "STR-014",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 7
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 80,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 12 km (~80 min)",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 12 km (~80 min)",
          "targetDurationMin": 80,
          "loadScore": 55.3,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 12
        }
      ],
      "weekLabel": "S13",
      "weekLabelEn": "W13",
      "targetKm": 32,
      "targetLongRunKm": 12,
      "weeklyLoadScore": 175
    },
    {
      "weekNumber": 14,
      "phase": "taper",
      "isRecoveryWeek": false,
      "volumePercent": 38,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "RP-024",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 44,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n2 fois 8 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n2 times 8 min",
          "targetDurationMin": 44,
          "loadScore": 53.3,
          "scaledRepetitions": 2,
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 2,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 35,
          "targetDurationMin": 35,
          "targetDistanceKm": 5.5,
          "loadScore": 24.5,
          "notes": "Footing léger - semaine de course",
          "notesEn": "Easy jog - race week"
        },
        {
          "dayOfWeek": 3,
          "workoutId": "STR-014",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 25,
          "targetDurationMin": 25,
          "targetDistanceKm": 4,
          "loadScore": 17.5,
          "notes": "Footing léger - semaine de course",
          "notesEn": "Easy jog - race week"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "__race_day__",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 0,
          "notes": "Jour de course - Semi-marathon\nPars à l'allure préparée à l'entraînement, pas plus vite, même si le début semble facile. Après le 16e km, accélère si tu te sens bien.\nBois et mange comme à l'entraînement, dès la première demi-heure, sans rien essayer de nouveau.",
          "notesEn": "Race day - Half Marathon\nStart at the pace you trained for, no faster, even if it feels easy at first. After km 16, speed up if you feel good.\nDrink and eat as in training, from the first half hour, and try nothing new."
        }
      ],
      "weekLabel": "Semaine de course",
      "weekLabelEn": "Race week",
      "targetKm": 17,
      "weeklyLoadScore": 102
    }
  ],
  "tags": [
    "half-marathon",
    "semi",
    "intermediate"
  ],
  "version": 2,
  "planPurpose": "race",
  "trainingGoal": "time",
  "peakWeeklyKm": 45,
  "peakLongRunKm": 18
};
