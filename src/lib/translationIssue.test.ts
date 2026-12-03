import { expect, test } from "bun:test";
import { createOverlayStore } from "@/i18n/overlay";
import { LANGUAGES } from "@/i18n/languages";
import { pickFieldFrom, pickLocaleFrom } from "./i18n-utils";
import { buildTranslationIssue, translationValue } from "./translationIssue";
import { buildGithubIssueUrl } from "./issueBuilder";
import { fallbackStore } from "@/components/domain/translate/store";

const registry = { ...LANGUAGES, it: { ...LANGUAGES.en, suffix: "It" } };

test("pickFieldFrom says which language answered", () => {
  const item = { name: "Nom", nameEn: "Name", nameIt: "Nome", description: "Desc", descriptionEn: "Description", tips: ["Un"] };
  expect(pickFieldFrom(item, "name", "it", registry)).toEqual({ value: "Nome", from: "it" });
  expect(pickFieldFrom(item, "description", "it", registry)).toEqual({ value: "Description", from: "en" });
  expect(pickFieldFrom(item, "tips", "it", registry)).toEqual({ value: ["Un"], from: "fr" });
  expect(pickFieldFrom(item, "missing", "it", registry)).toEqual({ value: undefined, from: undefined });
  expect(pickFieldFrom(null, "name", "it", registry)).toEqual({ value: undefined, from: undefined });
  expect(pickLocaleFrom({ fr: "Bonjour", en: "Hello" }, "it")).toEqual({ value: "Hello", from: "en" });
  expect(pickLocaleFrom({ fr: "Bonjour" }, "it")).toEqual({ value: "Bonjour", from: "fr" });
  expect(pickLocaleFrom(undefined, "it")).toEqual({ value: undefined, from: undefined });
});

test("locate finds nested steps and locale objects, including collections registered later", () => {
  const store = createOverlayStore({}, registry);
  const step = { description: "Footing", descriptionEn: "Jog" };
  const label = { fr: "Nom", en: "Name" };
  const workout = { id: "END-023", warmupTemplate: [step], label };
  store.registerCollection("workouts-endurance", [workout]);
  expect(store.locate(workout)).toEqual({ collection: "workouts-endurance", id: "END-023", path: "" });
  expect(store.locate(step)).toEqual({ collection: "workouts-endurance", id: "END-023", path: "warmupTemplate.0" });
  expect(store.locate(label)).toEqual({ collection: "workouts-endurance", id: "END-023", path: "label" });
  const term = { slug: "vma", short: { fr: "a", en: "b" } };
  store.registerCollection("glossary", [term], "slug");
  expect(store.locate(term.short)).toEqual({ collection: "glossary", id: "vma", path: "short" });
  expect(store.locate({})).toBeUndefined();
});

test("the issue names the overlay entry and keeps a list a list", () => {
  const source = { collection: "workouts-endurance", id: "END-023", path: "warmupTemplate.0.description" };
  const { title, body } = buildTranslationIssue({
    lang: "it", languageLabel: "Italiano", source, field: "Passage", pageUrl: "https://zoned.run/workout/END-023",
    fr: "Footing", en: "Jog", translation: "  Corsa lenta \n",
  });
  expect(title).toBe("[i18n] it · workouts-endurance · END-023 · warmupTemplate.0.description");
  expect(body).toContain("src/data/i18n/it/workouts-endurance.json");
  expect(body).toContain("> Footing");
  expect(body).toContain(JSON.stringify({ "END-023": { "warmupTemplate.0.description": "Corsa lenta" } }, null, 2));
  expect(translationValue(["Un", "Deux"], "Uno\n\n Due ")).toEqual(["Uno", "Due"]);
  const unplaced = buildTranslationIssue({ lang: "it", languageLabel: "Italiano", source: undefined, field: "Titolo", pageUrl: "/x", fr: ["a"], en: undefined, translation: "b" });
  expect(unplaced.title).toBe("[i18n] it · Titolo");
  expect(unplaced.body).not.toContain("Overlay entry");
  expect(unplaced.body).toContain("> - a");
});

test("next passage wraps and closing a removed block clears the panel", () => {
  const entry = { el: null, source: { collection: "c", id: "i", path: "name" }, kind: "name", from: "en", fr: "a", en: "b" };
  fallbackStore.add("a", entry);
  fallbackStore.add("b", entry);
  expect(fallbackStore.next("a")).toBe("b");
  expect(fallbackStore.next("b")).toBe("a");
  fallbackStore.open("b");
  fallbackStore.remove("b");
  expect(fallbackStore.get().open).toBeNull();
  fallbackStore.remove("a");
  expect(fallbackStore.next(null)).toBeNull();
});

test("an issue with no body keeps the template's text", () => {
  expect(buildGithubIssueUrl("new_language", "[i18n] New language: ", "")).toBe(
    "https://github.com/alarboulletmarin/zoned/issues/new?template=new_language.md&title=%5Bi18n%5D%20New%20language%3A%20",
  );
  expect(buildGithubIssueUrl("translation", "t", "b")).toContain("&body=b");
});
