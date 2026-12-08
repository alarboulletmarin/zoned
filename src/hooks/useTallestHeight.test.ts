import { describe, expect, test } from "bun:test";
import { keepTallest } from "./useTallestHeight";

/** A box whose height the test sets, and an observer the test fires. */
function rig() {
  const vars = new Map<string, string>();
  const box = {
    offsetHeight: 0,
    style: {
      setProperty: (k: string, v: string) => void vars.set(k, v),
      removeProperty: (k: string) => (vars.delete(k), ""),
    } as unknown as CSSStyleDeclaration,
  };
  let fire = () => {};
  let disconnected = false;
  class FakeObserver {
    constructor(cb: () => void) {
      fire = cb;
    }
    observe() {}
    unobserve() {}
    disconnect() {
      disconnected = true;
    }
  }
  const resize = (h: number) => {
    box.offsetHeight = h;
    fire();
  };
  return { box, vars, resize, Observer: FakeObserver as unknown as typeof ResizeObserver, disconnected: () => disconnected };
}

describe("keepTallest", () => {
  test("the three statuses of Close the session: the floor is the tallest", () => {
    const r = rig();
    keepTallest(r.box, r.Observer);
    r.resize(509); // Skipped
    expect(r.vars.get("--zn-tallest")).toBe("509px");
    r.resize(692); // Modified
    expect(r.vars.get("--zn-tallest")).toBe("692px");
    r.resize(605); // As planned, shorter: the floor stays
    expect(r.vars.get("--zn-tallest")).toBe("692px");
  });

  test("closing releases the floor and the observer", () => {
    const r = rig();
    const release = keepTallest(r.box, r.Observer);
    r.resize(400);
    release();
    expect(r.vars.has("--zn-tallest")).toBe(false);
    expect(r.disconnected()).toBe(true);
  });
});
