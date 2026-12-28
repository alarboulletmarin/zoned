import type { PrebuiltPlan } from "../types";

export const planSemiDebutant: PrebuiltPlan = {
  "id": "semi-debutant",
  "slug": "semi-debutant",
  "name": "Premier semi-marathon",
  "nameEn": "First Half Marathon",
  "description": "Plan de 16 semaines pour un premier semi-marathon. Quatre sorties par semaine, une seule séance soutenue, des sorties longues tranquilles. Pour qui court déjà 50 minutes sans s'arrêter.",
  "descriptionEn": "16-week plan for a first half marathon. Four runs a week, a single harder session, easy long runs. For those who already run 50 minutes without stopping.",
  "icon": "Route",
  "difficulty": "beginner",
  "raceDistance": "semi",
  "sessionsPerWeek": 4,
  "totalWeeks": 16,
  "phases": [
    {
      "phase": "base",
      "startWeek": 1,
      "endWeek": 6
    },
    {
      "phase": "build",
      "startWeek": 7,
      "endWeek": 11
    },
    {
      "phase": "peak",
      "startWeek": 12,
      "endWeek": 14
    },
    {
      "phase": "taper",
      "startWeek": 15,
      "endWeek": 16
    }
  ],
  "weeks": [
    {
      "weekNumber": 1,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 42,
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
      "weekLabel": "S1",
      "weekLabelEn": "W1",
      "targetKm": 15,
      "targetLongRunKm": 6,
      "weeklyLoadScore": 105
    },
    {
      "weekNumber": 2,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 47,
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
          "estimatedDurationMin": 60,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 7.5 km (~60 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 7.5 km (~60 min)",
          "targetDurationMin": 60,
          "loadScore": 42.7,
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
      "weekLabel": "S2",
      "weekLabelEn": "W2",
      "targetKm": 17,
      "targetLongRunKm": 7.5,
      "weeklyLoadScore": 113
    },
    {
      "weekNumber": 3,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 53,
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
          "estimatedDurationMin": 70,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 8.5 km (~70 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 8.5 km (~70 min)",
          "targetDurationMin": 70,
          "loadScore": 51.8,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 8.5
        }
      ],
      "weekLabel": "S3",
      "weekLabelEn": "W3",
      "targetKm": 19,
      "targetLongRunKm": 8.5,
      "weeklyLoadScore": 144
    },
    {
      "weekNumber": 4,
      "phase": "base",
      "isRecoveryWeek": true,
      "volumePercent": 42,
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
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 5.5 km (~45 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 5.5 km (~45 min)",
          "targetDurationMin": 45,
          "loadScore": 37.1,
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
      "weekLabel": "Semaine de récupération",
      "weekLabelEn": "Recovery Week",
      "targetKm": 15,
      "targetLongRunKm": 5.5,
      "weeklyLoadScore": 97
    },
    {
      "weekNumber": 5,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 56,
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
          "workoutId": "HIL-008",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 31,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n6 fois 60 m",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n6 times 60 m",
          "targetDurationMin": 31,
          "loadScore": 39.1,
          "scaledRepetitions": 6,
          "targetDistanceKm": 4,
          "standsFor": "FAR-017"
        },
        {
          "dayOfWeek": 4,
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
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 10 km (~80 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 10 km (~80 min)",
          "targetDurationMin": 80,
          "loadScore": 57.4,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 10
        }
      ],
      "weekLabel": "S5",
      "weekLabelEn": "W5",
      "targetKm": 20,
      "targetLongRunKm": 10,
      "weeklyLoadScore": 150
    },
    {
      "weekNumber": 6,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 61,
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
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 11 km (~90 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 11 km (~90 min)",
          "targetDurationMin": 90,
          "loadScore": 63,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 11
        }
      ],
      "weekLabel": "S6",
      "weekLabelEn": "W6",
      "targetKm": 22,
      "targetLongRunKm": 11,
      "weeklyLoadScore": 162
    },
    {
      "weekNumber": 7,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 67,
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
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-022",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 100,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 12 km (~100 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 12 km (~100 min)",
          "targetDurationMin": 100,
          "loadScore": 68.6,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 12
        }
      ],
      "weekLabel": "S7",
      "weekLabelEn": "W7",
      "targetKm": 24,
      "targetLongRunKm": 12,
      "weeklyLoadScore": 173
    },
    {
      "weekNumber": 8,
      "phase": "build",
      "isRecoveryWeek": true,
      "volumePercent": 50,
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
          "estimatedDurationMin": 75,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 9 km (~75 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 9 km (~75 min)",
          "targetDurationMin": 75,
          "loadScore": 51.8,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 9
        }
      ],
      "weekLabel": "Semaine de récupération",
      "weekLabelEn": "Recovery Week",
      "targetKm": 18,
      "targetLongRunKm": 9,
      "weeklyLoadScore": 111
    },
    {
      "weekNumber": 9,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 75,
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
          "workoutId": "FAR-010",
          "sessionType": "fartlek",
          "isKeySession": true,
          "estimatedDurationMin": 36,
          "notes": "Plus vif que ton footing, sans sprinter\n8 fois 30 s",
          "notesEn": "Livelier than your easy run, not a sprint\n8 times 30 s",
          "targetDurationMin": 36,
          "loadScore": 44.2,
          "scaledRepetitions": 8,
          "targetDistanceKm": 4.5,
          "standsFor": "FAR-018"
        },
        {
          "dayOfWeek": 4,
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
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-022",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 105,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 13 km (~105 min)\nEmporte à boire et de quoi manger un peu, comme le jour de la course",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 13 km (~105 min)\nTake a drink and a little to eat, as on race day",
          "targetDurationMin": 105,
          "loadScore": 74.2,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 13
        }
      ],
      "weekLabel": "S9",
      "weekLabelEn": "W9",
      "targetKm": 27,
      "targetLongRunKm": 13,
      "weeklyLoadScore": 185
    },
    {
      "weekNumber": 10,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 81,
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
          "workoutId": "RP-024",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 44,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n2 fois 8 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n2 times 8 min",
          "targetDurationMin": 44,
          "loadScore": 53.3,
          "scaledRepetitions": 2,
          "targetDistanceKm": 5.5
        },
        {
          "dayOfWeek": 4,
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
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-022",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 120,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 14.5 km (~120 min)\nEmporte à boire et de quoi manger un peu, comme le jour de la course",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 14.5 km (~120 min)\nTake a drink and a little to eat, as on race day",
          "targetDurationMin": 120,
          "loadScore": 82.6,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 14.5
        }
      ],
      "weekLabel": "S10",
      "weekLabelEn": "W10",
      "targetKm": 29,
      "targetLongRunKm": 14.5,
      "weeklyLoadScore": 203
    },
    {
      "weekNumber": 11,
      "phase": "build",
      "isRecoveryWeek": true,
      "volumePercent": 58,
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
          "dayOfWeek": 6,
          "workoutId": "LR-021",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 85,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 10.5 km (~85 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 10.5 km (~85 min)",
          "targetDurationMin": 85,
          "loadScore": 60.2,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 10.5
        }
      ],
      "weekLabel": "Semaine de récupération",
      "weekLabelEn": "Recovery Week",
      "targetKm": 21,
      "targetLongRunKm": 10.5,
      "weeklyLoadScore": 130
    },
    {
      "weekNumber": 12,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 92,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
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
        },
        {
          "dayOfWeek": 2,
          "workoutId": "RP-026",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 44,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n2 fois 10 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n2 times 10 min",
          "targetDurationMin": 44,
          "loadScore": 53.3,
          "scaledRepetitions": 2,
          "targetDistanceKm": 5.5,
          "standsFor": "RP-024 x2"
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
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
          "workoutId": "LR-022",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 130,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 16 km (~130 min)\nEmporte à boire et de quoi manger un peu, comme le jour de la course",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 16 km (~130 min)\nTake a drink and a little to eat, as on race day",
          "targetDurationMin": 130,
          "loadScore": 91.7,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 16
        }
      ],
      "weekLabel": "S12",
      "weekLabelEn": "W12",
      "targetKm": 33,
      "targetLongRunKm": 16,
      "weeklyLoadScore": 226
    },
    {
      "weekNumber": 13,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 94,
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
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 4,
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
          "workoutId": "LR-022",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 135,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 16.5 km (~135 min)\nEmporte à boire et de quoi manger un peu, comme le jour de la course",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 16.5 km (~135 min)\nTake a drink and a little to eat, as on race day",
          "targetDurationMin": 135,
          "loadScore": 94.5,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 16.5
        }
      ],
      "weekLabel": "S13",
      "weekLabelEn": "W13",
      "targetKm": 34,
      "targetLongRunKm": 16.5,
      "weeklyLoadScore": 232
    },
    {
      "weekNumber": 14,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 100,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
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
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "Allure endurance : 7:31 - 8:47/km",
          "notesEn": "Easy pace: 7:31 - 8:47/km",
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
          "workoutId": "LR-022",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 145,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 17.5 km (~145 min)\nEmporte à boire et de quoi manger un peu, comme le jour de la course",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 17.5 km (~145 min)\nTake a drink and a little to eat, as on race day",
          "targetDurationMin": 145,
          "loadScore": 100.1,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 17.5
        }
      ],
      "weekLabel": "S14",
      "weekLabelEn": "W14",
      "targetKm": 36,
      "targetLongRunKm": 17.5,
      "weeklyLoadScore": 245
    },
    {
      "weekNumber": 15,
      "phase": "taper",
      "isRecoveryWeek": false,
      "volumePercent": 69,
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
          "workoutId": "RP-024",
          "sessionType": "race_specific",
          "isKeySession": true,
          "estimatedDurationMin": 44,
          "notes": "Un peu plus vite que ton footing : tu peux encore dire une phrase courte\n2 fois 8 min",
          "notesEn": "A little faster than your easy run: you can still say a short sentence\n2 times 8 min",
          "targetDurationMin": 44,
          "loadScore": 53.3,
          "scaledRepetitions": 2,
          "targetDistanceKm": 5.5
        },
        {
          "dayOfWeek": 4,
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
          "workoutId": "STR-014",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 7
        },
        {
          "dayOfWeek": 6,
          "workoutId": "LR-022",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 100,
          "notes": "Allure endurance : 7:31 - 8:47/km\nSortie longue : 12.5 km (~100 min)",
          "notesEn": "Easy pace: 7:31 - 8:47/km\nLong run: 12.5 km (~100 min)",
          "targetDurationMin": 100,
          "loadScore": 71.4,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 7.52,
              "paceMaxKm": 8.79,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 12.5
        }
      ],
      "weekLabel": "S15",
      "weekLabelEn": "W15",
      "targetKm": 25,
      "targetLongRunKm": 12.5,
      "weeklyLoadScore": 174
    },
    {
      "weekNumber": 16,
      "phase": "taper",
      "isRecoveryWeek": false,
      "volumePercent": 28,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 30,
          "targetDurationMin": 30,
          "targetDistanceKm": 3.5,
          "loadScore": 21,
          "notes": "Footing léger - semaine de course",
          "notesEn": "Easy jog - race week"
        },
        {
          "dayOfWeek": 2,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 30,
          "targetDurationMin": 30,
          "targetDistanceKm": 3.5,
          "loadScore": 21,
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
          "targetDistanceKm": 3,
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
          "notes": "Jour de course - Semi-marathon",
          "notesEn": "Race day - Half Marathon"
        }
      ],
      "weekLabel": "Semaine de course",
      "weekLabelEn": "Race week",
      "targetKm": 10,
      "weeklyLoadScore": 67
    }
  ],
  "tags": [
    "half-marathon",
    "beginner",
    "first-race"
  ],
  "version": 2,
  "planPurpose": "race",
  "trainingGoal": "finish",
  "peakWeeklyKm": 36,
  "peakLongRunKm": 17.5
};
