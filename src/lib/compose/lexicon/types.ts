/**
 * Les mots qu'une langue emploie pour décrire une séance, sans la grammaire,
 * qui est dans `phrase.ts` et vaut pour toutes. Écrire les mots comme on les
 * écrit : accents, majuscules et apostrophes sont retirés à la lecture. Un mot
 * de plusieurs termes s'écrit avec une espace. Chaque forme se donne en entier
 * (pluriel, féminin, déclinaison) : rien n'est deviné.
 *
 * Les notations communes (`10x400`, `3'30`, `Z4`, `4:00/km`, `95%`, `min`,
 * `s`, `h`, `km`, `m`) sont dans la grammaire et n'ont pas à figurer ici.
 */
export interface Lexicon {
  /** Toutes les façons d'écrire en lettres un nombre de 0 à 999. */
  spell: (n: number) => string[];
  /** Mille, seul puis en suffixe : `mille`, `deux mille`. `glue` colle les mots (allemand). */
  thousand: { word: string; one: string[]; glue: string };
  /** Les nombres en lettres qui sont aussi un article : seuls, sans unité, ils ne comptent rien. */
  article: string[];
  /** Des durées toutes faites, en secondes : `demi-heure`. */
  durations: Record<string, number>;
  /** Derrière une unité, la moitié de cette unité : `et demie`. */
  half: string[];
  hour: string[];
  minute: string[];
  second: string[];
  kilometre: string[];
  metre: string[];
  /** 1 609 m, pour les langues où l'on court en miles. */
  mile?: string[];
  /** Entre un nombre et ce qu'il répète : `10 fois 400 m`. */
  times: string[];
  zone: string[];
  /** Les intensités par zone. */
  zones: Record<1 | 2 | 3 | 4 | 5 | 6, string[]>;
  warmup: string[];
  cooldown: string[];
  rec: string[];
  /** Une étape qui dure jusqu'au bouton Lap. */
  lap: string[];
  strides: string[];
  /** Ce qui se compte sans dire fois : `5 lignes droites`, `8 côtes`. Des noms, jamais un complément. */
  countable: string[];
  drills: string[];
  hill: string[];
  walk: string[];
  /** Les mots d'allure, devant ou derrière une course : `allure 10 km`, `10 km pace`. */
  race: string[];
  halfMarathon: string[];
  marathon: string[];
  percent: string[];
  /** Entre un pourcentage et la VMA : `95 % de la VMA`. */
  percentOf: string[];
  vma: string[];
  /** Derrière une allure : `4:00 au kilo`. */
  perKm: string[];
  /** Devant une allure : `à 4:00`. */
  at: string[];
  /** Devant un temps à tenir sur la distance : `400 m en 1:30`. */
  within: string[];
  /** Entre les deux bornes d'une plage : `Z1 à Z2`. */
  to: string[];
  /** Ce qui relie une récupération à ce qui précède : `avec`, `de`. */
  link: string[];
  /** Ce qui sépare deux étapes. Le premier est celui que `words.ts` écrit : `puis`. */
  then: string[];
  /** Les mots connus qui ne changent rien. */
  filler: string[];
}
