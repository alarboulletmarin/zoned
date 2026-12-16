/**
 * Les cadres des dessins sont recopiés en dur à quelques endroits du code. Ce
 * test dit la vérité sur chacun : si un SVG est régénéré (scripts/doodles/
 * write.mjs), la constante doit suivre.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../../..");
const viewBox = (name: string) => {
  const s = readFileSync(join(ROOT, "src/assets/doodles", `${name}.svg`), "utf8");
  return s.match(/viewBox="([^"]+)"/)![1].split(" ").map(Number) as [number, number, number, number];
};
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("les cadres recopiés suivent les fichiers SVG", () => {
  /* La frise des phases de PlanViewPage portait sept poses (POSES), leurs
     rapports d'aspect recopiés et gardés ici. Elle a quitté la page d'un plan
     en novembre 2026 : les phases se lisent dans la feuille Le plan, sur
     PlanTimeline, sans figure. Plus rien à garder. */

  /* La planche des zones : un cadre commun aux six, donc une seule échelle et
     des cases égales dont aucune figure ne peut sortir. */
  const zones = [1, 2, 3, 4, 5, 6].map((n) => `zone-${n}`);

  test("zones : un cadre commun aux six", () => {
    const first = viewBox("zone-1");
    for (const name of zones) expect(viewBox(name)).toEqual(first);
  });

  /* Plancher de 96px de haut (règle 6 de INTEGRATION.md), mesuré sur la vraie
     colonne : .zn-calc plafonne à 640px, donc à 1024px de fenêtre la planche y
     mesure 640px et pas 696. Les seuils sont ceux du conteneur : six cases dès
     688px, trois dès 340px, deux en dessous. */
  test("zones : les cases tiennent dans la colonne sans descendre sous 96px de haut", () => {
    const [, , w, h] = viewBox("zone-1");
    const css = read("src/styles/components/zone-figures.css");
    const calc = Number(read("src/styles/components/calc.css").match(/\.zn-calc \{[^}]*?max-inline-size:\s*(\d+)px/s)?.[1] ?? 640);
    expect(calc).toBe(640);
    expect(css).toContain("container-type: inline-size;");
    expect(css).toContain("grid-template-columns: repeat(6, minmax(0, 1fr));");
    expect(css).toContain("grid-template-columns: repeat(3, minmax(0, 1fr));");
    expect(css).toContain("grid-template-columns: repeat(2, minmax(0, 1fr));");
    expect(css).toContain("@container (max-width: 687px)");
    expect(css).toContain("@container (max-width: 339px)");
    expect(css).toMatch(/\.zn-zfig__art \{\s*inline-size: 100%;/);
    const GAP = 8; // --sp-4
    // Largeurs de colonne les plus étroites de chaque régime, plus la vraie : 640.
    for (const [column, n] of [[688, 6], [687, 3], [calc, 3], [340, 3], [339, 2], [224, 2]]) {
      expect((((column - (n - 1) * GAP) / n) * h) / w).toBeGreaterThanOrEqual(96);
    }
  });

  /* Le duo était inliné ici lui aussi, et ce test le gardait. Il a quitté la
     coquille le 9 septembre 2026 : une figure par écran, et un dessin remplace
     au lieu de s'ajouter. Il reste dans le hero, le menu mobile, la feuille de
     partage et l'image Open Graph, mais plus dans index.html, donc plus rien
     à garder ici. */

  /* Le cycle de foulée est inliné dans la coquille comme le duo, et il porte
     en plus une CADENCE, recopiée elle aussi. Trois endroits doivent
     s'accorder : le SVG (combien d'images), le CSS inline de index.html et
     src/styles/components/run-cycle.css (leurs délais et leur palier). Une
     image ajoutée au générateur sans toucher aux deux CSS ferait sauter une
     pose sur six, en silence. */
  test("index.html : le cycle inliné est le fichier, cadence comprise", () => {
    const html = read("index.html");
    const svg = read("src/assets/doodles/run-cycle.svg");
    const css = read("src/styles/components/run-cycle.css");
    const [x, y, w, h] = viewBox("run-cycle");

    expect(html).toContain(`viewBox="${x} ${y} ${w} ${h}"`);
    expect(html).toContain(`aspect-ratio: ${w} / ${h};`);
    for (const d of [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1])) expect(html).toContain(d);

    const n = [...svg.matchAll(/class="rc-f rc-f--(\d+)"/g)].length;
    expect(n).toBeGreaterThanOrEqual(4);
    for (let i = 1; i <= n; i++) {
      expect(html, `index.html manque .rc-f--${i}`).toContain(`.rc-f--${i} {`);
      expect(css, `run-cycle.css manque .rc-f--${i}`).toContain(`.rc-f--${i} {`);
    }
    expect([...css.matchAll(/\.rc-f--(\d+) \{ animation-delay/g)].length).toBe(n);

    const num = (src: string, k: string) => Number(src.match(new RegExp(`--rc-${k}:\\s*(\\d+)ms`))![1]);
    const [step, dur] = [num(html, "step"), num(html, "dur")];
    expect(dur).toBe(step * n);
    expect(num(css, "step")).toBe(step);
    expect(num(css, "dur")).toBe(dur);
    // la fenêtre visible vaut exactement une image du cycle
    const stop = Number(html.match(/(\d+\.\d+)%,\s*100% \{ opacity: 0/)![1]);
    expect(Math.abs(stop - 100 / n)).toBeLessThan(0.02);

    /* Et la retenue de la coquille = l'ouverture entière : --rc-start, un nombre
       ENTIER de foulées (--op-run, sinon la figure serait coupée en plein pas),
       le vol du disque (--op-fly) et le pop du point (--op-pop). L'atterrissage
       tombe donc à la fin de la retenue, et la coquille ne part jamais avant. Le
       nombre de foulées, lui, est libre, c'est le réglage du propriétaire. */
    const start = num(html, "start");
    const op = (k: string) => Number(html.match(new RegExp(`--op-${k}:\\s*(\\d+)ms`))![1]);
    const [run, fly, pop] = [op("run"), op("fly"), op("pop")];
    const hold = Number(read("src/main.tsx").match(/SHELL_HOLD_MS = (\d+)/)![1]);
    expect(run % dur, "la course doit couvrir des foulées entières").toBe(0);
    expect(run).toBeGreaterThanOrEqual(dur);
    expect(hold, "retenue = départ + foulées + vol + pop").toBe(start + run + fly + pop);
    // les délais de la coquille s'enchaînent sur ces trois variables
    expect(html).toContain("animation: op-fly var(--op-fly) linear var(--op-run) both;");
    expect(html).toContain("calc(var(--op-run) + var(--op-fly))");
    expect(html).toContain("op-dot-pop var(--op-pop)");
  });

  /* Règle 3 : le vermillon touche le sol. La semelle est vermillon en appui,
     papier en l'air, et l'ombre n'existe que si les deux pieds ont décollé. */
  test("run-cycle : semelles vermillon en appui, ombre seulement en l'air, image 1 posée", () => {
    const svg = read("src/assets/doodles/run-cycle.svg");
    expect(svg).not.toContain("<style");
    const groups = [...svg.matchAll(/<g class="rc-f rc-f--\d+">([\s\S]*?)<\/g>(?=\s*(?:<g class="rc-f|<\/svg>))/g)].map((m) => m[1]);
    expect(groups.length).toBe(8);
    const soles = (g: string) => g.match(/fill="var\(--accent,#E8452A\)" stroke=/g)?.length ?? 0;
    const shadow = (g: string) => /<ellipse[^>]*ry="6" fill="currentColor"/.test(g);
    for (const g of groups) {
      if (shadow(g)) expect(soles(g), "image en l'air : aucune semelle vermillon").toBe(0);
      else expect(soles(g), "image posée : au moins une semelle vermillon").toBeGreaterThan(0);
    }
    expect(groups.some(shadow), "le cycle décolle").toBe(true);
    expect(shadow(groups[0]), "l'image 1 est un contact").toBe(false);
  });
});
