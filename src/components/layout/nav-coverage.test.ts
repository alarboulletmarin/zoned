import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";

import {
  FOOTER_GROUPS,
  FOOTER_LEGAL_LINK,
  desktopNavigation,
  isNavActive,
  HOME_LINK_STATE,
  MENU_FOOT_LINKS,
  PRIMARY_NAV,
  TOOLS_NAV,
} from "./navigation";
import { COMMAND_SURFACES } from "@/data/command-surfaces";
import { zonesTerms } from "@/data/glossary/terms/zones";
import { getPrebuiltBySlug } from "@/data/prebuilt-plans";

/**
 * Le garde-fou de la relégation.
 *
 * La refonte fait passer la navigation de 5 portes et 28 entrées à 4 portes et
 * 14, et les ~35 destinations sorties gardent toutes leur route : elles restent
 * indexées, prérendues et partageables. Mais une page qui n'est plus dans la
 * nav ET pas dans le pied de page ET pas dans la palette est **supprimée sans
 * que personne ne l'ait décidé**, et rien, ni `tsc`, ni le build, ni le
 * sitemap, ne le dirait.
 *
 * Ce test lit les routes directement dans `App.tsx` par regex, la même
 * astuce que `scripts/generate-route-meta.ts`, et exige que chacune soit
 * joignable depuis au moins une des trois surfaces, ou nommée explicitement
 * dans la liste ci-dessous avec sa raison.
 */

const APP = readFileSync(join(import.meta.dirname, "../../App.tsx"), "utf8");

/** Les routes statiques déclarées dans le routeur, paramètres exclus. */
const STATIC_ROUTES = [...APP.matchAll(/path="(\/[^"]*)"/g)]
  .map((m) => m[1])
  .filter((p) => !p.includes(":") && !p.includes("*"));

/**
 * Ce qui n'a pas à être joignable depuis la navigation, et pourquoi.
 * Toute nouvelle entrée ici doit porter sa justification.
 */
const NOT_A_DESTINATION: Record<string, string> = {
  "/workout/shared": "atterrissage d'un lien partagé",
  "/weeks/shared": "atterrissage d'un lien partagé",
  "/plan/shared": "atterrissage d'un lien partagé",
  "/plan/import": "atterrissage d'un lien écrit par un assistant IA",
  "/race-simulator/shared": "atterrissage d'un lien partagé",
  "/library/weekly": "redirection historique vers /weeks",
  "/quiz": "redirection historique vers /library/draw",
  "/plan/new/mode": "redirection historique vers /plan/new",
  "/plan/new/assisted": "redirection historique vers /plan/new",
  "/plan/new/free": "étape interne du parcours, atteinte depuis /plan/new",
  "/calculators/convertisseur": "redirection vers /calculators/allures (outils fusionnés)",
  "/calculators/equivalence": "redirection vers /calculators/vma (outils fusionnés)",
  "/calculators/age-graded": "redirection historique vers /calculators/vma",
  "/guides/nutrition": "redirection vers /nutrition (trois versions fusionnées)",
  "/learn/nutrition": "redirection vers /nutrition (trois versions fusionnées)",
  "/my-zones": "redirection vers /calculators/zones (outils fusionnés)",
};

function reachableFromNav(): Set<string> {
  const out = new Set<string>();
  // Les portes et les outils : les deux listes du menu, et pour les portes
  // le menu déroulant du bureau et le rail de leur page d'accueil.
  for (const section of [...PRIMARY_NAV, ...TOOLS_NAV]) {
    out.add(section.to);
    for (const child of section.children ?? []) out.add(child.to);
  }
  for (const link of MENU_FOOT_LINKS) out.add(link.to);
  return out;
}

function reachableFromFooter(): Set<string> {
  const out = new Set<string>([FOOTER_LEGAL_LINK.to]);
  for (const group of FOOTER_GROUPS) {
    for (const link of group.links) if (link.to) out.add(link.to);
  }
  return out;
}

function reachableFromPalette(): Set<string> {
  return new Set(COMMAND_SURFACES.map((s) => s.url));
}

/** A palette entry may also open one piece of content, as long as it exists. */
function contentExists(to: string): boolean {
  const [, plan] = to.match(/^\/plan\/prebuilt\/(.+)$/) ?? [];
  if (plan) return !!getPrebuiltBySlug(plan);
  const [, term] = to.match(/^\/glossary\/(.+)$/) ?? [];
  return zonesTerms.some((t) => t.id === term);
}

describe("les routes du routeur", () => {
  test("le test lit bien App.tsx", () => {
    // Si la regex cesse de trouver les routes, tous les tests ci-dessous
    // passeraient pour de mauvaises raisons.
    expect(STATIC_ROUTES.length).toBeGreaterThan(40);
    expect(STATIC_ROUTES).toContain("/library");
    expect(STATIC_ROUTES).toContain("/calculators");
  });

  test("chaque route statique est joignable, ou explicitement écartée", () => {
    const reachable = new Set([
      ...reachableFromNav(),
      ...reachableFromFooter(),
      ...reachableFromPalette(),
    ]);

    const orphans = STATIC_ROUTES.filter(
      (route) => !reachable.has(route) && !(route in NOT_A_DESTINATION),
    );

    expect(orphans).toEqual([]);
  });

  test("aucune surface ne pointe une route qui n'existe pas", () => {
    const declared = new Set(STATIC_ROUTES);
    const dangling = [
      ...reachableFromNav(),
      ...reachableFromFooter(),
      ...reachableFromPalette(),
    ].filter((to) => !declared.has(to) && !contentExists(to));

    expect(dangling).toEqual([]);
  });

  test("la liste des écartées ne contient rien de périmé", () => {
    const declared = new Set(STATIC_ROUTES);
    for (const route of Object.keys(NOT_A_DESTINATION)) {
      expect(declared.has(route)).toBe(true);
    }
  });
});

describe("la navigation elle-même", () => {
  test("cinq portes, et pas une de plus", () => {
    // Le but du chantier est lisible ici : cinq portes et 28 entrées, c'était
    // 28 décisions avant la première séance. Cinq portes à nouveau depuis le
    // 18 septembre 2026, mais 18 entrées : Mes semaines est sortie de Mon
    // plan, où la personne sans plan ne la trouvait pas.
    expect(PRIMARY_NAV).toHaveLength(5);
    // L'ordre raconte le produit : ce que je fais aujourd'hui, ce que j'ai
    // prévu, ce que je peux faire, ce que j'ai mesuré. Le plan est passé
    // devant les séances le 18 septembre 2026.
    expect(PRIMARY_NAV.map((s) => s.id)).toEqual(["today", "plan", "weeks", "sessions", "numbers"]);
  });

  test("le menu mobile tient en dix lignes", () => {
    // Cinq portes, les outils, trois liens de service : c'est ce qui
    // remplace un panneau de trente-cinq lignes dépliables. La onzième ligne
    // est le retour du plan de site, et elle se refuse ici.
    const lines = PRIMARY_NAV.length + TOOLS_NAV.length + MENU_FOOT_LINKS.length;
    expect(lines).toBeLessThanOrEqual(10);
  });

  test("chaque outil est un module que les réglages peuvent masquer", () => {
    // Masquer retire de la navigation, promettent les réglages : un outil
    // sans module serait une ligne que rien ne peut retirer.
    for (const tool of TOOLS_NAV) expect(tool.module).toBeDefined();
  });

  test("le nombre d'entrées reste sous le seuil qu'on s'est donné", () => {
    const entries = PRIMARY_NAV.reduce(
      (n, s) => n + 1 + (s.children?.length ?? 0),
      0,
    );
    expect(entries).toBeLessThanOrEqual(18);
  });

  test("les deux gestes courts sont dans la nav, pas au fond d'un menu", () => {
    const all = reachableFromNav();
    expect(all.has("/library/draw")).toBe(true);
    expect(all.has("/weeks")).toBe(true);
  });

  test("le cockpit est la première porte", () => {
    expect(PRIMARY_NAV[0].to).toBe("/today");
  });

  test("l'accueil est dans le menu, et son lien demande la landing", () => {
    // Depuis que la racine mène au cockpit dès qu'un plan est en cours, un
    // lien nu vers `/` n'atteint plus la landing. Le menu en a une ligne,
    // et elle porte l'état que `RootPage` lit avant de rediriger.
    const home = MENU_FOOT_LINKS.find((link) => link.to === "/");
    expect(home).toBeDefined();
    expect(home?.state).toEqual(HOME_LINK_STATE);
    expect(HOME_LINK_STATE.landing).toBe(true);
  });

  test("aucune entrée n'est répétée dans deux portes", () => {
    const seen = new Map<string, string>();
    for (const section of [...PRIMARY_NAV, ...TOOLS_NAV]) {
      for (const child of section.children ?? []) {
        const previous = seen.get(child.to);
        expect(previous, `${child.to} est déjà sous ${previous}`).toBeUndefined();
        seen.set(child.to, section.id);
      }
    }
  });
});


describe("desktop navigation", () => {
  test("understand keeps every child in its two menu groups", () => {
    const { understand } = desktopNavigation([]);
    expect(understand).toBeDefined();
    const paths = understand!.groups!.flatMap((group) => group.paths);
    expect(paths).toHaveLength(6);
    expect(new Set(paths).size).toBe(6);
    expect([...paths].sort()).toEqual(TOOLS_NAV.find((s) => s.id === "understand")!.children!.map((c) => c.to).sort());
  });

  test("race simulator follows prebuilt plans only on desktop", () => {
    const plan = desktopNavigation([]).primary.find((s) => s.id === "plan")!;
    expect(plan.children!.slice(-2).map((c) => c.to)).toEqual(["/plan/new/prebuilt", "/race-simulator"]);
    expect(plan.children!.at(-1)!.separator).toBe(true);
    expect(isNavActive("/race-simulator", plan)).toBe(true);
    expect(PRIMARY_NAV.find((s) => s.id === "plan")!.children!.some((c) => c.to === "/race-simulator")).toBe(false);
  });

  for (const disabled of [["learn"], ["raceSimulator"], ["learn", "raceSimulator"]] as const) {
    test(`hidden modules: ${disabled.join(", ")}`, () => {
      const nav = desktopNavigation(disabled);
      expect(!!nav.understand).toBe(!disabled.some((id) => id === "learn"));
      expect(nav.primary.find((s) => s.id === "plan")!.children!.some((c) => c.to === "/race-simulator")).toBe(!disabled.some((id) => id === "raceSimulator"));
    });
  }

  test("understand marks its own routes and nested pages active", () => {
    const section = desktopNavigation([]).understand!;
    for (const path of ["/learn", "/methodology", "/guides", "/nutrition", "/glossary"]) {
      expect(isNavActive(path, section)).toBe(true);
      expect(isNavActive(`${path}/example`, section)).toBe(true);
    }
    expect(isNavActive("/plans/methodology", section)).toBe(false);
    expect(isNavActive("/learning", section)).toBe(false);
  });
});
