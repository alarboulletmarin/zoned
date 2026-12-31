import { size, type Item, type Loop, type Step } from "./phrase";

/** Un chemin : 2, 2.b.0 (dans la boucle), 2.r.0 (entre ses tours). */
export interface Spot { node: Item; list: Item[]; index: number; parent: Loop | null; base: string; between: boolean }

export function spotAt(tree: Item[], path: string | null): Spot | null {
  if (path === null) return null;
  const p = path.split(".");
  let list = tree;
  let parent: Loop | null = null;
  let node: Item | undefined = tree[+p[0]];
  for (let j = 1; node && j < p.length; j += 2) {
    if (node.k !== "r") return null;
    parent = node;
    list = (p[j] === "r" ? node.r : node.b) ?? [];
    node = list[+p[j + 1]];
  }
  return node ? { node, list, index: +p[p.length - 1], parent, base: path.replace(/\d+$/, ""), between: p[p.length - 2] === "r" } : null;
}

export const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const isUnder = (path: string, id: string) => path === id || path.startsWith(`${id}.`);

/** Le chemin de chaque étape, dans l'ordre où elle est courue. */
export function runOrder(tree: Item[]): string[] {
  const out: string[] = [];
  const walk = (list: Item[], base: string) => list.forEach((x, i) => {
    const path = base + i;
    if (x.k === "s") {
      // Le profil saute une étape sans mesure (`flattenWorkoutSegments`).
      if (hasSize(x)) out.push(path);
      return;
    }
    for (let n = 0; n < x.n; n++) { walk(x.b, `${path}.b.`); if (x.r && n < x.n - 1) walk(x.r, `${path}.r.`); }
  });
  walk(tree, "");
  return out;
}
const hasSize = (s: Step) => s.q[0] !== "l" || s.src === undefined || (s.src.durationSec ?? 0) > 0;

/** Toutes les étapes de l'arbre, une seule fois chacune. */
export const leaves = (list: Item[]): Step[] => list.flatMap((x) => (x.k === "s" ? [x] : [...leaves(x.b), ...leaves(x.r ?? [])]));
export const hasPace = (list: Item[]) => leaves(list).some((s) => s.tg[0] === "p");
/** Remplace chaque allure imposée par sa part de VMA : le lien vaut alors pour tout le monde. */
export function paceToVma(list: Item[], vma: number): Item[] {
  const tree = copy(list);
  for (const s of leaves(tree)) if (s.tg[0] === "p") s.tg = ["v", Math.min(140, Math.max(40, Math.round((360000 / s.tg[1]) / vma)))];
  return tree;
}

export const easyMinute = (): Step => ({ k: "s", q: ["t", 60], tg: ["z", 1], rec: true, walk: false, hill: false, note: "" });

const isRest = (x: Item) => leaves([x]).every((s) => s.rec);
/** La récupération courue après CHAQUE répétition, la dernière comprise : ce qui ferme le corps de la boucle. */
export const closingRest = (x: Loop): Item[] => {
  if (x.r) return [];
  let from = x.b.length;
  while (from > 1 && isRest(x.b[from - 1])) from--;
  return x.b.slice(from);
};
/** Passer de entre les répétitions à après chaque répétition, et retour. */
export const toggleClosingRest = (x: Loop) => {
  const closing = closingRest(x);
  if (closing.length) x.r = x.b.splice(x.b.length - closing.length);
  else if (x.r) {
    leaves(x.r).forEach((s) => { s.rec = true; }); // une marche entre deux répétitions reste une récupération
    x.b.push(...x.r);
    x.r = null;
  }
};

/** Retire un bloc. Une boucle qui n'a plus de corps part avec lui ; sans récupération, elle reste. */
export function removeAt(tree: Item[], path: string): void {
  const s = spotAt(tree, path);
  if (!s) return;
  s.list.splice(s.index, 1);
  if (s.list.length || !s.parent) return;
  if (s.between) s.parent.r = null;
  else removeAt(tree, path.split(".").slice(0, -2).join("."));
}

// ── La phrase retapée, sans perdre ce qu'elle ne dit pas ──

const STEP_FIELDS = ["q", "tg", "rec", "walk", "hill", "note"] as const;

/** `was` relu de la phrase écrite pour `old`, `now` relu de la phrase modifiée : ce qui n'a pas changé vient de `old`. */
function mergeItem(old: Item, was: Item, now: Item): Item {
  if (old.k === "s" && was.k === "s" && now.k === "s") {
    const out: Step = { ...old };
    for (const f of STEP_FIELDS) if (!same(was[f], now[f])) (out as unknown as Record<string, unknown>)[f] = now[f];
    return out;
  }
  if (old.k === "r" && was.k === "r" && now.k === "r") {
    const r = merge(old.r ?? [], was.r ?? [], now.r ?? []);
    return { ...old, n: was.n === now.n ? old.n : now.n, b: merge(old.b, was.b, now.b), r: r.length ? r : null };
  }
  return now;
}

/** Ce que la phrase modifiée donne une fois posé sur la séance d'avant : les étapes intactes le restent entièrement. */
export function merge(old: Item[], was: Item[], now: Item[]): Item[] {
  if (old.length !== was.length) return now;
  const key = (list: Item[]) => list.map((x) => JSON.stringify(x));
  const [a, b] = [key(was), key(now)];
  // Plus longue suite commune, depuis la fin.
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) {
    common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
  }
  const out: Item[] = [];
  let gone: number[] = [];
  let fresh: number[] = [];
  const flush = () => { // entre deux étapes intactes, chaque nouvelle prend la suite de la première ancienne de même sorte
    for (const j of fresh) {
      const at = gone.findIndex((i) => was[i].k === now[j].k);
      out.push(at < 0 ? now[j] : mergeItem(old[gone[at]], was[gone[at]], now[j]));
      if (at >= 0) gone.splice(0, at + 1);
    }
    gone = [];
    fresh = [];
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { flush(); out.push(old[i]); i++; j++; }
    else if (j >= b.length || (i < a.length && common[i + 1][j] >= common[i][j + 1])) gone.push(i++);
    else fresh.push(j++);
  }
  flush();
  return out;
}

/** Durée d'un arbre en secondes, pour le nom automatique : l'allure de la personne n'y entre pas. */
export const seconds = (list: Item[], vma: number): number => list.reduce((sum, x) => sum + (x.k === "s"
  ? size(x, vma).t
  : x.n * seconds(x.b, vma) + (x.n - 1) * seconds(x.r ?? [], vma)), 0);
