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
import { OPENING } from "../../opening";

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

    /* L'ouverture (src/opening.ts) : au moins une foulée ENTIÈRE avant le saut
       (sinon la figure serait coupée en plein pas), puis l'accroupi, le vol et
       le gonflement du point, 1,74 s en tout quand l'app est prête à temps.
       Le saut part d'un pied posé : les images 1 et 5, toutes les 320 ms. */
    // un groupe d'image contient des <g> (les chaussures) : il finit avant le suivant
    const frame = (i: number) =>
      html.match(new RegExp(`<g class="rc-f rc-f--${i}">([\\s\\S]*?)</g>(?=\\s*(?:<g class="rc-f|</svg>))`))![1];
    const run = OPENING.run;
    expect(run % dur, "la course doit couvrir des foulées entières").toBe(0);
    expect(run).toBeGreaterThanOrEqual(dur);
    expect(OPENING.run + OPENING.crouch + OPENING.fly + OPENING.pop).toBe(1740);
    expect(read("src/opening.ts")).toContain(`STRIKE_EVERY = ${dur / 2};`);
    for (const strike of [1, 5]) {
      const g = frame(strike);
      expect(g, `image ${strike} : un pied posé, donc pas d'ombre`).not.toContain('ry="6"');
    }

    /* La pose en vol reprend l'image 4 (en l'air) : même corps, même couleur
       décalée. Le corps en couleur seule est ce qui atterrit. */
    const four = frame(4);
    const air = html.match(/<svg class="shell-air"[^>]*>([\s\S]*?)<\/svg>/)![1];
    const body = html.match(/<svg class="shell-body"[^>]*>([\s\S]*?)<\/svg>/)![1];
    const colour = four.match(/<path d="[^"]+" fill="var\(--accent,#E8452A\)" transform="[^"]+"\/>/)![0];
    expect(air).toContain(colour);
    expect(body).toBe(colour);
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
