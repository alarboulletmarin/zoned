import { expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";
import { readSiteStats } from "./site-stats";

// Headline counts written by hand drift each time the catalogue grows: the
// home page and the comparison table said 262 sessions and 10 calculators
// while the app shipped 274 and 6. Each one is held to the data here.
const ROOT = join(import.meta.dirname, "..");
const read = (file: string) => readFileSync(join(ROOT, file), "utf-8");
const numbers = (text: string, re: RegExp) => [...text.matchAll(re)].map((m) => Number(m[1]));

test("hand-written catalogue counts match the data", () => {
  const { workouts, plans, calculators } = readSiteStats();
  const checks: [string, RegExp, number][] = [
    ["index.html", /(\d+) séances structurées/g, workouts],
    ["index.html", /(\d+) plans d'entraînement/g, plans],
    ["index.html", /(\d+) calculateurs/g, calculators],
    ["src/pages/HomePage.tsx", /"(\d+) science-based workouts/g, workouts],
    ["src/data/competitors.ts", /"(\d+) (?:séances|workouts)"/g, workouts],
    ["src/data/competitors.ts", /"(\d+) (?:calculateurs|calculators)"/g, calculators],
    ["README.md", /\*\*(\d+) sessions, each explained/g, workouts],
    ["README.md", /one of (\d+) ready-made plans/g, plans],
  ];
  for (const [file, re, expected] of checks) {
    const found = numbers(read(file), re);
    expect(found.length, `${file} ${re}`).toBeGreaterThan(0);
    for (const n of found) expect(n, `${file} ${re}`).toBe(expected);
  }
});
