/**
 * Un clic sur le fond rend le focus au bouton d'ouverture (#267).
 *
 * La palette et la liste des langues démontent leur <dialog> dès `onDismiss` :
 * sans `preventDefault()`, l'action par défaut du mousedown reprend ensuite le
 * focus rendu par close() et le pose sur `body`.
 *
 * Le test lit la source, comme `week-session-sheet-focus.test.ts` : `bun test`
 * n'a pas de DOM, et un DOM simulé ne joue ni top layer ni retour du focus.
 */
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("le clic sur le fond annule le mousedown avant de fermer", () => {
  const src = readFileSync(join(import.meta.dir, "native-dialog.tsx"), "utf8");
  expect(src).toMatch(
    /if \(insidePanel\) return;[\s\S]*?event\.preventDefault\(\);[\s\S]*?dismiss\.current\(\)/,
  );
});
