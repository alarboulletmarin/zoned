import { describe, expect, test } from "bun:test";
import { flightOf, weekAt } from "./pointFlight";

const WIDTH = 1200;
const TOPS = [100, 120, 140, 90, 150, 170, 110, 180, 200, 210, 130, 40];
const STILL = { x: 0, y: 0 };

describe("the Point let go over the plan", () => {
  test("dropped, it falls on the bar below, and rests on its middle", () => {
    for (let week = 0; week < TOPS.length; week++) {
      const { path, week: landed } = flightOf({ x: week * 100 + 20, y: 260 }, STILL, WIDTH, TOPS);
      expect(landed).toBe(week);
      const end = path.at(-1)!;
      expect(end.x).toBeCloseTo(week * 100 + 50);
      expect(end.y).toBeCloseTo(TOPS[week]);
    }
  });

  test("thrown, it lands further on the side of the throw", () => {
    const from = { x: 550, y: 200 };
    const right = flightOf(from, { x: 900, y: 500 }, WIDTH, TOPS);
    const left = flightOf(from, { x: -900, y: 500 }, WIDTH, TOPS);
    expect(right.week).toBeGreaterThan(5);
    expect(left.week).toBeLessThan(5);
    expect(Math.max(...right.path.map((p) => p.y))).toBeGreaterThan(from.y);
    expect(right.path[0]).toEqual(from);
  });

  test("however hard, it stays over the plan and comes down in about a second", () => {
    for (const x of [-1e6, 1e6]) {
      for (const y of [-1e6, 1e6]) {
        for (const tops of [TOPS, [80], Array.from({ length: 52 }, () => 0)]) {
          const { path, week } = flightOf({ x: 600, y: 300 }, { x, y }, WIDTH, tops);
          expect(week).toBeWithin(0, tops.length);
          expect(path.every((p) => p.x >= 0 && p.x <= WIDTH)).toBe(true);
          expect(path.length).toBeLessThan(75);
        }
      }
    }
  });

  test("let go inside a bar, it takes that bar", () => {
    expect(flightOf({ x: 850, y: 10 }, STILL, WIDTH, TOPS).week).toBe(8);
  });

  test("the edges belong to the first and the last week", () => {
    expect([weekAt(-5, WIDTH, 12), weekAt(0, WIDTH, 12), weekAt(WIDTH, WIDTH, 12)]).toEqual([0, 0, 11]);
  });
});
