/**
 * What to do after the goal race, day by day and in plain words. It follows
 * the distance (one, two or three weeks of recovery), not the session of the
 * day: a session moved or removed leaves the advice true.
 */
import { registerCollection } from "@/i18n/overlay";

export interface RecoveryAdvice {
  id: string;
  /** The lengths of recovery this advice belongs to. */
  weeks: readonly number[];
  /** Days after the race: 1 is the day after it. After a Sunday race, the Monday. */
  fromDay: number;
  toDay: number;
  text: string;
  textEn: string;
}

export const recoveryAdvice: RecoveryAdvice[] = [
  {
    id: "short-1", weeks: [1], fromDay: 1, toDay: 1,
    text: "Ne cours pas aujourd'hui, marche un peu si tu en as envie. Mange à ta faim, bois régulièrement et couche-toi tôt.",
    textEn: "No running today, walk a little if you feel like it. Eat until you are full, drink regularly and go to bed early.",
  },
  {
    id: "short-2", weeks: [1], fromDay: 2, toDay: 3,
    text: "Des jambes lourdes ou des courbatures sont normales, souvent plus fortes le deuxième jour. Bouge doucement et n'étire pas fort ce qui tire.",
    textEn: "Heavy or sore legs are normal, often worse on the second day. Move gently and do not stretch hard what feels tight.",
  },
  {
    id: "short-3", weeks: [1], fromDay: 4, toDay: 5,
    text: "Ne cours que les jours où une séance de course est prévue, à une allure où tu peux parler sans effort. Si les jambes tirent encore, raccourcis ou marche : rien ne se perd en une semaine.",
    textEn: "Only run on the days a run is planned, at a pace where talking is easy. If your legs still ache, cut it short or walk: nothing is lost in a week.",
  },
  {
    id: "short-4", weeks: [1], fromDay: 6, toDay: 7,
    text: "L'envie d'accélérer revient avant que le corps soit prêt. Les séances dures attendront la semaine prochaine.",
    textEn: "The urge to go faster comes back before the body is ready. Hard sessions can wait until next week.",
  },
  {
    id: "long-1", weeks: [2, 3], fromDay: 1, toDay: 1,
    text: "Repose-toi vraiment. Marche quelques minutes pour te dégourdir les jambes, mange à ta faim et bois régulièrement.",
    textEn: "Really rest. Walk a few minutes to loosen your legs, eat until you are full and drink regularly.",
  },
  {
    id: "long-2", weeks: [2, 3], fromDay: 2, toDay: 3,
    text: "Les courbatures sont souvent au plus fort maintenant. Dors plus que d'habitude, descends les escaliers doucement et ne force aucun étirement.",
    textEn: "Soreness is often at its worst now. Sleep more than usual, take the stairs down slowly and do not force any stretch.",
  },
  {
    id: "long-3", weeks: [2, 3], fromDay: 4, toDay: 7,
    text: "Les courbatures partent avant la fatigue : te sentir mieux ne veut pas dire que tu as récupéré. Ne cours pas encore, une balade ou un vélo tranquille suffit.",
    textEn: "Soreness goes before the tiredness does: feeling better does not mean you have recovered. No running yet, a walk or a quiet bike ride is enough.",
  },
  {
    id: "marathon-1", weeks: [2], fromDay: 8, toDay: 10,
    text: "Le premier footing est court et lent, à une allure où tu peux parler. Marche si quelque chose tire.",
    textEn: "The first run is short and slow, at a pace where you can talk. Walk if something pulls.",
  },
  {
    id: "marathon-2", weeks: [2], fromDay: 11, toDay: 14,
    text: "Cours au plus un jour sur deux, sans séance dure. Attends de bien dormir et d'avoir de nouveau envie de courir avant d'en reprendre une.",
    textEn: "Run every other day at most, with no hard session. Wait until you sleep well and want to run again before taking one on.",
  },
  {
    id: "ultra-1", weeks: [3], fromDay: 8, toDay: 10,
    text: "Après un ultra, une fatigue qui va et vient est normale. Continue à dormir plus et à marcher, le premier footing n'est pas pressé.",
    textEn: "After an ultra, tiredness that comes and goes is normal. Keep sleeping more and walking, there is no hurry for the first run.",
  },
  {
    id: "ultra-2", weeks: [3], fromDay: 11, toDay: 14,
    text: "Les premiers footings sont courts et lents, sur du plat si possible. Si les jambes sont lourdes dès le départ, rentre en marchant.",
    textEn: "The first runs are short and slow, on flat ground if you can. If your legs are heavy from the start, walk home.",
  },
  {
    id: "ultra-3", weeks: [3], fromDay: 15, toDay: 17,
    text: "Garde un jour sans courir entre deux footings. Les chevilles et les genoux récupèrent plus lentement que le souffle.",
    textEn: "Keep a day without running between two runs. Ankles and knees recover more slowly than your breathing.",
  },
  {
    id: "ultra-4", weeks: [3], fromDay: 18, toDay: 21,
    text: "Tu peux allonger un peu si tout va bien, sans montée raide ni séance dure. Attends de bien dormir et d'avoir de nouveau envie de courir avant d'en reprendre une.",
    textEn: "You can go a little longer if all is well, with no steep climb and no hard session. Wait until you sleep well and want to run again before taking one on.",
  },
];

/** A localised pain replaces the advice of the day. */
export const painAdvice = [
  {
    id: "pain-rest",
    text: "Ne cours pas tant que la douleur est là, même un peu. Le vélo tranquille ou la piscine gardent la forme, à condition de ne pas la réveiller.",
    textEn: "Do not run while the pain is there, even a little. Easy cycling or the pool keep you fit, as long as they do not wake it up.",
  },
  {
    id: "pain-gone",
    text: "Elle est passée quand tu marches, montes un escalier et sautilles sur place sans la sentir, deux jours de suite.",
    textEn: "It is gone when you can walk, climb stairs and hop on the spot without feeling it, two days in a row.",
  },
];

export const doctorAdvice = {
  id: "doctor",
  text: "Prends rendez-vous si tu as mal en appuyant sur un point précis de l'os, si tu boites, si ça gonfle, si la douleur te réveille la nuit ou si elle n'a pas nettement diminué en une semaine.",
  textEn: "Book an appointment if pressing one precise spot on the bone hurts, if you limp, if it swells, if the pain wakes you at night or if it has not clearly eased within a week.",
};

export const emergencyAdvice = {
  id: "emergency",
  text: "Appelle les urgences sans attendre si tu as mal dans la poitrine, du mal à respirer ou des urines très foncées.",
  textEn: "Call emergency services right away for chest pain, trouble breathing or very dark urine.",
};

/** Under the advice of the day, whatever the day. */
export const stopAdvice = {
  id: "stop",
  text: "Si une douleur précise apparaît ou revient pendant que tu cours, arrête-toi, rentre en marchant et dis-le dans le bilan.",
  textEn: "If a precise pain appears or comes back while you run, stop, walk home and say so in the debrief.",
};

/** The first days are counted from the race: once past, they are not repeated. */
const FIRST_DAYS: ReadonlySet<string> = new Set(["short-1", "short-2", "long-1", "long-2"]);

/**
 * The advice of one week, `index` 0 for the week after the race week and -1 for
 * the days of the race week that follow the race. `gap` is the number of those
 * days: 0 after a Sunday race. The later advice follows the recovery weeks,
 * like the sessions; `fromDay` and `toDay` come back as days after the race.
 */
export function adviceOfWeek(recoveryWeeks: number, index: number, gap = 0) {
  const list = recoveryAdvice.filter((a) => a.weeks.includes(recoveryWeeks));
  const out: { advice: RecoveryAdvice; fromDay: number; toDay: number }[] = [];
  const first = index < 0 ? 1 : gap + index * 7 + 1;
  const last = index < 0 ? gap : first + 6;
  for (let day = first; day <= last; day++) {
    const planned = index < 0 ? day : day - gap;
    let i = list.findIndex((a) => planned >= a.fromDay && planned <= a.toDay);
    while (list[i] && FIRST_DAYS.has(list[i].id) && day > list[i].toDay) i++;
    const advice = list[i];
    if (!advice) continue;
    const open = out.at(-1);
    if (open?.advice === advice) open.toDay = day;
    else out.push({ advice, fromDay: day, toDay: day });
  }
  return out;
}

/** The sport to say before the name of a session: a "Recovery ride" alone reads as a run. */
export function withSport(
  name: string,
  discipline: string | undefined,
  t: (key: string) => string,
): string {
  if (discipline !== "cycling" && discipline !== "swimming") return name;
  const sport = t(`plan:crossTraining.${discipline}`);
  return name.toLowerCase().includes(sport.toLowerCase()) ? name : `${sport}, ${name}`;
}

registerCollection("race-recovery", [...recoveryAdvice, ...painAdvice, doctorAdvice, emergencyAdvice, stopAdvice]);
