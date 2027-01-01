import type { FuelingStrategy } from "./types";
import { formatFluidVolume } from "@/lib/units";
import type { UnitSystem } from "@/types/settings";

export interface FuelingInput {
  durationMin: number;
  distanceKm: number;
  bodyWeightKg?: number;
  /** Display only: all calculated fluid quantities remain in millilitres. */
  unitSystem?: UnitSystem;
}

export interface FuelingResult {
  carbsPerHourG: number;
  totalCarbsG: number;
  fluidMlPerHour: number;
  totalFluidMl: number;
  sodiumMgPerHour: number;
  gelCount: number;
  /** Carbohydrates left to the sports drink once the gels are counted. */
  carbsFromDrinkG: number;
  gelFrequencyMin: number;
  electrolyteDrink: boolean;
  timeline: FuelingCheckpoint[];
  tips: { text: string; textEn: string; textIt: string; textDe: string; textEs: string }[];
}

export interface FuelingCheckpoint {
  timeMin: number;
  action: string;
  actionEn: string;
  actionIt: string;
  actionDe: string;
  actionEs: string;
}

/**
 * Fueling strategies based on Jeukendrup 2014, Rowlands 2020,
 * Viribay 2020 (120 g/h), and IOC consensus.
 *
 * Note on ratios:
 *   - Below 90 g/h: glucose alone or 2:1 glucose:fructose works equally well.
 *   - Above 90 g/h: 1:0.8 glucose:fructose ratio is optimal (Rowlands 2020,
 *     +45% oxidation vs glucose alone, fewer GI symptoms).
 *   - 120 g/h achievable only with 8-12 weeks of gut training (Viribay 2020).
 */
const STRATEGIES: FuelingStrategy[] = [
  {
    durationRange: [0, 60],
    carbsPerHourG: [0, 0],
    fluidMlPerHour: [400, 600],
    sodiumMgPerHour: [0, 0],
    gelFrequencyMin: 0,
    notes:
      "Eau uniquement. Un rinçage de bouche avec boisson glucidique peut donner un léger coup de boost (gain ~1-3 %).",
    notesEn:
      "Water only. A carb mouth rinse can give a small boost (~1-3% gain).",
  },
  {
    durationRange: [60, 90],
    carbsPerHourG: [30, 60],
    fluidMlPerHour: [400, 700],
    sodiumMgPerHour: [0, 300],
    gelFrequencyMin: 30,
    notes:
      "Début de l'apport glucidique. Glucose seul ou ratio 2:1 conviennent. Pas besoin de 1:0.8 à ce niveau.",
    notesEn:
      "Start carb intake. Glucose alone or 2:1 ratio both work. No need for 1:0.8 at this level.",
  },
  {
    durationRange: [90, 150],
    carbsPerHourG: [60, 90],
    fluidMlPerHour: [400, 800],
    sodiumMgPerHour: [300, 500],
    gelFrequencyMin: 25,
    notes:
      "Apport régulier indispensable. Au-delà de 60 g/h, ratio 1:0.8 glucose:fructose recommandé.",
    notesEn:
      "Regular intake essential. Above 60 g/h, 1:0.8 glucose:fructose ratio recommended.",
  },
  {
    durationRange: [150, Infinity],
    carbsPerHourG: [60, 90],
    fluidMlPerHour: [500, 800],
    sodiumMgPerHour: [400, 800],
    gelFrequencyMin: 25,
    notes:
      "Cible 60-90 g/h, à atteindre par mix gels + boisson énergétique. Ratio 1:0.8 recommandé au-delà de 60 g/h. Les coureurs élites peuvent monter à 120 g/h après 8-12 sem d'entraînement digestif.",
    notesEn:
      "Target 60-90 g/h, achieved via gels + sports drink mix. 1:0.8 ratio recommended above 60 g/h. Elite runners can reach 120 g/h after 8-12 wks of gut training.",
  },
];

const CARBS_PER_GEL = 25; // grams, typical gel
/** Realistic split: gels cover ~60% of carbs, sports drink the rest (~40%). */
const CARBS_FROM_GELS_RATIO = 0.6;

function findStrategy(durationMin: number): FuelingStrategy {
  if (durationMin <= 60) return STRATEGIES[0];
  for (const s of STRATEGIES) {
    if (durationMin >= s.durationRange[0] && durationMin < s.durationRange[1]) {
      return s;
    }
  }
  return STRATEGIES[STRATEGIES.length - 1];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/**
 * Calculate personalized fueling plan based on Jeukendrup 2014, Rowlands 2020
 * (1:0.8 ratio), Viribay 2020 (120 g/h ceiling), ACSM Position Stand, and
 * IOC Consensus on Sports Nutrition (2018, 2023).
 */
export function calculateFueling(input: FuelingInput): FuelingResult {
  const { durationMin, distanceKm, bodyWeightKg, unitSystem = "metric" } = input;
  const volume = (ml: number | readonly [number, number], separator = "") =>
    formatFluidVolume(ml, unitSystem, separator);
  const durationH = durationMin / 60;
  const strategy = findStrategy(durationMin);
  const weight = bodyWeightKg ?? 70; // default 70kg

  // --- Carbohydrate calculation ---
  // Scale within the strategy range based on intensity (pace proxy)
  const paceMinPerKm = durationMin / distanceKm;
  // Faster pace = higher carb need. Typical range: 3.5 (elite) to 8 (easy).
  const intensityFactor = clamp(1 - (paceMinPerKm - 3.5) / 4.5, 0, 1);
  const carbsPerHourG = Math.round(
    strategy.carbsPerHourG[0] +
      (strategy.carbsPerHourG[1] - strategy.carbsPerHourG[0]) * intensityFactor
  );
  const totalCarbsG = Math.round(carbsPerHourG * durationH);

  // --- Hydration ---
  // Higher weight and intensity = more fluid.
  // Rounded to 50 ml: nobody doses a bottle to the millilitre, and "518 ml"
  // reads as a precision the model does not have.
  const weightFluidFactor = clamp((weight - 50) / 50, 0, 1); // 50-100kg range
  const fluidMlPerHour = roundTo(
    strategy.fluidMlPerHour[0] +
      (strategy.fluidMlPerHour[1] - strategy.fluidMlPerHour[0]) *
        (intensityFactor * 0.5 + weightFluidFactor * 0.5),
    50
  );
  const totalFluidMl = roundTo(fluidMlPerHour * durationH, 50);

  // --- Sodium ---
  const sodiumMgPerHour = Math.round(
    strategy.sodiumMgPerHour[0] +
      (strategy.sodiumMgPerHour[1] - strategy.sodiumMgPerHour[0]) *
        intensityFactor
  );

  // --- Gel calculation ---
  // Realistic: gels provide ~60% of carbs, the rest comes from sports drink.
  // Without this, a 3h30 marathon at 80 g/h would compute as 14 gels,
  // unrealistic. The drink's share is returned and shown beside the total,
  // so the gels and the total no longer seem to disagree.
  const gelCount = Math.ceil((totalCarbsG * CARBS_FROM_GELS_RATIO) / CARBS_PER_GEL);
  const carbsFromDrinkG = Math.max(0, totalCarbsG - gelCount * CARBS_PER_GEL);
  const gelFrequencyMin = gelCount > 0
    ? Math.max(1, Math.floor((durationMin - 10) / gelCount))
    : 0;

  // Electrolyte drink recommended for > 90 min or significant sodium need
  const electrolyteDrink = durationMin > 90 || sodiumMgPerHour > 0;

  // --- Build timeline ---
  const timeline: FuelingCheckpoint[] = [];

  // Pre-race: T-3h meal
  timeline.push({
    timeMin: -180,
    action: `Repas pré-course : ${Math.round(weight * 2)}-${Math.round(weight * 3)}g de glucides (${Math.round(weight * 2 / 50)}-${Math.round(weight * 3 / 50)} portions de féculents), faible en gras et fibres.`,
    actionEn: `Pre-race meal: ${Math.round(weight * 2)}-${Math.round(weight * 3)}g carbs (${Math.round(weight * 2 / 50)}-${Math.round(weight * 3 / 50)} starchy servings), low fat and fiber.`,
    actionIt: `Pasto pre-gara: ${Math.round(weight * 2)}-${Math.round(weight * 3)}g di carboidrati (${Math.round(weight * 2 / 50)}-${Math.round(weight * 3 / 50)} porzioni di amidi), pochi grassi e fibre.`,
    actionDe: `Mahlzeit vor dem Rennen: ${Math.round(weight * 2)}-${Math.round(weight * 3)} g Kohlenhydrate (${Math.round(weight * 2 / 50)}-${Math.round(weight * 3 / 50)} Portionen Nudeln, Reis oder Brot), wenig Fett und Ballaststoffe.`,
    actionEs: `Comida antes de la carrera: ${Math.round(weight * 2)}-${Math.round(weight * 3)} g de hidratos de carbono (${Math.round(weight * 2 / 50)}-${Math.round(weight * 3 / 50)} raciones de pasta, arroz o pan), poca grasa y fibra.`,
  });

  // T-60min: top-up
  timeline.push({
    timeMin: -60,
    action: `Petite collation optionnelle : banane ou barre énergétique (30-50g glucides).`,
    actionEn: `Optional small snack: banana or energy bar (30-50g carbs).`,
    actionIt: `Piccolo spuntino facoltativo: banana o barretta energetica (30-50g di carboidrati).`,
    actionDe: "Kleiner Snack, wenn du magst: Banane oder Energieriegel (30-50 g Kohlenhydrate).",
    actionEs: "Pequeño tentempié opcional: plátano o barrita energética (30-50 g de hidratos de carbono).",
  });

  // T-15min: final hydration
  timeline.push({
    timeMin: -15,
    action: `Hydratation finale : ${volume([150, 200])} d'eau ou boisson sport. Arrêter de boire pour éviter l'inconfort.`,
    actionEn: `Final hydration: ${volume([150, 200])} water or sports drink. Stop drinking to avoid discomfort.`,
    actionIt: `Ultima idratazione: ${volume([150, 200])} d'acqua o bevanda sportiva. Poi smetti di bere per evitare fastidi.`,
    actionDe: `Letztes Trinken: ${volume([150, 200], "\u00a0")} Wasser oder Sportgetränk. Danach nichts mehr, damit der Bauch ruhig bleibt.`,
    actionEs: `Última hidratación: ${volume([150, 200], " ")} de agua o bebida deportiva. Después, deja de beber para evitar molestias.`,
  });

  // During race
  if (durationMin <= 60) {
    // Short effort: water only
    timeline.push({
      timeMin: 0,
      action: `Départ. Eau disponible, boire selon la soif (${volume([400, 600])}/h).`,
      actionEn: `Start. Water available, drink to thirst (${volume([400, 600])}/h).`,
      actionIt: `Partenza. Acqua a disposizione, bevi secondo la sete (${volume([400, 600])}/h).`,
      actionDe: `Start. Wasser steht bereit, trink nach Durst (${volume([400, 600], "\u00a0")}/h).`,
      actionEs: `Salida. Agua disponible, bebe según la sed (${volume([400, 600], " ")}/h).`,
    });
    if (durationMin > 30) {
      timeline.push({
        timeMin: 30,
        action: `Rinçage de bouche avec boisson glucidique (ne pas avaler obligatoirement).`,
        actionEn: `Mouth rinse with carb drink (no need to swallow).`,
        actionIt: `Risciacquo della bocca con una bevanda ai carboidrati (non serve deglutire).`,
        actionDe: "Mund mit einem Kohlenhydratgetränk ausspülen (schlucken ist nicht nötig).",
        actionEs: "Enjuágate la boca con una bebida con hidratos de carbono (no hace falta tragarla).",
      });
    }
  } else {
    // Long effort: build gel/drink schedule
    timeline.push({
      timeMin: 0,
      action: `Départ. Commencer l'hydratation dès les premiers ravitaillements.`,
      actionEn: `Start. Begin hydrating at the first aid stations.`,
      actionIt: `Partenza. Comincia a idratarti fin dai primi ristori.`,
      actionDe: "Start. Trink ab den ersten Verpflegungsstellen.",
      actionEs: "Salida. Empieza a hidratarte desde los primeros avituallamientos.",
    });

    if (gelFrequencyMin > 0) {
      let gelTime = gelFrequencyMin;
      let gelNumber = 1;
      const maxTime = durationMin - 10; // stop 10min before finish

      while (gelTime <= maxTime && gelNumber <= gelCount) {
        const isEvenGel = gelNumber % 2 === 0;
        if (isEvenGel && electrolyteDrink) {
          timeline.push({
            timeMin: gelTime,
            action: `Gel #${gelNumber} (${CARBS_PER_GEL}g glucides) + boisson électrolytes (${volume(Math.round(fluidMlPerHour / 3))} avec ${Math.round(sodiumMgPerHour / 3)}mg sodium).`,
            actionEn: `Gel #${gelNumber} (${CARBS_PER_GEL}g carbs) + electrolyte drink (${volume(Math.round(fluidMlPerHour / 3))} with ${Math.round(sodiumMgPerHour / 3)}mg sodium).`,
            actionIt: `Gel #${gelNumber} (${CARBS_PER_GEL}g di carboidrati) + bevanda con elettroliti (${volume(Math.round(fluidMlPerHour / 3))} con ${Math.round(sodiumMgPerHour / 3)}mg di sodio).`,
            actionDe: `Gel #${gelNumber} (${CARBS_PER_GEL} g Kohlenhydrate) + Elektrolytgetränk (${volume(Math.round(fluidMlPerHour / 3), "\u00a0")} mit ${Math.round(sodiumMgPerHour / 3)} mg Natrium).`,
            actionEs: `Gel #${gelNumber} (${CARBS_PER_GEL} g de hidratos de carbono) + bebida con electrolitos (${volume(Math.round(fluidMlPerHour / 3), " ")} con ${Math.round(sodiumMgPerHour / 3)} mg de sodio).`,
          });
        } else {
          timeline.push({
            timeMin: gelTime,
            action: `Gel #${gelNumber} (${CARBS_PER_GEL}g glucides) + ${volume([150, 200])} d'eau.`,
            actionEn: `Gel #${gelNumber} (${CARBS_PER_GEL}g carbs) + ${volume([150, 200])} water.`,
            actionIt: `Gel #${gelNumber} (${CARBS_PER_GEL}g di carboidrati) + ${volume([150, 200])} d'acqua.`,
            actionDe: `Gel #${gelNumber} (${CARBS_PER_GEL} g Kohlenhydrate) + ${volume([150, 200], "\u00a0")} Wasser.`,
            actionEs: `Gel #${gelNumber} (${CARBS_PER_GEL} g de hidratos de carbono) + ${volume([150, 200], " ")} de agua.`,
          });
        }
        gelTime += gelFrequencyMin;
        gelNumber++;
      }

      // Mid-race reminder: to thirst, never past it (hyponatremia, Almond 2005)
      if (durationMin > 150) {
        const midpoint = Math.round(durationMin / 2);
        const existing = timeline.find(
          (c) => Math.abs(c.timeMin - midpoint) < 10
        );
        if (!existing) {
          timeline.push({
            timeMin: midpoint,
            action: `Mi-course : bois si tu as soif, ${volume(fluidMlPerHour, " ")}/h au plus.`,
            actionEn: `Mid-race: drink if you are thirsty, ${volume(fluidMlPerHour, " ")}/h at most.`,
            actionIt: `Metà gara: bevi se hai sete, al massimo ${volume(fluidMlPerHour, " ")}/h.`,
            actionDe: `Rennhälfte: Trink, wenn du Durst hast, höchstens ${volume(fluidMlPerHour, "\u00a0")}/h.`,
            actionEs: `Mitad de carrera: bebe si tienes sed, ${volume(fluidMlPerHour, " ")}/h como máximo.`,
          });
        }
      }
    }
  }

  // Post-race recovery checkpoint
  // Note: the "30 min window" myth is largely debunked (Aragon & Schoenfeld 2013,
  // Margolis 2021). Real glycogen window is 4-6h. Quick refill matters mainly if
  // another session is planned within 4h. Otherwise, the next regular meal is fine.
  timeline.push({
    timeMin: durationMin,
    action: `Arrivée ! Dans les 2 h : ${Math.round(weight * 1)}-${Math.round(weight * 1.2)}g glucides + ${Math.round(weight * 0.3)}-${Math.round(weight * 0.4)}g protéines. Réhydrater : ${volume(roundTo(totalFluidMl * 0.5, 50))} minimum. La fenêtre 30 min n'est cruciale que si tu enchaînes une autre séance sous 4 h.`,
    actionEn: `Finish! Within 2h: ${Math.round(weight * 1)}-${Math.round(weight * 1.2)}g carbs + ${Math.round(weight * 0.3)}-${Math.round(weight * 0.4)}g protein. Rehydrate: ${volume(roundTo(totalFluidMl * 0.5, 50))} minimum. The 30-min window matters mainly if another session is within 4h.`,
    actionIt: `Traguardo! Entro 2 h: ${Math.round(weight * 1)}-${Math.round(weight * 1.2)}g di carboidrati + ${Math.round(weight * 0.3)}-${Math.round(weight * 0.4)}g di proteine. Reidratati: almeno ${volume(roundTo(totalFluidMl * 0.5, 50))}. La finestra dei 30 min conta soprattutto se hai un'altra seduta entro 4 h.`,
    actionDe: `Ziel! In den nächsten 2 h: ${Math.round(weight * 1)}-${Math.round(weight * 1.2)} g Kohlenhydrate + ${Math.round(weight * 0.3)}-${Math.round(weight * 0.4)} g Eiweiß. Trink mindestens ${volume(roundTo(totalFluidMl * 0.5, 50), "\u00a0")}. Das 30-Minuten-Fenster zählt vor allem, wenn innerhalb von 4 h noch eine Einheit folgt.`,
    actionEs: `¡Meta! En las 2 h siguientes: ${Math.round(weight * 1)}-${Math.round(weight * 1.2)} g de hidratos de carbono + ${Math.round(weight * 0.3)}-${Math.round(weight * 0.4)} g de proteínas. Rehidrátate: al menos ${volume(roundTo(totalFluidMl * 0.5, 50), " ")}. La ventana de 30 min solo es crucial si haces otra sesión antes de 4 h.`,
  });

  // Sort timeline by time
  timeline.sort((a, b) => a.timeMin - b.timeMin);

  // --- Build tips ---
  const tips: { text: string; textEn: string; textIt: string; textDe: string; textEs: string }[] = [];

  tips.push({
    text: "Teste toujours ta stratégie nutritionnelle à l'entraînement avant la course. Ne jamais rien essayer de nouveau le jour J.",
    textEn: "Always test your nutrition strategy in training before race day. Never try anything new on race day.",
    textIt: "Prova sempre la tua strategia nutrizionale in allenamento prima della gara. Il giorno gara niente di nuovo.",
    textDe: "Teste deine Verpflegung immer im Training, bevor du sie im Rennen nutzt. Am Renntag nichts Neues.",
    textEs: "Prueba siempre tu estrategia de nutrición en los entrenamientos antes de la carrera. El día de la carrera, nada nuevo.",
  });

  if (durationMin > 90) {
    tips.push({
      text: "Habitue ton estomac : commence par 30 g/h et augmente progressivement sur 6-12 semaines pour atteindre ta cible.",
      textEn: "Train your gut: start at 30 g/h and gradually increase over 6-12 weeks to reach your target.",
      textIt: "Allena lo stomaco: parti da 30 g/h e aumenta gradualmente in 6-12 settimane fino al tuo obiettivo.",
      textDe: "Gewöhne deinen Magen daran: Beginne mit 30 g/h und steigere dich über 6-12 Wochen bis zu deinem Ziel.",
      textEs: "Acostumbra al estómago: empieza con 30 g/h y aumenta poco a poco durante 6-12 semanas hasta alcanzar tu objetivo.",
    });
  }

  if (carbsPerHourG > 60) {
    tips.push({
      text: `Au-delà de 60 g/h, utilise un ratio glucose:fructose 1:0.8 (Maurten, Precision Fuel, SiS Beta Fuel l'utilisent). Il améliore l'absorption de 45 % et réduit les troubles digestifs vs le ratio 2:1.`,
      textEn: `Above 60 g/h, use a 1:0.8 glucose:fructose ratio (Maurten, Precision Fuel, SiS Beta Fuel use it). It improves absorption by 45% and reduces GI issues vs 2:1.`,
      textIt: `Oltre 60 g/h usa un rapporto glucosio:fruttosio 1:0.8 (lo usano Maurten, Precision Fuel, SiS Beta Fuel). Migliora l'assorbimento del 45 % e riduce i disturbi digestivi rispetto al rapporto 2:1.`,
      textDe: "Über 60 g/h nimmst du ein Verhältnis von Glukose zu Fruktose von 1:0,8 (Maurten, Precision Fuel und SiS Beta Fuel nutzen es). Es verbessert die Aufnahme um 45 % und macht weniger Magenprobleme als 2:1.",
      textEs: "Por encima de 60 g/h, usa una proporción glucosa:fructosa de 1:0,8 (la usan Maurten, Precision Fuel y SiS Beta Fuel). Mejora la absorción un 45 % y reduce las molestias digestivas frente a la proporción 2:1.",
    });
  }

  if (durationMin > 150) {
    tips.push({
      text: "Varie les textures : alterne gels, barres et boissons pour éviter la lassitude gustative et les nausées.",
      textEn: "Vary textures: alternate gels, bars, and drinks to avoid palate fatigue and nausea.",
      textIt: "Varia le consistenze: alterna gel, barrette e bevande per evitare la stanchezza del gusto e la nausea.",
      textDe: "Wechsle die Konsistenz: Gels, Riegel und Getränke im Wechsel, damit dir der Geschmack nicht zuwider und dir nicht übel wird.",
      textEs: "Varía las texturas: alterna geles, barritas y bebidas para no cansarte del sabor y evitar las náuseas.",
    });
  }

  if (carbsPerHourG >= 90) {
    tips.push({
      text: "Atteindre 90-120 g/h demande 8-12 semaines d'entraînement digestif progressif (Viribay 2020). Ne pas forcer le jour J.",
      textEn: "Reaching 90-120 g/h requires 8-12 weeks of progressive gut training (Viribay 2020). Do not force on race day.",
      textIt: "Arrivare a 90-120 g/h richiede 8-12 settimane di allenamento intestinale progressivo (Viribay 2020). Non forzare il giorno gara.",
      textDe: "90-120 g/h brauchen 8-12 Wochen schrittweises Magentraining (Viribay 2020). Am Renntag nichts erzwingen.",
      textEs: "Alcanzar 90-120 g/h requiere 8-12 semanas de entrenamiento digestivo progresivo (Viribay 2020). No lo fuerces el día de la carrera.",
    });
  }

  if (carbsPerHourG > 0) {
    tips.push({
      text: "Prends chaque gel avec de l'eau (jamais avec une boisson énergétique, risque de surdosage glucidique).",
      textEn: "Take each gel with water (never with a sports drink to avoid carbohydrate overload).",
      textIt: "Prendi ogni gel con acqua (mai con una bevanda energetica, rischio di eccesso di carboidrati).",
      textDe: "Nimm jedes Gel mit Wasser (nie mit einem Energiegetränk, sonst werden es zu viele Kohlenhydrate).",
      textEs: "Toma cada gel con agua (nunca con una bebida energética, por el riesgo de exceso de hidratos de carbono).",
    });
  }

  if (electrolyteDrink) {
    tips.push({
      text: `Vise ${sodiumMgPerHour}mg de sodium/h. En cas de forte chaleur ou transpiration abondante, augmente de 20-30 %.`,
      textEn: `Target ${sodiumMgPerHour}mg sodium/h. In hot weather or heavy sweating, increase by 20-30%.`,
      textIt: `Punta a ${sodiumMgPerHour}mg di sodio/h. Con molto caldo o sudorazione abbondante, aumenta del 20-30 %.`,
      textDe: `Ziel: ${sodiumMgPerHour} mg Natrium/h. Bei großer Hitze oder starkem Schwitzen 20-30 % mehr.`,
      textEs: `Apunta a ${sodiumMgPerHour} mg de sodio/h. Con mucho calor o sudoración abundante, aumenta un 20-30 %.`,
    });
  }

  tips.push({
    text: "Pèse-toi avant et après l'effort pour estimer tes pertes hydriques et affiner ton plan.",
    textEn: "Weigh yourself before and after exercise to estimate fluid losses and refine your plan.",
    textIt: "Pesati prima e dopo lo sforzo per stimare le perdite di liquidi e affinare il tuo piano.",
    textDe: "Wiege dich vor und nach dem Lauf, um deinen Flüssigkeitsverlust zu schätzen und deinen Plan anzupassen.",
    textEs: "Pésate antes y después del esfuerzo para estimar la pérdida de líquidos y ajustar tu plan.",
  });

  return {
    carbsPerHourG,
    totalCarbsG,
    fluidMlPerHour,
    totalFluidMl,
    sodiumMgPerHour,
    gelCount,
    carbsFromDrinkG,
    gelFrequencyMin,
    electrolyteDrink,
    timeline,
    tips,
  };
}
