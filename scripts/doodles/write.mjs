/* Regenerates src/assets/doodles/*.svg from poses.mjs and run.mjs, and the
   inline copy of the run cycle in index.html.  bun scripts/doodles/write.mjs */
import { readFileSync, writeFileSync } from "node:fs";
import { poses } from "./poses.mjs";
import { frames } from "./run.mjs";
import { pictos } from "./pictos.mjs";

const OUT = new URL("../../src/assets/doodles/", import.meta.url).pathname;
const PICTOS = new URL("../../src/assets/pictos/", import.meta.url).pathname;
const HTML = new URL("../../index.html", import.meta.url).pathname;

for (const [name, { svg }] of Object.entries(poses)) writeFileSync(`${OUT}${name}.svg`, svg + "\n");

for (const [name, { svg }] of Object.entries(pictos)) writeFileSync(`${PICTOS}${name.replaceAll("_", "-")}.svg`, svg + "\n");

// House contract: one <g class="rc-f rc-f--N"> per frame, no <style>, frame 1 is a contact pose.
const VB = "40 40 280 270";
const groups = frames.map((f, i) => `  <g class="rc-f rc-f--${i + 1}">${f}</g>\n`).join("");
writeFileSync(`${OUT}run-cycle.svg`, `<svg viewBox="${VB}" xmlns="http://www.w3.org/2000/svg" fill="none">\n${groups}</svg>\n`);

const html = readFileSync(HTML, "utf8");
const inline = `<svg class="shell-run rc" aria-hidden="true" viewBox="${VB}" xmlns="http://www.w3.org/2000/svg" fill="none">\n${groups.replace(/^ {2}/gm, "          ")}        </svg>`;
writeFileSync(HTML, html.replace(/<svg class="shell-run rc"[\s\S]*?<\/svg>/, () => inline));
