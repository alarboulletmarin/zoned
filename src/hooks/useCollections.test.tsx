import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getAllCollections } from "@/data/collections";
import { preloadRoute } from "@/prerender/preload";
import { useCollection } from "./useCollections";

function renderCollection(slug: string | undefined) {
  let result!: ReturnType<typeof useCollection>;
  function Probe() {
    result = useCollection(slug);
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  return result;
}

describe("useCollection initial render", () => {
  test("missing collections do not wait for an effect", () => {
    for (const slug of [undefined, "not-a-collection"]) {
      expect(renderCollection(slug)).toEqual({
        collection: null, workouts: [], isLoading: false, error: null,
      });
    }
  });

  test("preloaded collections render every session in editorial order", async () => {
    await preloadRoute("/collections/objectif-marathon");
    for (const collection of getAllCollections()) {
      const result = renderCollection(collection.slug);
      expect(result.isLoading).toBe(false);
      expect(result.error).toBeNull();
      expect(result.workouts.map((workout) => workout.id)).toEqual(collection.workoutIds);
    }
  });
});
