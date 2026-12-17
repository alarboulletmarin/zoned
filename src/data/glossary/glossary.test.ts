import { expect, test } from "bun:test";
import { loadAllTerms } from "./index";

test("glossary terms have unique French and English names", async () => {
  const terms = await loadAllTerms();
  for (const field of ["term", "termEn"] as const) {
    const names = terms.map((term) => term[field].toLocaleLowerCase());
    expect(new Set(names).size).toBe(terms.length);
  }
});

test("merged lactate threshold references use the retained id", async () => {
  const terms = await loadAllTerms();
  expect(terms.some((term) => term.id === "seuil-lactique")).toBe(true);
  expect(terms.some((term) => term.id === "lactate-threshold")).toBe(false);
  for (const term of terms) {
    expect(term.relatedTerms ?? []).not.toContain("lactate-threshold");
    expect(term.relatedTerms ?? []).not.toContain(term.id);
  }
});
