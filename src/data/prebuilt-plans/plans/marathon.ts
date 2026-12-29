import type { PrebuiltPlan } from "../types";

export const planMarathon: PrebuiltPlan = {
  "id": "marathon",
  "slug": "marathon",
  "name": "Marathon",
  "nameEn": "Marathon",
  "description": "Plan de 18 semaines pour le marathon, cinq sorties par semaine. Une séance soutenue par semaine, au seuil ou à ton allure marathon, et des sorties longues de plus en plus longues. Commence à 38 km par semaine, dont 1 h 30 le dimanche.",
  "descriptionEn": "18-week marathon plan, five runs a week. One harder session a week, at threshold or at your marathon pace, and long runs that keep getting longer. Starts at 38 km a week, with an hour and a half on Sunday.",
  "icon": "Trophy",
  "difficulty": "intermediate",
  "raceDistance": "marathon",
  "sessionsPerWeek": 5,
  "totalWeeks": 18,
  "phases": [
    {
      "phase": "base",
      "startWeek": 1,
      "endWeek": 7
    },
    {
      "phase": "build",
      "startWeek": 8,
      "endWeek": 12
    },
    {
      "phase": "peak",
      "startWeek": 13,
      "endWeek": 15
    },
    {
      "phase": "taper",
      "startWeek": 16,
      "endWeek": 18
    }
  ],
  "weeks": [
    {
      "weekNumber": 1,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 57,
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
          "workoutId": "END-036",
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
          "targetDistanceKm": 6,
          "standsFor": "END-035"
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
          "dayOfWeek": 5,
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
      "weekLabel": "S1",
      "weekLabelEn": "W1",
      "targetKm": 36,
      "targetLongRunKm": 12,
      "weeklyLoadScore": 185
    },
    {
      "weekNumber": 2,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 63,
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
          "dayOfWeek": 3,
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
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 5,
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
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 85,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 13 km (~85 min)",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 13 km (~85 min)",
          "targetDurationMin": 85,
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
          "targetDistanceKm": 13
        }
      ],
      "weekLabel": "S2",
      "weekLabelEn": "W2",
      "targetKm": 40,
      "targetLongRunKm": 13,
      "weeklyLoadScore": 219
    },
    {
      "weekNumber": 3,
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
          "dayOfWeek": 3,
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
          "dayOfWeek": 4,
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 5,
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
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 100,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 15 km (~100 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 15 km (~100 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
          "targetDurationMin": 100,
          "loadScore": 69.3,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 15
        }
      ],
      "weekLabel": "S3",
      "weekLabelEn": "W3",
      "targetKm": 42,
      "targetLongRunKm": 15,
      "weeklyLoadScore": 226
    },
    {
      "weekNumber": 4,
      "phase": "base",
      "isRecoveryWeek": true,
      "volumePercent": 52,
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
          "dayOfWeek": 4,
          "workoutId": "STR-014",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 7
        },
        {
          "dayOfWeek": 5,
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
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 9 km (~60 min)",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 9 km (~60 min)",
          "targetDurationMin": 60,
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
          "targetDistanceKm": 9
        }
      ],
      "weekLabel": "Semaine de récupération",
      "weekLabelEn": "Recovery Week",
      "targetKm": 33,
      "targetLongRunKm": 9,
      "weeklyLoadScore": 194
    },
    {
      "weekNumber": 5,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 73,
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
          "estimatedDurationMin": 48,
          "notes": "Soutenu et régulier : l'allure que tu pourrais tenir une heure\n2 fois 8 min",
          "notesEn": "Hard but even: the pace you could hold for an hour\n2 times 8 min",
          "targetDurationMin": 48,
          "loadScore": 59.8,
          "scaledRepetitions": 2,
          "targetDistanceKm": 8
        },
        {
          "dayOfWeek": 3,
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
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 5,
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
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 110,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 16.5 km (~110 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 16.5 km (~110 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
          "targetDurationMin": 110,
          "loadScore": 76.3,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 16.5
        }
      ],
      "weekLabel": "S5",
      "weekLabelEn": "W5",
      "targetKm": 46,
      "targetLongRunKm": 16.5,
      "weeklyLoadScore": 249
    },
    {
      "weekNumber": 6,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 70,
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
          "dayOfWeek": 3,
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
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 5,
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
          "dayOfWeek": 6,
          "workoutId": "LR-023",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 90,
          "notes": "Les blocs un peu plus vite que ton footing : tu peux encore dire une phrase courte\n2 fois 15 min\nSortie longue : 14 km (~90 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "The blocks a little faster than your easy run: you can still say a short sentence\n2 times 15 min\nLong run: 14 km (~90 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
          "targetDurationMin": 90,
          "loadScore": 65.1,
          "scaledRepetitions": 2,
          "targetDistanceKm": 14
        }
      ],
      "weekLabel": "S6",
      "weekLabelEn": "W6",
      "targetKm": 44,
      "targetLongRunKm": 14,
      "weeklyLoadScore": 223
    },
    {
      "weekNumber": 7,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 79,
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
          "dayOfWeek": 3,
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
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 5,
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
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 125,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 19 km (~125 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 19 km (~125 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
          "targetDurationMin": 125,
          "loadScore": 87.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 19
        }
      ],
      "weekLabel": "S7",
      "weekLabelEn": "W7",
      "targetKm": 50,
      "targetLongRunKm": 19,
      "weeklyLoadScore": 270
    },
    {
      "weekNumber": 8,
      "phase": "build",
      "isRecoveryWeek": true,
      "volumePercent": 63,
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
          "workoutId": "STR-014",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 7
        },
        {
          "dayOfWeek": 5,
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
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 75,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 11.5 km (~75 min)",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 11.5 km (~75 min)",
          "targetDurationMin": 75,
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
          "targetDistanceKm": 11.5
        }
      ],
      "weekLabel": "Semaine de récupération",
      "weekLabelEn": "Recovery Week",
      "targetKm": 40,
      "targetLongRunKm": 11.5,
      "weeklyLoadScore": 200
    },
    {
      "weekNumber": 9,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 86,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 55,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 55,
          "loadScore": 38.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 8.5
        },
        {
          "dayOfWeek": 2,
          "workoutId": "RP-027",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 48,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n2 fois 10 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n2 times 10 min",
          "targetDurationMin": 48,
          "loadScore": 45,
          "scaledRepetitions": 2,
          "targetDistanceKm": 7.5
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-036",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 55,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 55,
          "loadScore": 38.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 8.5,
          "standsFor": "END-035"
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
          "dayOfWeek": 5,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 55,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 55,
          "loadScore": 38.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 8.5
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 135,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 20.5 km (~135 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 20.5 km (~135 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
          "targetDurationMin": 135,
          "loadScore": 94.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 20.5
        }
      ],
      "weekLabel": "S9",
      "weekLabelEn": "W9",
      "targetKm": 54,
      "targetLongRunKm": 20.5,
      "weeklyLoadScore": 273
    },
    {
      "weekNumber": 10,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 83,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 55,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 55,
          "loadScore": 38.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 8.5
        },
        {
          "dayOfWeek": 2,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 55,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 55,
          "loadScore": 38.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 8.5
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-004",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 55,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre",
          "targetDurationMin": 55,
          "loadScore": 38.5,
          "targetDistanceKm": 8.5,
          "standsFor": "END-035"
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
          "dayOfWeek": 5,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 55,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 55,
          "loadScore": 38.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 8.5
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-023",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 115,
          "notes": "Les blocs un peu plus vite que ton footing : tu peux encore dire une phrase courte\n3 fois 15 min\nSortie longue : 18 km (~115 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "The blocks a little faster than your easy run: you can still say a short sentence\n3 times 15 min\nLong run: 18 km (~115 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
          "targetDurationMin": 115,
          "loadScore": 80.5,
          "scaledRepetitions": 3,
          "targetDistanceKm": 18
        }
      ],
      "weekLabel": "S10",
      "weekLabelEn": "W10",
      "targetKm": 52,
      "targetLongRunKm": 18,
      "weeklyLoadScore": 253
    },
    {
      "weekNumber": 11,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 92,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 60,
          "loadScore": 42,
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
        },
        {
          "dayOfWeek": 2,
          "workoutId": "RP-027",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 48,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n2 fois 10 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n2 times 10 min",
          "targetDurationMin": 48,
          "loadScore": 45,
          "scaledRepetitions": 2,
          "targetDistanceKm": 7.5
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-036",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 60,
          "loadScore": 42,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 9,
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
          "dayOfWeek": 5,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 60,
          "loadScore": 42,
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
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 155,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 23.5 km (~155 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 23.5 km (~155 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
          "targetDurationMin": 155,
          "loadScore": 108.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 23.5
        }
      ],
      "weekLabel": "S11",
      "weekLabelEn": "W11",
      "targetKm": 58,
      "targetLongRunKm": 23.5,
      "weeklyLoadScore": 292
    },
    {
      "weekNumber": 12,
      "phase": "build",
      "isRecoveryWeek": true,
      "volumePercent": 73,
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
          "dayOfWeek": 3,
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
          "dayOfWeek": 4,
          "workoutId": "STR-014",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 7
        },
        {
          "dayOfWeek": 5,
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
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 105,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 16 km (~105 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 16 km (~105 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
          "targetDurationMin": 105,
          "loadScore": 80.5,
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
      "weekLabel": "Semaine de récupération",
      "weekLabelEn": "Recovery Week",
      "targetKm": 46,
      "targetLongRunKm": 16,
      "weeklyLoadScore": 228
    },
    {
      "weekNumber": 13,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 98,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 60,
          "loadScore": 42,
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
        },
        {
          "dayOfWeek": 2,
          "workoutId": "RP-027",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 61,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n3 fois 10 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n3 times 10 min",
          "targetDurationMin": 61,
          "loadScore": 55,
          "scaledRepetitions": 3,
          "targetDistanceKm": 9.5
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-004",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre",
          "targetDurationMin": 60,
          "loadScore": 42,
          "targetDistanceKm": 9,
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
          "dayOfWeek": 5,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 60,
          "loadScore": 42,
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
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 165,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 25 km (~165 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 25 km (~165 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
          "targetDurationMin": 165,
          "loadScore": 115.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 25
        }
      ],
      "weekLabel": "S13",
      "weekLabelEn": "W13",
      "targetKm": 62,
      "targetLongRunKm": 25,
      "weeklyLoadScore": 309
    },
    {
      "weekNumber": 14,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 92,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 60,
          "loadScore": 42,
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
        },
        {
          "dayOfWeek": 2,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 60,
          "loadScore": 42,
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
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-036",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 60,
          "loadScore": 42,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 9,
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
          "dayOfWeek": 5,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 60,
          "loadScore": 42,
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
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-025",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 140,
          "notes": "Les blocs un peu plus vite que ton footing : tu peux encore dire une phrase courte\n3 fois 20 min\nSortie longue : 22 km (~140 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "The blocks a little faster than your easy run: you can still say a short sentence\n3 times 20 min\nLong run: 22 km (~140 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
          "targetDurationMin": 140,
          "loadScore": 98,
          "scaledRepetitions": 3,
          "targetDistanceKm": 22
        }
      ],
      "weekLabel": "S14",
      "weekLabelEn": "W14",
      "targetKm": 58,
      "targetLongRunKm": 22,
      "weeklyLoadScore": 278
    },
    {
      "weekNumber": 15,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 100,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 60,
          "loadScore": 42,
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
        },
        {
          "dayOfWeek": 2,
          "workoutId": "RP-028",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 61,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n2 fois 15 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n2 times 15 min",
          "targetDurationMin": 61,
          "loadScore": 55,
          "scaledRepetitions": 2,
          "targetDistanceKm": 9.5,
          "standsFor": "RP-027 x3"
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-004",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre",
          "targetDurationMin": 60,
          "loadScore": 42,
          "targetDistanceKm": 9,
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
          "dayOfWeek": 5,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 60,
          "loadScore": 42,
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
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 175,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 26.5 km (~175 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 26.5 km (~175 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
          "targetDurationMin": 175,
          "loadScore": 122.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 26.5
        }
      ],
      "weekLabel": "S15",
      "weekLabelEn": "W15",
      "targetKm": 63,
      "targetLongRunKm": 26.5,
      "weeklyLoadScore": 316
    },
    {
      "weekNumber": 16,
      "phase": "taper",
      "isRecoveryWeek": false,
      "volumePercent": 76,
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
          "workoutId": "RP-027",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 74,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n4 fois 10 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n4 times 10 min",
          "targetDurationMin": 74,
          "loadScore": 65,
          "scaledRepetitions": 4,
          "targetDistanceKm": 12
        },
        {
          "dayOfWeek": 3,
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
          "dayOfWeek": 4,
          "workoutId": "STR-014",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 7
        },
        {
          "dayOfWeek": 5,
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
          "estimatedDurationMin": 120,
          "notes": "Allure endurance : 6:04 - 7:06/km\nSortie longue : 18 km (~120 min)\nEmporte à boire et de quoi manger : 25 à 30 g de glucides, boisson comprise, toutes les 25 à 30 min, dès la première demi-heure, comme le jour de la course",
          "notesEn": "Easy pace: 6:04 - 7:06/km\nLong run: 18 km (~120 min)\nTake a drink and something to eat: 25 to 30 g of carbohydrate, drink included, every 25 to 30 min, from the first half hour, as on race day",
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
      "weekLabel": "S16",
      "weekLabelEn": "W16",
      "targetKm": 48,
      "targetLongRunKm": 18,
      "weeklyLoadScore": 239
    },
    {
      "weekNumber": 17,
      "phase": "taper",
      "isRecoveryWeek": false,
      "volumePercent": 60,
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
          "workoutId": "RP-027",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 61,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n3 fois 10 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n3 times 10 min",
          "targetDurationMin": 61,
          "loadScore": 55,
          "scaledRepetitions": 3,
          "targetDistanceKm": 9.5
        },
        {
          "dayOfWeek": 3,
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
          "dayOfWeek": 5,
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
      "weekLabel": "S17",
      "weekLabelEn": "W17",
      "targetKm": 38,
      "targetLongRunKm": 12,
      "weeklyLoadScore": 191
    },
    {
      "weekNumber": 18,
      "phase": "taper",
      "isRecoveryWeek": false,
      "volumePercent": 27,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "RP-027",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 48,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n2 fois 10 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n2 times 10 min",
          "targetDurationMin": 48,
          "loadScore": 45,
          "scaledRepetitions": 2,
          "targetDistanceKm": 7.5
        },
        {
          "dayOfWeek": 2,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 20,
          "targetDurationMin": 20,
          "targetDistanceKm": 3,
          "loadScore": 14,
          "notes": "Footing léger - semaine de course",
          "notesEn": "Easy jog - race week"
        },
        {
          "dayOfWeek": 3,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 20,
          "targetDurationMin": 20,
          "targetDistanceKm": 3,
          "loadScore": 14,
          "notes": "Footing léger - semaine de course",
          "notesEn": "Easy jog - race week"
        },
        {
          "dayOfWeek": 5,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 20,
          "targetDurationMin": 20,
          "targetDistanceKm": 3,
          "loadScore": 14,
          "notes": "Footing léger - semaine de course",
          "notesEn": "Easy jog - race week"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "__race_day__",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 0,
          "notes": "Jour de course - marathon\nPars à l'allure préparée à l'entraînement, pas plus vite, même si le début semble facile. Après le 35e km, accélère si tu te sens bien.\nBois et mange comme à l'entraînement, dès la première demi-heure, sans rien essayer de nouveau.",
          "notesEn": "Race day - marathon\nStart at the pace you trained for, no faster, even if it feels easy at first. After km 35, speed up if you feel good.\nDrink and eat as in training, from the first half hour, and try nothing new."
        }
      ],
      "weekLabel": "Semaine de course",
      "weekLabelEn": "Race week",
      "targetKm": 17,
      "weeklyLoadScore": 94
    }
  ],
  "tags": [
    "marathon",
    "intermediate",
    "long-distance"
  ],
  "version": 2,
  "planPurpose": "race",
  "trainingGoal": "time",
  "peakWeeklyKm": 63,
  "peakLongRunKm": 26.5
};
