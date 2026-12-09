import { describe, expect, test } from "bun:test";
import { groupChanges, newerReleases } from "./pendingUpdate";

const release = (version: string) => ({ version, date: "2026-12-09", changes: {} });

describe("newerReleases", () => {
  test("keeps only versions above the running one, newest first", () => {
    const list = [release("1.5.3"), release("1.6.0"), release("1.5.10"), release("1.4.9")];
    expect(newerReleases(list, "1.5.3").map((r) => r.version)).toEqual(["1.6.0", "1.5.10"]);
  });

  test("nothing newer, an empty or malformed file", () => {
    expect(newerReleases([release("1.5.3")], "1.5.3")).toEqual([]);
    expect(newerReleases([], "1.5.3")).toEqual([]);
    expect(newerReleases({ version: "2.0.0" }, "1.5.3")).toEqual([]);
    expect(newerReleases([null, { version: "2.0.0" }, release("2.0.0")], "1.5.3")).toEqual([release("2.0.0")]);
  });
});

describe("groupChanges", () => {
  const item = (text: string) => ({ text, textEn: text });

  test("performance joins changed, in New, Improved, Fixed order", () => {
    const groups = groupChanges({
      fixed: [item("f")],
      performance: [item("p")],
      changed: [item("c")],
      added: [item("a")],
    });
    expect(groups.map(([g, items]) => [g, items.map((i) => i.text)])).toEqual([
      ["added", ["a"]],
      ["changed", ["c", "p"]],
      ["fixed", ["f"]],
    ]);
  });

  test("empty groups are left out", () => {
    expect(groupChanges({ fixed: [item("f")], added: [] })).toEqual([["fixed", [item("f")]]]);
    expect(groupChanges({})).toEqual([]);
  });
});
