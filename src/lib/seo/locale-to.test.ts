import { expect, test } from "bun:test";
import { localeTo } from "./locale-to";
test("localized links retain query and hash; boolean callers remain supported", () => {
  expect(localeTo("/x?a=1#part", "en")).toEqual({ pathname: "/x", search: "?a=1&lang=en", hash: "#part" });
  expect(localeTo("/x?lang=fr", "en")).toEqual({ pathname: "/x", search: "?lang=en" });
  expect(localeTo("/x?lang=en", "en")).toBe("/x?lang=en");
  expect(localeTo("/x", true)).toEqual({ pathname: "/x", search: "?lang=en" });
  expect(localeTo("/x#part", false)).toBe("/x#part");
  expect(localeTo("/x", "fr")).toBe("/x");
});
