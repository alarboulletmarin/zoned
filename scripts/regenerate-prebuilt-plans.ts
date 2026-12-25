/**
 * Script to regenerate prebuilt plans using the v2 plan generator.
 * Run with: bun run scripts/regenerate-prebuilt-plans.ts
 */

import { generatePlan } from "../src/lib/planGenerator/index";
import type { AssistedPlanConfig } from "../src/types/plan";
import type { PrebuiltPlan } from "../src/data/prebuilt-plans/types";
import { getAllPrebuiltPlans } from "../src/data/prebuilt-plans/index";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── Plan configurations ─────────────────────────────────────────

interface PrebuiltConfig {
  slug: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  icon: string;
  tags: string[];
  config: Omit<AssistedPlanConfig, "id" | "createdAt" | "raceDate"> & {
    totalWeeksOverride: number;
  };
}

const PREBUILT_CONFIGS: PrebuiltConfig[] = [
  {
    slug: "5k-debutant",
    name: "5K débutant",
    nameEn: "5K Beginner",
    description: "Plan de 8 semaines pour préparer ton premier 5 km, trois sorties par semaine. Pour qui court déjà 30 minutes sans s'arrêter, sinon commence par De zéro à 30 minutes.",
    descriptionEn: "8-week plan for your first 5K, three runs a week. For those who already run 30 minutes without stopping, otherwise start with From Zero to 30 Minutes.",
    icon: "Zap",
    tags: ["5k", "beginner", "first-race"],
    config: {
      raceDistance: "5K",
      runnerLevel: "beginner",
      daysPerWeek: 3,
      longRunDay: 6,
      trainingGoal: "finish",
      planPurpose: "race",
      currentWeeklyKm: 12,
      totalWeeksOverride: 8,
    },
  },
  {
    slug: "5k-intermediaire",
    name: "5K intermédiaire",
    nameEn: "5K Intermediate",
    description: "Plan de 11 semaines pour améliorer ton temps sur 5 km. Une séance soutenue par semaine, surtout à ton allure 5 km. Commence à 23 km par semaine.",
    descriptionEn: "11-week plan to improve your 5K time. One harder session a week, mostly at your 5K pace. Starts at 23 km a week.",
    icon: "Zap",
    tags: ["5k", "intermediate", "pr"],
    config: {
      raceDistance: "5K",
      runnerLevel: "intermediate",
      daysPerWeek: 4,
      longRunDay: 6,
      trainingGoal: "time",
      planPurpose: "race",
      totalWeeksOverride: 11,
    },
  },
  {
    slug: "10k-debutant",
    name: "10K débutant",
    nameEn: "10K Beginner",
    description: "Plan de 10 semaines pour préparer ton premier 10 km, trois sorties par semaine. Pour qui court déjà 30 minutes sans s'arrêter, sinon commence par De zéro à 30 minutes.",
    descriptionEn: "10-week plan for your first 10K, three runs a week. For those who already run 30 minutes without stopping, otherwise start with From Zero to 30 Minutes.",
    icon: "Timer",
    tags: ["10k", "beginner", "first-race"],
    config: {
      raceDistance: "10K",
      runnerLevel: "beginner",
      daysPerWeek: 3,
      longRunDay: 6,
      trainingGoal: "finish",
      planPurpose: "race",
      currentWeeklyKm: 12,
      totalWeeksOverride: 10,
    },
  },
  {
    slug: "10k-intermediaire",
    name: "10K intermédiaire",
    nameEn: "10K Intermediate",
    description: "Plan de 12 semaines pour progresser sur 10 km. Une séance soutenue par semaine, surtout à ton allure 10 km, et des sorties longues tranquilles. Commence à 30 km par semaine.",
    descriptionEn: "12-week plan to get better at 10K. One harder session a week, mostly at your 10K pace, and easy long runs. Starts at 30 km a week.",
    icon: "Timer",
    tags: ["10k", "intermediate", "pr"],
    config: {
      raceDistance: "10K",
      runnerLevel: "intermediate",
      daysPerWeek: 4,
      longRunDay: 6,
      trainingGoal: "time",
      planPurpose: "race",
      totalWeeksOverride: 12,
    },
  },
  {
    slug: "semi-debutant",
    name: "Premier semi-marathon",
    nameEn: "First Half Marathon",
    description: "Plan de 16 semaines pour un premier semi-marathon. Quatre sorties par semaine, une seule séance soutenue, des sorties longues tranquilles. Pour qui court déjà 50 minutes sans s'arrêter.",
    descriptionEn: "16-week plan for a first half marathon. Four runs a week, a single harder session, easy long runs. For those who already run 50 minutes without stopping.",
    icon: "Route",
    tags: ["half-marathon", "beginner", "first-race"],
    config: {
      raceDistance: "semi",
      runnerLevel: "beginner",
      daysPerWeek: 4,
      longRunDay: 6,
      trainingGoal: "finish",
      planPurpose: "race",
      totalWeeksOverride: 16,
    },
  },
  {
    slug: "semi-marathon",
    name: "Semi-marathon intermédiaire",
    nameEn: "Intermediate Half Marathon",
    description: "Plan de 14 semaines pour le semi-marathon. Une séance soutenue par semaine, surtout à ton allure de course, et des sorties longues tranquilles. Commence à 30 km par semaine.",
    descriptionEn: "14-week half marathon plan. One harder session a week, mostly at your race pace, and easy long runs. Starts at 30 km a week.",
    icon: "Route",
    tags: ["half-marathon", "semi", "intermediate"],
    config: {
      raceDistance: "semi",
      runnerLevel: "intermediate",
      daysPerWeek: 4,
      longRunDay: 6,
      trainingGoal: "time",
      planPurpose: "race",
      totalWeeksOverride: 14,
    },
  },
  {
    slug: "marathon",
    name: "Marathon",
    nameEn: "Marathon",
    description: "Plan de 18 semaines pour le marathon, cinq sorties par semaine. Une séance soutenue par semaine, au seuil ou à ton allure marathon, et des sorties longues de plus en plus longues. Commence à 38 km par semaine, dont 1 h 30 le dimanche.",
    descriptionEn: "18-week marathon plan, five runs a week. One harder session a week, at threshold or at your marathon pace, and long runs that keep getting longer. Starts at 38 km a week, with an hour and a half on Sunday.",
    icon: "Trophy",
    tags: ["marathon", "intermediate", "long-distance"],
    config: {
      raceDistance: "marathon",
      runnerLevel: "intermediate",
      daysPerWeek: 5,
      longRunDay: 6,
      trainingGoal: "time",
      planPurpose: "race",
      currentWeeklyKm: 38,
      totalWeeksOverride: 18,
    },
  },
  {
    /* Le premier plan tout prêt de trail, l'étagère était vide, et l'étape
       prêt-à-l'emploi du parcours annonçait donc une impasse à un tiers
       des pratiques.

       Trail COURT, et pas 40 km comme le plan de refonte l'écrivait :
       RACE_DISTANCE_META modélise `trail_short` à 30 km et `trail` à 60 km.
       Une étiquette 40 km ne correspondrait à aucune table de volume, de
       phases ou d'affûtage du moteur, ce serait un nombre écrit sur la carte
       et démenti par le contenu. 30 km est aussi la première course de trail
       la plus courante.

       Pas de plan ULTRA tout prêt, et c'est délibéré : 16 à 52 semaines de
       structure écrite à la main là où le générateur assisté couvre déjà
       l'ultra correctement. Une UI honnête qui dit le générateur sait le
       construire vaut mieux qu'un plan bâclé. */
    slug: "trail-court-intermediaire",
    name: "Trail court intermédiaire",
    nameEn: "Short Trail Intermediate",
    description: "Plan de 14 semaines pour un trail de 30 km et 1 000 m de montée. Une séance de côtes par semaine et des sorties longues vallonnées, de plus en plus longues : marche les montées raides et entraîne-toi à boire et à manger. Commence à 30 km par semaine.",
    descriptionEn: "14-week plan for a 30 km trail race with 1,000 m of climbing. One hill session a week, and hilly long runs that keep getting longer: walk the steep climbs, and practise drinking and eating. Starts at 30 km a week.",
    icon: "Mountain",
    tags: ["trail", "intermediate", "elevation", "30k"],
    config: {
      raceDistance: "trail_short",
      runnerLevel: "intermediate",
      daysPerWeek: 4,
      longRunDay: 6,
      trainingGoal: "finish",
      planPurpose: "race",
      elevationGain: 1000,
      totalWeeksOverride: 14,
    },
  },
  {
    slug: "base-building",
    name: "Construction de base",
    nameEn: "Base Building",
    description: "Plan de 12 semaines pour construire une base solide, sans course prévue. Des footings, une sortie longue, et une séance soutenue par semaine à partir de la troisième. Commence à 25 km par semaine.",
    descriptionEn: "12-week plan to build a solid base, with no race planned. Easy runs, one long run, and one harder session a week from the third week. Starts at 25 km a week.",
    icon: "TrendingUp",
    tags: ["base", "aerobic", "foundation"],
    config: {
      raceDistance: "10K",
      runnerLevel: "intermediate",
      daysPerWeek: 4,
      longRunDay: 6,
      trainingGoal: "time",
      planPurpose: "base_building",
      currentWeeklyKm: 24,
      totalWeeksOverride: 12,
    },
  },
  {
    slug: "retour-blessure",
    name: "Retour de blessure",
    nameEn: "Return from Injury",
    description: "Plan de 8 semaines pour reprendre après une blessure ou un arrêt prolongé. Tu alternes marche et course, jusqu'à courir 30 minutes sans t'arrêter.",
    descriptionEn: "8-week plan to return after an injury or a long break. You alternate walking and running, until you run 30 minutes without stopping.",
    icon: "Heart",
    tags: ["injury", "return", "progressive", "beginner"],
    config: {
      raceDistance: "5K",
      runnerLevel: "beginner",
      daysPerWeek: 3,
      longRunDay: 6,
      trainingGoal: "finish",
      planPurpose: "return_from_injury",
      // Nobody is asked where they start from: as cautious as the app is by default
      currentWeeklyKm: 0,
      totalWeeksOverride: 8,
    },
  },
  {
    slug: "reprise-longue-pause",
    name: "Reprise après longue pause",
    nameEn: "Return After Long Break",
    description: "Plan de 10 semaines pour reprendre après plusieurs mois d'arrêt. Marche et course alternées au début, puis des footings de plus en plus longs.",
    descriptionEn: "10-week plan to resume running after months off. Walking and running in turn at first, then longer and longer easy runs.",
    icon: "RotateCcw",
    tags: ["return", "break", "progressive", "beginner"],
    config: {
      raceDistance: "10K",
      runnerLevel: "beginner",
      daysPerWeek: 3,
      longRunDay: 6,
      trainingGoal: "finish",
      planPurpose: "return_from_injury",
      // Starts at four minutes in a row: the legs have run before
      currentWeeklyKm: 6,
      totalWeeksOverride: 10,
    },
  },
];

// ── Generator ───────────────────────────────────────────────────

const START_DATE = "2026-01-05";

async function generatePrebuiltPlan(cfg: PrebuiltConfig): Promise<PrebuiltPlan> {
  // Fixed dates: two runs give the same files. Monday start, Sunday race.
  const raceDate = new Date(`${START_DATE}T12:00:00Z`);
  raceDate.setUTCDate(raceDate.getUTCDate() + cfg.config.totalWeeksOverride * 7 - 1);

  const assistedConfig: AssistedPlanConfig = {
    id: cfg.slug,
    raceDistance: cfg.config.raceDistance!,
    raceDate: raceDate.toISOString().split("T")[0],
    runnerLevel: cfg.config.runnerLevel!,
    daysPerWeek: cfg.config.daysPerWeek,
    longRunDay: cfg.config.longRunDay!,
    trainingGoal: cfg.config.trainingGoal,
    planPurpose: cfg.config.planPurpose,
    currentWeeklyKm: cfg.config.currentWeeklyKm,
    elevationGain: cfg.config.elevationGain,
    totalWeeksOverride: cfg.config.totalWeeksOverride,
    startDate: START_DATE,
    createdAt: `${START_DATE}T00:00:00.000Z`,
    // The recovery weeks are added when the plan is placed on the calendar
    raceRecovery: false,
    // Strength was hand-patched into the generated files once and would be
    // wiped by any regeneration. Frequency is set so the week keeps two full
    // rest days: strength claims rest days before easy days.
    includeStrength: true,
    strengthFrequency: cfg.config.daysPerWeek <= 3 ? 2 : 1,
  };

  const plan = await generatePlan(assistedConfig);
  // The published texts are edited in the files: keep them.
  const published = getAllPrebuiltPlans().find((p) => p.slug === cfg.slug);

  return {
    id: cfg.slug,
    slug: cfg.slug,
    name: published?.name ?? cfg.name,
    nameEn: published?.nameEn ?? cfg.nameEn,
    description: published?.description ?? cfg.description,
    descriptionEn: published?.descriptionEn ?? cfg.descriptionEn,
    icon: published?.icon ?? cfg.icon,
    difficulty: cfg.config.runnerLevel!,
    // The generator needs a distance for every plan, the reader only of a race
    raceDistance: cfg.config.planPurpose === "race" ? cfg.config.raceDistance : undefined,
    sessionsPerWeek: cfg.config.daysPerWeek,
    totalWeeks: plan.totalWeeks,
    phases: plan.phases,
    weeks: plan.weeks,
    tags: published?.tags ?? cfg.tags,
    version: 2,
    planPurpose: cfg.config.planPurpose,
    trainingGoal: cfg.config.trainingGoal,
    peakWeeklyKm: plan.peakWeeklyKm,
    peakLongRunKm: plan.peakLongRunKm,
  };
}

function planToTypeScript(plan: PrebuiltPlan, varName: string): string {
  // French and English only: the other languages live in src/data/i18n.
  const json = JSON.stringify(plan, (key, value) => (/(It|Es|De)$/.test(key) ? undefined : value), 2);
  return `import type { PrebuiltPlan } from "../types";\n\nexport const ${varName}: PrebuiltPlan = ${json};\n`;
}

// ── Main ────────────────────────────────────────────────────────

/**
 * Sans argument, le script régénère les onze plans. Avec un ou plusieurs
 * slugs, il ne régénère que ceux-là.
 *
 * Les dates sont fixes : deux lancements donnent les mêmes fichiers. Les
 * overlays de src/data/i18n suivent les notes, les refaire après coup.
 *
 *   bun run scripts/regenerate-prebuilt-plans.ts trail-court-intermediaire
 */
async function main() {
  const outDir = path.join(__dirname, "../src/data/prebuilt-plans/plans");
  const only = new Set(process.argv.slice(2).filter((a) => !a.startsWith("-")));
  const selected = only.size
    ? PREBUILT_CONFIGS.filter((c) => only.has(c.slug))
    : PREBUILT_CONFIGS;

  const unknown = [...only].filter((slug) => !PREBUILT_CONFIGS.some((c) => c.slug === slug));
  if (unknown.length) {
    console.error(`Unknown slug(s): ${unknown.join(", ")}`);
    process.exit(1);
  }

  console.log(`Generating ${selected.length} prebuilt plan(s)...\n`);

  for (const cfg of selected) {
    try {
      const plan = await generatePrebuiltPlan(cfg);
      const varName = "plan" + cfg.slug
        .split("-")
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
        .join("");

      const filename = `${cfg.slug}.ts`;
      const content = planToTypeScript(plan, varName);
      fs.writeFileSync(path.join(outDir, filename), content);

      const totalMin = plan.weeks.reduce(
        (sum, w) => sum + w.sessions.reduce((s, sess) => s + sess.estimatedDurationMin, 0),
        0,
      );

      console.log(
        `  ✓ ${cfg.slug}: ${plan.totalWeeks}w ${plan.weeks.reduce((s, w) => s + w.sessions.length, 0)} sessions ` +
        `${Math.round(totalMin / 60)}h | peak ${plan.peakWeeklyKm}km/w SL ${plan.peakLongRunKm}km`,
      );
    } catch (err) {
      console.error(`  ✗ ${cfg.slug}: ${err}`);
    }
  }

  console.log("\nDone! Update index.ts if slugs changed.");
}

main().catch(console.error);
