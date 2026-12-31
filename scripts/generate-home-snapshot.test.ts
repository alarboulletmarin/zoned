import { expect, test } from "bun:test";
import snapshot from "@/data/home-snapshot.json";
import { buildHomeSnapshot } from "./generate-home-snapshot";

/* The home page prints this file before anything is loaded. If the generator,
   a session or the size of the catalogue changed: bun run generate:home. */
test("the home page snapshot is what the generator and the catalogue say, whatever today is", async () => {
  for (const today of ["2026-01-05", "2026-12-30", "2028-02-29"]) {
    expect(JSON.parse(JSON.stringify(await buildHomeSnapshot(today)))).toEqual(snapshot as never);
  }
});
