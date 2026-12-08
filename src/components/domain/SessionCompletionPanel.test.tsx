import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import i18next from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import plan from "@/i18n/locales/fr/plan.json";
import { CompletionForm } from "./SessionCompletionPanel";

const i18n = i18next.createInstance();
await i18n.use(initReactI18next).init({ lng: "fr", resources: { fr: { plan } } });

const noop = () => {};

function render(choice: "completed" | "modified" | "skipped") {
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <CompletionForm
        choice={choice}
        setChoice={noop}
        durationMin="105"
        setDurationMin={noop}
        distanceKm="9.5"
        setDistanceKm={noop}
        plannedDuration="53"
        plannedDistance="8"
        rpe={4}
        setRpe={noop}
        skipReason="pain"
        setSkipReason={noop}
        note=""
        setNote={noop}
        weekNumber={1}
        sessionName="Sortie"
        onCancel={noop}
        onSubmit={noop}
      />
    </I18nextProvider>,
  );
}

/** The two bodies, in markup order: done (fields + RPE), then why (reasons). */
function bodies(html: string) {
  const done = html.match(/<div class="zn-pcomplete__done"[^>]*>/)?.[0] ?? "";
  const why = html.match(/<div class="zn-pcomplete__why"[^>]*>/)?.[0] ?? "";
  return { done, why };
}

// #296: the sheet keeps one height because every status lays out the same
// parts; only which one shows changes.
test.each(["completed", "modified", "skipped"] as const)("%s lays out both bodies", (choice) => {
  const html = render(choice);
  const { done, why } = bodies(html);
  expect(done).not.toBe("");
  expect(why).not.toBe("");
  expect(html).toContain("zn-prpe__scale");
  expect(html).toContain("Douleur");
  const skipped = choice === "skipped";
  expect(done.includes("data-off") && done.includes("inert")).toBe(skipped);
  expect(why.includes("data-off") && why.includes("inert")).toBe(!skipped);
});

test("as planned shows the plan's figures, read-only", () => {
  const html = render("completed");
  expect(html).toContain('value="0:53"');
  expect(html).toContain('value="8"');
  expect(html.match(/readOnly=""|readonly=""/g)?.length).toBe(2);
});

test("modified shows what was typed, editable", () => {
  const html = render("modified");
  expect(html).toContain('value="1:05"');
  expect(html).toContain('value="9.5"');
  expect(html).not.toMatch(/readOnly=""|readonly=""/);
});

test("the chosen reason is checked", () => {
  const html = render("skipped");
  expect(html).toMatch(/aria-checked="true" class="zn-chip">Douleur/);
});
