/**
 * Les douze scènes animées (scripts/doodles/motion.mjs) : une par pose, entre
 * 1 et 3 s, dans le cadre de la pose fixe, et chaque image se dessine.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { motion } from "../../../scripts/doodles/motion.mjs";

const ROOT = join(import.meta.dir, "../../..");
const still = (name: string) => readFileSync(join(ROOT, "src/assets/doodles", `${name}.svg`), "utf8");
const SCENES = ["finish", "sleep", "wonder", "drink", "plank", "lift", "stretch", "trail", "hill", "point", "duo", "lost"];

describe("les scènes animées du Point", () => {
  test("une animation par scène, et rien d'autre", () => {
    expect(Object.keys(motion).sort()).toEqual([...SCENES].sort());
  });

  for (const name of SCENES) {
    test(`${name} dure de 1 à 3 s, dans le cadre de sa pose, et chaque image se dessine`, () => {
      const scene = motion[name];
      expect(scene.duration).toBeGreaterThanOrEqual(1);
      expect(scene.duration).toBeLessThanOrEqual(3);
      expect(still(name)).toContain(`viewBox="${scene.viewBox}"`);
      for (let t = 0; t <= scene.duration; t += 1 / 30) {
        const frame = scene.draw(t);
        expect(frame).toStartWith("<");
        expect(frame).not.toMatch(/NaN|undefined|Infinity/);
      }
    });
  }
});
