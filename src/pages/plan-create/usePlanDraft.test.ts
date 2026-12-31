import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { readTabForm } from "./usePlanDraft";

const KEY = "zoned:plan-tab";
const original = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
let stored: Record<string, string>;

const put = (over: object) => {
  stored[KEY] = JSON.stringify({ version: 3, ts: Date.now(), step: "you", form: { vma: "14" }, ...over });
};

describe("readTabForm", () => {
  beforeEach(() => {
    stored = {};
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      value: { getItem: (key: string) => stored[key] ?? null },
    });
  });
  afterEach(() => {
    if (original) Object.defineProperty(globalThis, "sessionStorage", original);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
  });

  test("rend les réponses de l'onglet", () => {
    put({});
    expect(readTabForm<{ vma: string }>()).toEqual({ vma: "14" });
  });

  test("rien, illisible, d'une autre version ou abandonné : on repart de zéro", () => {
    expect(readTabForm()).toBeNull();
    stored[KEY] = "{";
    expect(readTabForm()).toBeNull();
    put({ version: 2 });
    expect(readTabForm()).toBeNull();
    put({ ts: Date.now() - 31 * 24 * 60 * 60 * 1000 });
    expect(readTabForm()).toBeNull();
  });
});
