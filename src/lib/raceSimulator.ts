import { formatDecimal, copyLanguages, pickLocaleValue } from "@/lib/i18n-utils";
import { calculateFueling } from "@/data/guides/nutrition/calculator";
import type { FuelingResult } from "@/data/guides/nutrition/calculator";
import { warmupRoutines } from "@/data/guides/warmup";
import type { Exercise } from "@/data/guides/warmup/types";
import { racePrepSections } from "@/data/guides/race-prep/data";
import { generateSplits, formatPaceDisplay } from "@/lib/splits";
import type { SplitRow, SplitStrategy } from "@/lib/splits";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RaceSimInput {
  distanceKm: number;
  targetTimeSeconds: number;
  startTime: string; // "HH:mm"
  strategy: SplitStrategy;
  bodyWeightKg?: number;
}

export interface ChecklistItem {
  text: string;
  textEn: string;
  textIt?: string;
  textDe?: string;
  textEs?: string;
  checked: boolean;
}

export interface MealRecommendation {
  time: string;
  carbsG: string;
  description: string;
  descriptionEn: string;
  descriptionIt: string;
  descriptionDe: string;
  descriptionEs: string;
}

export interface MentalCue {
  fromKm: number;
  toKm: number;
  text: string;
  textEn: string;
  textIt: string;
  textDe: string;
  textEs: string;
}

export interface TimelineEvent {
  time: string; // "HH:mm"
  relativeMin: number;
  label: string;
  labelEn: string;
  labelIt?: string;
  labelDe?: string;
  labelEs?: string;
  type: "prep" | "meal" | "warmup" | "race" | "nutrition" | "recovery";
}

export interface RacePlan {
  // Timing
  wakeUpTime: string;
  breakfastTime: string;
  warmupStartTime: string;
  startTime: string;
  estimatedFinishTime: string;

  // Sections
  dayBeforeChecklist: ChecklistItem[];
  raceDayChecklist: ChecklistItem[];
  breakfast: MealRecommendation;
  warmupExercises: Exercise[];
  warmupDurationMin: number;
  splits: SplitRow[];
  fuelingPlan: FuelingResult;
  mentalCues: MentalCue[];
  timeline: TimelineEvent[];

  // Metadata
  paceFormatted: string;
  distanceLabel: string;
  distanceKm: number;
  targetTimeSeconds: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const totalMin = h * 60 + m + minutes;
  const newH = Math.floor(((totalMin % 1440) + 1440) % 1440 / 60);
  const newM = ((totalMin % 1440) + 1440) % 1440 % 60;
  return `${newH.toString().padStart(2, "0")}:${newM.toString().padStart(2, "0")}`;
}

function getDistanceLabel(km: number): string {
  if (Math.abs(km - 5) < 0.01) return "5K";
  if (Math.abs(km - 10) < 0.01) return "10K";
  if (Math.abs(km - 21.1) < 0.1) return "Semi-marathon";
  if (Math.abs(km - 42.195) < 0.1) return "Marathon";
  return `${km} km`;
}

function getDistanceLabelEn(km: number): string {
  if (Math.abs(km - 5) < 0.01) return "5K";
  if (Math.abs(km - 10) < 0.01) return "10K";
  if (Math.abs(km - 21.1) < 0.1) return "Half Marathon";
  if (Math.abs(km - 42.195) < 0.1) return "Marathon";
  return `${km} km`;
}

function getDistanceLabelIt(km: number): string {
  if (Math.abs(km - 21.1) < 0.1) return "Mezza maratona";
  if (Math.abs(km - 42.195) < 0.1) return "Maratona";
  return getDistanceLabelEn(km);
}

function getDistanceLabelDe(km: number): string {
  if (Math.abs(km - 21.1) < 0.1) return "Halbmarathon";
  return getDistanceLabelEn(km);
}

function getDistanceLabelEs(km: number): string {
  if (Math.abs(km - 21.1) < 0.1) return "Medio maratón";
  if (Math.abs(km - 42.195) < 0.1) return "Maratón";
  return getDistanceLabelEn(km);
}

/** The distance's name, as the page title and the PDF print it. */
export function distanceName(km: number, lang: string): string {
  return pickLocaleValue({ fr: getDistanceLabel(km), en: getDistanceLabelEn(km), it: getDistanceLabelIt(km), de: getDistanceLabelDe(km), es: getDistanceLabelEs(km) }, lang).replace(`${km} km`, `${formatDecimal(km, lang)} km`);
}

// ---------------------------------------------------------------------------
// Mental cues generator
// ---------------------------------------------------------------------------

// The km range is rendered as a badge next to each cue, so the text itself
// never repeats it ("Km 1-2 : …" would duplicate the badge).
function generateMentalCues(distanceKm: number): MentalCue[] {
  if (distanceKm <= 5) {
    return [
      { fromKm: 0, toKm: 1.5, text: "Trouve ton rythme. Ne pars pas trop vite, laisse le corps se mettre en route.", textEn: "Find your rhythm. Don't start too fast, let your body ease in.", textIt: "Trova il tuo ritmo. Non partire troppo forte, lascia che il corpo si metta in moto.", textDe: "Finde deinen Rhythmus. Lauf nicht zu schnell los, lass den Körper in Gang kommen.", textEs: "Encuentra tu ritmo. No salgas demasiado rápido, deja que el cuerpo entre en marcha." },
      { fromKm: 1.5, toKm: 3.5, text: "Installe-toi dans l'effort. Respire régulièrement, reste relâché.", textEn: "Settle into the effort. Breathe steadily, stay relaxed.", textIt: "Entra nello sforzo. Respira con regolarità, resta sciolto.", textDe: "Finde in die Belastung hinein. Atme gleichmäßig, bleib locker.", textEs: "Métete en el esfuerzo. Respira con regularidad, mantente relajado." },
      { fromKm: 3.5, toKm: distanceKm, text: "Vide le réservoir. Accélère progressivement jusqu'à la ligne.", textEn: "Empty the tank. Gradually pick up the pace to the finish.", textIt: "Svuota il serbatoio. Accelera progressivamente fino al traguardo.", textDe: "Gib alles, was noch da ist. Werde bis zur Ziellinie immer schneller.", textEs: "Vacía el depósito. Acelera progresivamente hasta la meta." },
    ];
  }

  if (distanceKm <= 10) {
    return [
      { fromKm: 0, toKm: 2, text: "Pars prudemment. La course ne se gagne pas dans le premier kilomètre.", textEn: "Start cautiously. The race isn't won in the first kilometre.", textIt: "Parti con prudenza. La gara non si vince nel primo chilometro.", textDe: "Lauf vorsichtig los. Das Rennen wird nicht auf dem ersten Kilometer gewonnen.", textEs: "Sal con prudencia. La carrera no se gana en el primer kilómetro." },
      { fromKm: 2, toKm: 5, text: "Trouve ton rythme de croisière. Allure régulière, respiration contrôlée.", textEn: "Find your cruising speed. Steady pace, controlled breathing.", textIt: "Trova la tua andatura di crociera. Ritmo regolare, respiro controllato.", textDe: "Finde dein Reisetempo. Gleichmäßiges Tempo, ruhige Atmung.", textEs: "Encuentra tu ritmo de crucero. Ritmo constante, respiración controlada." },
      { fromKm: 5, toKm: 8, text: "La course commence. Reste concentré, maintiens ta forme de course.", textEn: "The race begins. Stay focused, maintain your running form.", textIt: "La gara comincia. Resta concentrato, mantieni la tua tecnica di corsa.", textDe: "Jetzt beginnt das Rennen. Bleib konzentriert, achte auf deinen Laufstil.", textEs: "Empieza la carrera. No pierdas la concentración, mantén la técnica." },
      { fromKm: 8, toKm: distanceKm, text: "Sprint final. Donne tout ce qu'il reste, la ligne est proche.", textEn: "Final push. Give everything you have left, the finish is close.", textIt: "Volata finale. Dai tutto quello che resta, il traguardo è vicino.", textDe: "Endspurt. Gib alles, was noch da ist, das Ziel ist nah.", textEs: "Esprint final. Da todo lo que te queda, la meta está cerca." },
    ];
  }

  if (distanceKm <= 22) {
    return [
      { fromKm: 0, toKm: 5, text: "Patience. Retiens-toi, ce n'est que le début. Allure facile et confortable.", textEn: "Patience. Hold back, it's only the beginning. Easy and comfortable pace.", textIt: "Pazienza. Trattieniti, è solo l'inizio. Ritmo facile e comodo.", textDe: "Geduld. Halte dich zurück, es ist erst der Anfang. Lockeres, angenehmes Tempo.", textEs: "Paciencia. Contente, esto acaba de empezar. Ritmo suave y cómodo." },
      { fromKm: 5, toKm: 12, text: "Installe ton rythme de croisière. Profite de l'ambiance, reste régulier.", textEn: "Settle into your cruising pace. Enjoy the atmosphere, stay steady.", textIt: "Imposta il tuo ritmo di crociera. Goditi l'atmosfera, resta regolare.", textDe: "Finde dein Reisetempo. Genieß die Stimmung, bleib gleichmäßig.", textEs: "Encuentra tu ritmo de crucero. Disfruta del ambiente, mantén la regularidad." },
      { fromKm: 12, toKm: 18, text: "La vraie course commence ici. Reste fort mentalement, un kilomètre à la fois.", textEn: "The real race starts here. Stay mentally strong, one kilometre at a time.", textIt: "La vera gara comincia qui. Resta forte di testa, un chilometro alla volta.", textDe: "Hier beginnt das eigentliche Rennen. Bleib im Kopf stark, ein Kilometer nach dem anderen.", textEs: "La verdadera carrera empieza aquí. Mantén la fortaleza mental, kilómetro a kilómetro." },
      { fromKm: 18, toKm: distanceKm, text: "Tu y es presque. Accélère si tu peux, la ligne t'attend.", textEn: "You're almost there. Pick up the pace if you can, the finish line awaits.", textIt: "Ci sei quasi. Accelera se puoi, il traguardo ti aspetta.", textDe: "Du bist fast da. Werde schneller, wenn du kannst, das Ziel wartet.", textEs: "Ya casi estás. Acelera si puedes, la meta te espera." },
    ];
  }

  // Marathon
  return [
    { fromKm: 0, toKm: 10, text: "Le marathon n'a pas encore commencé. Pars LENTEMENT. Chaque seconde grattée ici te coûtera des minutes plus tard.", textEn: "The marathon hasn't started yet. Start SLOWLY. Every second saved here will cost you minutes later.", textIt: "La maratona non è ancora cominciata. Parti PIANO. Ogni secondo guadagnato qui ti costerà minuti più avanti.", textDe: "Der Marathon hat noch nicht begonnen. Lauf LANGSAM los. Jede Sekunde, die du hier gewinnst, kostet dich später Minuten.", textEs: "El maratón aún no ha empezado. Sal DESPACIO. Cada segundo que ganes aquí te costará minutos más adelante." },
    { fromKm: 10, toKm: 20, text: "Rythme de croisière. Tu dois te sentir confortable. Si c'est dur, tu es trop vite.", textEn: "Cruising pace. You should feel comfortable. If it's hard, you're going too fast.", textIt: "Ritmo di crociera. Devi sentirti a tuo agio. Se fai fatica, vai troppo forte.", textDe: "Reisetempo. Es soll sich angenehm anfühlen. Wenn es schwer ist, bist du zu schnell.", textEs: "Ritmo de crucero. Debes sentir comodidad. Si se te hace duro, vas demasiado rápido." },
    { fromKm: 20, toKm: 30, text: "Reste fort et régulier. Fragmente : un kilomètre à la fois, un ravitaillement à la fois.", textEn: "Stay strong and steady. Break it down: one kilometre at a time, one aid station at a time.", textIt: "Resta forte e regolare. Spezza la gara: un chilometro alla volta, un ristoro alla volta.", textDe: "Bleib stark und gleichmäßig. Teil es dir auf: ein Kilometer nach dem anderen, eine Verpflegungsstelle nach der anderen.", textEs: "Mantén la fuerza y la regularidad. Divide la carrera: kilómetro a kilómetro, avituallamiento a avituallamiento." },
    { fromKm: 30, toKm: 38, text: "Le mur. Concentre-toi sur ta technique, raccourcis la foulée si besoin. Pense à pourquoi tu es là.", textEn: "The 'wall'. Focus on your form, shorten your stride if needed. Think about why you're here.", textIt: "Il muro. Concentrati sulla tecnica, accorcia il passo se serve. Pensa al perché sei qui.", textDe: "Die Mauer. Achte auf deinen Laufstil, mach bei Bedarf kürzere Schritte. Denk daran, warum du hier bist.", textEs: "El muro. Concéntrate en la técnica, acorta la zancada si hace falta. Piensa en por qué estás aquí." },
    { fromKm: 38, toKm: distanceKm, text: "Derniers kilomètres. Donne tout. Chaque pas te rapproche de la ligne. Tu es un marathonien.", textEn: "Final kilometres. Give everything. Every step brings you closer to the finish. You are a marathoner.", textIt: "Ultimi chilometri. Dai tutto. Ogni passo ti avvicina al traguardo. Sei un maratoneta.", textDe: "Die letzten Kilometer. Gib alles. Jeder Schritt bringt dich näher ans Ziel. Du schaffst deinen Marathon.", textEs: "Últimos kilómetros. Dalo todo. Cada paso te acerca a la meta. El maratón es tuyo." },
  ];
}

// ---------------------------------------------------------------------------
// Checklists from race-prep data
// ---------------------------------------------------------------------------

function extractChecklists(): { dayBefore: ChecklistItem[]; raceDay: ChecklistItem[] } {
  const dayBefore: ChecklistItem[] = [];
  const raceDay: ChecklistItem[] = [];

  const prepSection = racePrepSections.find(s => s.id === "pre-race-checklist");
  if (!prepSection) return { dayBefore, raceDay };

  for (const block of prepSection.content) {
    if (block.type !== "checklist" || !block.items) continue;

    const isDayBefore = block.text === "La veille";
    const target = isDayBefore ? dayBefore : raceDay;

    for (const item of block.items) {
      target.push({
        ...copyLanguages(item, "text"),
        text: item.text,
        textEn: item.textEn,
        checked: false,
      });
    }
  }

  return { dayBefore, raceDay };
}

// ---------------------------------------------------------------------------
// Main generator
// ---------------------------------------------------------------------------

export function generateRacePlan(input: RaceSimInput): RacePlan {
  const { distanceKm, targetTimeSeconds, startTime, strategy, bodyWeightKg } = input;
  const weight = bodyWeightKg ?? 70;
  const durationMin = targetTimeSeconds / 60;

  // --- Warmup ---
  const raceDayWarmup = warmupRoutines.find(r => r.id === "race-day-warmup");
  const warmupExercises = raceDayWarmup?.exercises ?? [];
  const warmupDurationMin = raceDayWarmup?.totalDurationMin ?? 28;
  // Finish the routine 2 min before the gun, so the block is scheduled from
  // its real duration instead of a fixed -30 that never matched it.
  const warmupOffsetMin = -(warmupDurationMin + 2);

  // --- Timing ---
  const wakeUpTime = addMinutesToTime(startTime, -210); // -3h30
  const breakfastTime = addMinutesToTime(startTime, -180); // -3h
  const warmupStartTime = addMinutesToTime(startTime, warmupOffsetMin);
  const estimatedFinishTime = addMinutesToTime(startTime, Math.ceil(durationMin));

  // --- Pace ---
  const paceMinPerKm = durationMin / distanceKm;
  const paceFormatted = formatPaceDisplay(paceMinPerKm);

  // --- Splits ---
  const splits = generateSplits(distanceKm, targetTimeSeconds, strategy);

  // --- Nutrition ---
  const fuelingPlan = calculateFueling({
    durationMin,
    distanceKm,
    bodyWeightKg: weight,
  });

  // --- Breakfast ---
  const carbsMin = Math.round(weight * 2);
  const carbsMax = Math.round(weight * 3);
  const breakfast: MealRecommendation = {
    time: breakfastTime,
    carbsG: `${carbsMin}-${carbsMax}`,
    description: `${carbsMin}-${carbsMax}g de glucides : riz, pâtes, pain blanc, confiture, miel, banane. Faible en gras et fibres. Boisson : eau ou thé léger.`,
    descriptionEn: `${carbsMin}-${carbsMax}g carbs: rice, pasta, white bread, jam, honey, banana. Low fat and fiber. Drink: water or light tea.`,
    descriptionIt: `${carbsMin}-${carbsMax}g di carboidrati: riso, pasta, pane bianco, marmellata, miele, banana. Pochi grassi e fibre. Da bere: acqua o tè leggero.`,
    descriptionDe: `${carbsMin}-${carbsMax} g Kohlenhydrate: Reis, Nudeln, Weißbrot, Marmelade, Honig, Banane. Wenig Fett und Ballaststoffe. Dazu Wasser oder dünner Tee.`,
    descriptionEs: `${carbsMin}-${carbsMax} g de hidratos de carbono: arroz, pasta, pan blanco, mermelada, miel, plátano. Poca grasa y fibra. Para beber: agua o té suave.`,
  };

  // --- Checklists ---
  const { dayBefore, raceDay } = extractChecklists();

  // --- Mental cues ---
  const mentalCues = generateMentalCues(distanceKm);

  // --- Timeline ---
  const timeline: TimelineEvent[] = [];

  timeline.push({
    time: wakeUpTime,
    relativeMin: -210,
    label: "Réveil",
    labelEn: "Wake up",
    labelIt: "Sveglia",
    labelDe: "Aufstehen",
    labelEs: "Despertar",
    type: "prep",
  });

  timeline.push({
    time: breakfastTime,
    relativeMin: -180,
    label: `Petit-déjeuner (${carbsMin}-${carbsMax}g glucides)`,
    labelEn: `Breakfast (${carbsMin}-${carbsMax}g carbs)`,
    labelIt: `Colazione (${carbsMin}-${carbsMax}g di carboidrati)`,
    labelDe: `Frühstück (${carbsMin}-${carbsMax} g Kohlenhydrate)`,
    labelEs: `Desayuno (${carbsMin}-${carbsMax} g de hidratos de carbono)`,
    type: "meal",
  });

  timeline.push({
    time: addMinutesToTime(startTime, -60),
    relativeMin: -60,
    label: "Arrivée sur le site, retrait du dossard, repérage",
    labelEn: "Arrive at venue, pick up bib, scout the area",
    labelIt: "Arrivo sul posto, ritiro del pettorale, ricognizione",
    labelDe: "Ankunft, Startnummer abholen, Gelände ansehen",
    labelEs: "Llegada al recinto, recogida del dorsal, reconocimiento de la zona",
    type: "prep",
  });

  timeline.push({
    time: addMinutesToTime(startTime, -15),
    relativeMin: -15,
    label: "Dernière hydratation : 150-200ml d'eau",
    labelEn: "Final hydration: 150-200ml water",
    labelIt: "Ultima idratazione: 150-200ml d'acqua",
    labelDe: "Letztes Trinken: 150-200 ml Wasser",
    labelEs: "Última hidratación: 150-200 ml de agua",
    type: "meal",
  });

  timeline.push({
    time: warmupStartTime,
    relativeMin: warmupOffsetMin,
    label: `Échauffement (${warmupDurationMin} min)`,
    labelEn: `Warm-up (${warmupDurationMin} min)`,
    labelIt: `Riscaldamento (${warmupDurationMin} min)`,
    labelDe: `Aufwärmen (${warmupDurationMin} min)`,
    labelEs: `Calentamiento (${warmupDurationMin} min)`,
    type: "warmup",
  });

  timeline.push({
    time: startTime,
    relativeMin: 0,
    label: "Départ !",
    labelEn: "Start!",
    labelIt: "Partenza!",
    labelDe: "Start!",
    labelEs: "¡Salida!",
    type: "race",
  });

  for (const cp of fuelingPlan.timeline) {
    if (cp.timeMin > 0 && cp.timeMin < durationMin) {
      timeline.push({
        time: addMinutesToTime(startTime, Math.round(cp.timeMin)),
        relativeMin: Math.round(cp.timeMin),
        ...copyLanguages(cp, "action", "label"),
        label: cp.action,
        labelEn: cp.actionEn,
        type: "nutrition",
      });
    }
  }

  timeline.push({
    time: estimatedFinishTime,
    relativeMin: Math.ceil(durationMin),
    label: "Arrivée estimée",
    labelEn: "Estimated finish",
    labelIt: "Arrivo stimato",
    labelDe: "Voraussichtliche Ankunft",
    labelEs: "Llegada estimada",
    type: "race",
  });

  timeline.push({
    time: addMinutesToTime(startTime, Math.ceil(durationMin) + 10),
    relativeMin: Math.ceil(durationMin) + 10,
    label: "Récupération : marcher, s'étirer légèrement, manger et boire dans les 30 min",
    labelEn: "Recovery: walk, light stretching, eat and drink within 30 min",
    labelIt: "Recupero: camminare, stretching leggero, mangiare e bere entro 30 min",
    labelDe: "Erholung: gehen, leicht dehnen, innerhalb von 30 min essen und trinken",
    labelEs: "Recuperación: caminar, estirar suavemente, comer y beber en los 30 min siguientes",
    type: "recovery",
  });

  timeline.sort((a, b) => a.relativeMin - b.relativeMin);

  return {
    wakeUpTime,
    breakfastTime,
    warmupStartTime,
    startTime,
    estimatedFinishTime,
    dayBeforeChecklist: dayBefore,
    raceDayChecklist: raceDay,
    breakfast,
    warmupExercises,
    warmupDurationMin,
    splits,
    fuelingPlan,
    mentalCues,
    timeline,
    paceFormatted,
    distanceLabel: getDistanceLabel(distanceKm),
    distanceKm,
    targetTimeSeconds,
  };
}
