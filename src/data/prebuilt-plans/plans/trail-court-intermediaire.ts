import type { PrebuiltPlan } from "../types";

export const planTrailCourtIntermediaire: PrebuiltPlan = {
  "id": "trail-court-intermediaire",
  "slug": "trail-court-intermediaire",
  "name": "Trail court intermédiaire",
  "nameEn": "Short Trail Intermediate",
  "description": "Plan de 14 semaines pour un trail de 30 km et 1 000 m de montée. Une séance de côtes par semaine et des sorties longues vallonnées, de plus en plus longues : marche les montées raides et entraîne-toi à boire et à manger. Commence à 30 km par semaine.",
  "descriptionEn": "14-week plan for a 30 km trail race with 1,000 m of climbing. One hill session a week, and hilly long runs that keep getting longer: walk the steep climbs, and practise drinking and eating. Starts at 30 km a week.",
  "icon": "Mountain",
  "difficulty": "intermediate",
  "raceDistance": "trail_short",
  "sessionsPerWeek": 4,
  "totalWeeks": 14,
  "phases": [
    {
      "phase": "base",
      "startWeek": 1,
      "endWeek": 6
    },
    {
      "phase": "build",
      "startWeek": 7,
      "endWeek": 10
    },
    {
      "phase": "peak",
      "startWeek": 11,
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
      "volumePercent": 68,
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
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 75,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 9 km (~75 min)\nDénivelé : ~300 m D+\nMarche les montées raides, descends à petits pas et en souplesse",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 9 km (~75 min)\nClimb: ~300 m D+\nWalk the steep climbs, take short, relaxed steps downhill",
          "targetDurationMin": 75,
          "loadScore": 53.9,
          "targetDistanceKm": 9
        }
      ],
      "weekLabel": "S1",
      "weekLabelEn": "W1",
      "targetKm": 30,
      "targetLongRunKm": 9,
      "weeklyLoadScore": 166
    },
    {
      "weekNumber": 2,
      "phase": "base",
      "isRecoveryWeek": false,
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
          "workoutId": "TRL-002",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 41,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n6 fois 1 min",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n6 times 1 min",
          "targetDurationMin": 41,
          "loadScore": 46.8,
          "scaledRepetitions": 6,
          "targetDistanceKm": 6
        },
        {
          "dayOfWeek": 4,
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
          "workoutId": "STR-006",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 35,
          "loadScore": 18
        },
        {
          "dayOfWeek": 6,
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 90,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 10.5 km (~90 min)\nDénivelé : ~350 m D+\nMarche les montées raides, descends à petits pas et en souplesse\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 10.5 km (~90 min)\nClimb: ~350 m D+\nWalk the steep climbs, take short, relaxed steps downhill\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 90,
          "loadScore": 63,
          "targetDistanceKm": 10.5
        }
      ],
      "weekLabel": "S2",
      "weekLabelEn": "W2",
      "targetKm": 32,
      "targetLongRunKm": 10.5,
      "weeklyLoadScore": 198
    },
    {
      "weekNumber": 3,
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
          "workoutId": "HIL-002",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 41,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n6 fois 250 m",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n6 times 250 m",
          "targetDurationMin": 41,
          "loadScore": 46.8,
          "scaledRepetitions": 6,
          "targetDistanceKm": 6,
          "standsFor": "TRL-002 x6"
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
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 105,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 12 km (~105 min)\nDénivelé : ~450 m D+\nMarche les montées raides, descends à petits pas et en souplesse\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 12 km (~105 min)\nClimb: ~450 m D+\nWalk the steep climbs, take short, relaxed steps downhill\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 105,
          "loadScore": 72.1,
          "targetDistanceKm": 12
        }
      ],
      "weekLabel": "S3",
      "weekLabelEn": "W3",
      "targetKm": 32,
      "targetLongRunKm": 12,
      "weeklyLoadScore": 200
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
          "estimatedDurationMin": 30,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 30,
          "loadScore": 21,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 4.5
        },
        {
          "dayOfWeek": 2,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 30,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 30,
          "loadScore": 21,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 4.5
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
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 30,
          "loadScore": 21,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 4.5
        },
        {
          "dayOfWeek": 6,
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 75,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 9 km (~75 min)\nDénivelé : ~300 m D+\nMarche les montées raides, descends à petits pas et en souplesse",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 9 km (~75 min)\nClimb: ~300 m D+\nWalk the steep climbs, take short, relaxed steps downhill",
          "targetDurationMin": 75,
          "loadScore": 53.9,
          "targetDistanceKm": 9
        }
      ],
      "weekLabel": "Semaine de récupération",
      "weekLabelEn": "Recovery Week",
      "targetKm": 23,
      "targetLongRunKm": 9,
      "weeklyLoadScore": 124
    },
    {
      "weekNumber": 5,
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 77,
      "sessions": [
        {
          "dayOfWeek": 0,
          "workoutId": "STR-010",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 12
        },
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
          "workoutId": "TRL-002",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 45,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n8 fois 1 min",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n8 times 1 min",
          "targetDurationMin": 45,
          "loadScore": 49.4,
          "scaledRepetitions": 8,
          "targetDistanceKm": 7
        },
        {
          "dayOfWeek": 4,
          "workoutId": "TRL-021",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "En descente : petits pas rapides, en souplesse, sans freiner. Le reste en footing facile\n6 fois 45 s",
          "notesEn": "Downhill: short quick steps, relaxed, no braking. The rest at an easy pace\n6 times 45 s",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "scaledRepetitions": 6,
          "targetDistanceKm": 7,
          "standsFor": "END-035"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 110,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 12.5 km (~110 min)\nDénivelé : ~450 m D+\nMarche les montées raides, descends à petits pas et en souplesse\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 12.5 km (~110 min)\nClimb: ~450 m D+\nWalk the steep climbs, take short, relaxed steps downhill\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 110,
          "loadScore": 78.4,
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
      "phase": "base",
      "isRecoveryWeek": false,
      "volumePercent": 80,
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
          "workoutId": "TRL-003",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 46,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n4 fois 3 min",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n4 times 3 min",
          "targetDurationMin": 46,
          "loadScore": 48.1,
          "scaledRepetitions": 4,
          "targetDistanceKm": 7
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
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 125,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 14 km (~125 min)\nDénivelé : ~550 m D+\nMarche les montées raides, descends à petits pas et en souplesse\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 14 km (~125 min)\nClimb: ~550 m D+\nWalk the steep climbs, take short, relaxed steps downhill\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 125,
          "loadScore": 86.8,
          "targetDistanceKm": 14
        }
      ],
      "weekLabel": "S6",
      "weekLabelEn": "W6",
      "targetKm": 35,
      "targetLongRunKm": 14,
      "weeklyLoadScore": 216
    },
    {
      "weekNumber": 7,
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
          "workoutId": "TRL-003",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 46,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n4 fois 3 min",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n4 times 3 min",
          "targetDurationMin": 46,
          "loadScore": 48.1,
          "scaledRepetitions": 4,
          "targetDistanceKm": 7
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
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 135,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 15 km (~135 min)\nDénivelé : ~600 m D+\nMarche les montées raides, descends à petits pas et en souplesse\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 15 km (~135 min)\nClimb: ~600 m D+\nWalk the steep climbs, take short, relaxed steps downhill\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 135,
          "loadScore": 95.9,
          "targetDistanceKm": 15
        }
      ],
      "weekLabel": "S7",
      "weekLabelEn": "W7",
      "targetKm": 36,
      "targetLongRunKm": 15,
      "weeklyLoadScore": 225
    },
    {
      "weekNumber": 8,
      "phase": "build",
      "isRecoveryWeek": true,
      "volumePercent": 59,
      "sessions": [
        {
          "dayOfWeek": 1,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 30,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 30,
          "loadScore": 21,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 4.5
        },
        {
          "dayOfWeek": 2,
          "workoutId": "END-035",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 30,
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 30,
          "loadScore": 21,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 4.5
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
          "notes": "Allure endurance : 6:04 - 7:06/km",
          "notesEn": "Easy pace: 6:04 - 7:06/km",
          "targetDurationMin": 30,
          "loadScore": 21,
          "paceNotes": [
            {
              "zone": "E",
              "paceMinKm": 6.07,
              "paceMaxKm": 7.1,
              "description": "Allure endurance",
              "descriptionEn": "Easy pace"
            }
          ],
          "targetDistanceKm": 4.5
        },
        {
          "dayOfWeek": 6,
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 105,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 12 km (~105 min)\nDénivelé : ~400 m D+\nMarche les montées raides, descends à petits pas et en souplesse\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 12 km (~105 min)\nClimb: ~400 m D+\nWalk the steep climbs, take short, relaxed steps downhill\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 105,
          "loadScore": 72.1,
          "targetDistanceKm": 12
        }
      ],
      "weekLabel": "Semaine de récupération",
      "weekLabelEn": "Recovery Week",
      "targetKm": 26,
      "targetLongRunKm": 12,
      "weeklyLoadScore": 142
    },
    {
      "weekNumber": 9,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 89,
      "sessions": [
        {
          "dayOfWeek": 0,
          "workoutId": "STR-010",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 12
        },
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
          "workoutId": "TRL-003",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 52,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n5 fois 3 min",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n5 times 3 min",
          "targetDurationMin": 52,
          "loadScore": 52,
          "scaledRepetitions": 5,
          "targetDistanceKm": 8
        },
        {
          "dayOfWeek": 4,
          "workoutId": "TRL-021",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 45,
          "notes": "En descente : petits pas rapides, en souplesse, sans freiner. Le reste en footing facile\n6 fois 45 s",
          "notesEn": "Downhill: short quick steps, relaxed, no braking. The rest at an easy pace\n6 times 45 s",
          "targetDurationMin": 45,
          "loadScore": 31.5,
          "scaledRepetitions": 6,
          "targetDistanceKm": 7,
          "standsFor": "END-035"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 150,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 16.5 km (~150 min)\nDénivelé : ~700 m D+\nMarche les montées raides, descends à petits pas et en souplesse\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 16.5 km (~150 min)\nClimb: ~700 m D+\nWalk the steep climbs, take short, relaxed steps downhill\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 150,
          "loadScore": 105,
          "targetDistanceKm": 16.5
        }
      ],
      "weekLabel": "S9",
      "weekLabelEn": "W9",
      "targetKm": 39,
      "targetLongRunKm": 16.5,
      "weeklyLoadScore": 232
    },
    {
      "weekNumber": 10,
      "phase": "build",
      "isRecoveryWeek": false,
      "volumePercent": 93,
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
          "workoutId": "TRL-019",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 56,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n2 fois 10 min",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n2 times 10 min",
          "targetDurationMin": 56,
          "loadScore": 62.4,
          "scaledRepetitions": 2,
          "targetDistanceKm": 8
        },
        {
          "dayOfWeek": 4,
          "workoutId": "END-004",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 50,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre",
          "targetDurationMin": 50,
          "loadScore": 35,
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
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 160,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 17.5 km (~160 min)\nDénivelé : ~750 m D+\nMarche les montées raides, descends à petits pas et en souplesse\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 17.5 km (~160 min)\nClimb: ~750 m D+\nWalk the steep climbs, take short, relaxed steps downhill\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 160,
          "loadScore": 111.3,
          "targetDistanceKm": 17.5
        }
      ],
      "weekLabel": "S10",
      "weekLabelEn": "W10",
      "targetKm": 41,
      "targetLongRunKm": 17.5,
      "weeklyLoadScore": 256
    },
    {
      "weekNumber": 11,
      "phase": "peak",
      "isRecoveryWeek": false,
      "volumePercent": 100,
      "sessions": [
        {
          "dayOfWeek": 0,
          "workoutId": "STR-010",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 12
        },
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
          "workoutId": "TRL-019",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 56,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n2 fois 10 min",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n2 times 10 min",
          "targetDurationMin": 56,
          "loadScore": 62.4,
          "scaledRepetitions": 2,
          "targetDistanceKm": 8
        },
        {
          "dayOfWeek": 4,
          "workoutId": "TRL-021",
          "sessionType": "endurance",
          "isKeySession": false,
          "estimatedDurationMin": 60,
          "notes": "En descente : petits pas rapides, en souplesse, sans freiner. Le reste en footing facile\n8 fois 45 s",
          "notesEn": "Downhill: short quick steps, relaxed, no braking. The rest at an easy pace\n8 times 45 s",
          "targetDurationMin": 60,
          "loadScore": 42,
          "scaledRepetitions": 8,
          "targetDistanceKm": 9,
          "standsFor": "END-035"
        },
        {
          "dayOfWeek": 6,
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 165,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 18 km (~165 min)\nDénivelé : ~800 m D+\nMarche les montées raides, descends à petits pas et en souplesse\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 18 km (~165 min)\nClimb: ~800 m D+\nWalk the steep climbs, take short, relaxed steps downhill\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 165,
          "loadScore": 114.8,
          "targetDistanceKm": 18
        }
      ],
      "weekLabel": "S11",
      "weekLabelEn": "W11",
      "targetKm": 44,
      "targetLongRunKm": 18,
      "weeklyLoadScore": 273
    },
    {
      "weekNumber": 12,
      "phase": "peak",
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
          "workoutId": "TRL-019",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 74,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n3 fois 10 min",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n3 times 10 min",
          "targetDurationMin": 74,
          "loadScore": 75.4,
          "scaledRepetitions": 3,
          "targetDistanceKm": 10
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
          "workoutId": "STR-010",
          "sessionType": "strength",
          "isKeySession": false,
          "isSuggestion": true,
          "estimatedDurationMin": 23,
          "loadScore": 12
        },
        {
          "dayOfWeek": 6,
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 145,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 15.5 km (~145 min)\nDénivelé : ~700 m D+\nMarche les montées raides, descends à petits pas et en souplesse\nEmporte à boire et de quoi manger : une petite portion (20 à 25 g de glucides, boisson comprise) toutes les 30 à 40 min, dès la première demi-heure, la même que le jour de la course",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 15.5 km (~145 min)\nClimb: ~700 m D+\nWalk the steep climbs, take short, relaxed steps downhill\nTake a drink and something to eat: a small portion (20 to 25 g of carbohydrate, drink included) every 30 to 40 min, from the first half hour, the same as on race day",
          "targetDurationMin": 145,
          "loadScore": 101.5,
          "targetDistanceKm": 15.5
        }
      ],
      "weekLabel": "S12",
      "weekLabelEn": "W12",
      "targetKm": 40,
      "targetLongRunKm": 15.5,
      "weeklyLoadScore": 252
    },
    {
      "weekNumber": 13,
      "phase": "taper",
      "isRecoveryWeek": false,
      "volumePercent": 66,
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
          "workoutId": "TRL-002",
          "sessionType": "hills",
          "isKeySession": true,
          "estimatedDurationMin": 45,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\n8 fois 1 min",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\n8 times 1 min",
          "targetDurationMin": 45,
          "loadScore": 49.4,
          "scaledRepetitions": 8,
          "targetDistanceKm": 7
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
          "workoutId": "SL-006",
          "sessionType": "long_run",
          "isKeySession": false,
          "estimatedDurationMin": 85,
          "notes": "Effort en montée : suis l'intensité de la séance, sans viser d'allure au kilomètre\nCourse avec 1000m D+, intègre du dénivelé\nSortie longue : 10 km (~85 min)\nDénivelé : ~350 m D+\nMarche les montées raides, descends à petits pas et en souplesse",
          "notesEn": "Uphill effort: follow the session intensity without targeting a pace per kilometre\nRace has 1000m elevation, include hills\nLong run: 10 km (~85 min)\nClimb: ~350 m D+\nWalk the steep climbs, take short, relaxed steps downhill",
          "targetDurationMin": 85,
          "loadScore": 62.3,
          "targetDistanceKm": 10
        }
      ],
      "weekLabel": "S13",
      "weekLabelEn": "W13",
      "targetKm": 29,
      "targetLongRunKm": 10,
      "weeklyLoadScore": 175
    },
    {
      "weekNumber": 14,
      "phase": "taper",
      "isRecoveryWeek": false,
      "volumePercent": 34,
      "sessions": [
        {
          "dayOfWeek": 1,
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
          "notes": "Jour de course - Trail court\nPars plus lentement que tu n'en as envie et n'accélère que dans le dernier tiers, si tu te sens bien.\nMarche les montées raides et descends à petits pas, sans freiner fort.\nBois et mange comme à l'entraînement, dès la première demi-heure, sans rien essayer de nouveau.",
          "notesEn": "Race day - Short Trail\nStart slower than you feel like and speed up only in the last third, if you feel good.\nWalk the steep climbs and take short steps downhill, without braking hard.\nDrink and eat as in training, from the first half hour, and try nothing new."
        }
      ],
      "weekLabel": "Semaine de course",
      "weekLabelEn": "Race week",
      "targetKm": 15,
      "weeklyLoadScore": 74
    }
  ],
  "tags": [
    "trail",
    "intermediate",
    "elevation",
    "30k"
  ],
  "version": 2,
  "planPurpose": "race",
  "trainingGoal": "finish",
  "peakWeeklyKm": 44,
  "peakLongRunKm": 18
};
