import type { SupportedLanguage } from "@/i18n/languages";
import type { RacePace } from "@/types";

type Six = Record<1 | 2 | 3 | 4 | 5 | 6, string>;

/**
 * Les mots que le créateur ÉCRIT : la phrase, le libellé d'une étape et le nom
 * d'une séance. Tous les libellés d'une séance sont enregistrés dans toutes les
 * langues d'un coup, d'où une table chargée en entier ; les mots qu'il LIT sont
 * dans `lexicon/`, un fichier par langue, chargés selon la langue affichée.
 *
 * Tout ce que `phrase` écrit doit se relire avec le lexique de la même langue :
 * `phrase.test.ts` le vérifie sur le catalogue et sur des séances au hasard.
 */
export interface Words {
  phrase: {
    /** Le premier mot de `then` dans le lexique. */
    then: string;
    warmup: string;
    cooldown: string;
    /** Devant la taille : `récup 1 min`. */
    rec: string;
    /** Derrière la taille, une récupération hors des répétitions : `1 min récup`. */
    recAfter: string;
    walk: string;
    hill: string;
    lap: string;
    zones: Six;
    strides: string;
    drills: string;
    pace: (perKm: string) => string;
    vma: (percent: number) => string;
    race: (race: string) => string;
  };
  label: {
    zones: Six;
    rec: string;
    /** Sans zone : la personne court comme elle veut. */
    free: string;
    walk: string;
    hill: string;
    lap: string;
    pace: (perKm: string) => string;
    vma: (percent: number) => string;
    race: (race: string) => string;
  };
  races: Record<RacePace, string>;
  name: { rounds: (n: number) => string; easy: (size: string) => string };
}

export const WORDS: Record<SupportedLanguage, Words> = {
  fr: {
    phrase: {
      then: "puis", warmup: "échauffement", cooldown: "retour au calme", rec: "récup", recAfter: "récup", walk: "marche", hill: "en côte", lap: "libre",
      zones: { 1: "Z1", 2: "facile", 3: "tempo", 4: "seuil", 5: "vite", 6: "sprint" },
      strides: "lignes droites", drills: "gammes",
      pace: (p) => `à ${p}/km`, vma: (n) => `à ${n} % VMA`, race: (r) => `allure ${r}`,
    },
    label: {
      zones: { 1: "Très facile", 2: "Facile", 3: "Tempo", 4: "Seuil", 5: "Vite", 6: "Sprint" },
      rec: "Récupération", free: "Libre", walk: "Marche", hill: "en côte", lap: "jusqu’au bouton Lap",
      pace: (p) => `À ${p}/km`, vma: (n) => `À ${n} % de VMA`, race: (r) => `Allure ${r}`,
    },
    races: { "5k": "5 km", "10k": "10 km", half: "semi", marathon: "marathon" },
    name: { rounds: (n) => `${n} tours`, easy: (s) => `Footing ${s}` },
  },
  en: {
    phrase: {
      then: "then", warmup: "warm up", cooldown: "cool down", rec: "rest", recAfter: "rest", walk: "walk", hill: "uphill", lap: "lap",
      zones: { 1: "Z1", 2: "easy", 3: "tempo", 4: "threshold", 5: "fast", 6: "sprint" },
      strides: "strides", drills: "drills",
      pace: (p) => `at ${p}/km`, vma: (n) => `at ${n}% VMA`, race: (r) => `at ${r} pace`,
    },
    label: {
      zones: { 1: "Very easy", 2: "Easy", 3: "Tempo", 4: "Threshold", 5: "Fast", 6: "Sprint" },
      rec: "Recovery", free: "Free", walk: "Walk", hill: "uphill", lap: "until the lap button",
      pace: (p) => `At ${p}/km`, vma: (n) => `At ${n}% of VMA`, race: (r) => `${r.charAt(0).toUpperCase()}${r.slice(1)} pace`,
    },
    races: { "5k": "5 km", "10k": "10 km", half: "half marathon", marathon: "marathon" },
    name: { rounds: (n) => `${n} rounds`, easy: (s) => `Easy run ${s}` },
  },
  it: {
    phrase: {
      then: "poi", warmup: "riscaldamento", cooldown: "defaticamento", rec: "recupero", recAfter: "recupero", walk: "camminata", hill: "in salita", lap: "libero",
      zones: { 1: "Z1", 2: "facile", 3: "medio", 4: "soglia", 5: "veloce", 6: "sprint" },
      strides: "allunghi", drills: "andature",
      pace: (p) => `a ${p}/km`, vma: (n) => `al ${n}% VAM`, race: (r) => `ritmo ${r}`,
    },
    label: {
      zones: { 1: "Molto facile", 2: "Facile", 3: "Medio", 4: "Soglia", 5: "Veloce", 6: "Sprint" },
      rec: "Recupero", free: "Libero", walk: "Camminata", hill: "in salita", lap: "fino al tasto Lap",
      pace: (p) => `A ${p}/km`, vma: (n) => `Al ${n}% della VAM`, race: (r) => `Ritmo ${r}`,
    },
    races: { "5k": "5 km", "10k": "10 km", half: "mezza maratona", marathon: "maratona" },
    name: { rounds: (n) => `${n} giri`, easy: (s) => `Corsa facile ${s}` },
  },
  de: {
    phrase: {
      then: "dann", warmup: "Einlaufen", cooldown: "Auslaufen", rec: "Pause", recAfter: "Pause", walk: "Gehen", hill: "bergauf", lap: "Lap",
      zones: { 1: "Z1", 2: "locker", 3: "zügig", 4: "Schwelle", 5: "schnell", 6: "Sprint" },
      strides: "Steigerungen", drills: "Lauf-ABC",
      pace: (p) => `in ${p}/km`, vma: (n) => `bei ${n} % vVO2max`, race: (r) => `Renntempo ${r}`,
    },
    label: {
      zones: { 1: "Sehr locker", 2: "Locker", 3: "Zügig", 4: "Schwelle", 5: "Schnell", 6: "Sprint" },
      rec: "Erholung", free: "Frei", walk: "Gehen", hill: "bergauf", lap: "bis zur Lap-Taste",
      pace: (p) => `In ${p}/km`, vma: (n) => `Bei ${n} % der vVO2max`, race: (r) => `Renntempo ${r}`,
    },
    races: { "5k": "5 km", "10k": "10 km", half: "Halbmarathon", marathon: "Marathon" },
    name: { rounds: (n) => `${n} Runden`, easy: (s) => `Lockerer Lauf ${s}` },
  },
  es: {
    phrase: {
      then: "luego", warmup: "calentamiento", cooldown: "vuelta a la calma", rec: "recuperación", recAfter: "recuperación", walk: "caminando", hill: "en cuesta", lap: "libre",
      zones: { 1: "Z1", 2: "suave", 3: "tempo", 4: "umbral", 5: "rápido", 6: "esprint" },
      strides: "progresivos", drills: "técnica",
      pace: (p) => `a ${p}/km`, vma: (n) => `al ${n} % VAM`, race: (r) => `ritmo ${r}`,
    },
    label: {
      zones: { 1: "Muy suave", 2: "Suave", 3: "Tempo", 4: "Umbral", 5: "Rápido", 6: "Esprint" },
      rec: "Recuperación", free: "Libre", walk: "Caminando", hill: "en cuesta", lap: "hasta el botón Lap",
      pace: (p) => `A ${p}/km`, vma: (n) => `Al ${n} % de la VAM`, race: (r) => `Ritmo ${r}`,
    },
    races: { "5k": "5 km", "10k": "10 km", half: "media maratón", marathon: "maratón" },
    name: { rounds: (n) => `${n} vueltas`, easy: (s) => `Rodaje suave ${s}` },
  },
};
