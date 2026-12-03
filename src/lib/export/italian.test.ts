/**
 * The plan exports in Italian. In a process of their own: the language comes
 * from a module stub, which the other export tests of this run already set to
 * French and which cannot be swapped back and forth reliably.
 */
import { expect, test } from "bun:test";

test("plan ICS and PDF name days, types, heads and strength in Italian", () => {
  const script = `
    const { mock } = await import("bun:test");
    mock.module(process.cwd() + "/src/i18n/index.ts", () => ({ default: { language: "it", t: (key) => key } }));
    let doc;
    mock.module("pdfmake/build/pdfmake", () => ({ default: { createPdf: (d) => { doc = d; return { getBlob: async () => new Blob([]) }; } } }));
    mock.module("pdfmake/build/vfs_fonts", () => ({ default: { vfs: {} } }));
    const blobs = [];
    URL.createObjectURL = (blob) => { blobs.push(blob); return "blob:x"; };
    globalThis.document = { createElement: () => ({ click() {} }), body: { appendChild() {}, removeChild() {} } };
    const { getStrengthSessionById } = await import("./src/data/strength/index.ts");
    const { exportPlanToICS } = await import("./src/lib/export/planIcs.ts");
    const { exportPlanToPDF } = await import("./src/lib/export/planPdf.ts");
    const templates = { "STR-008": await getStrengthSessionById("STR-008") };
    const plan = { id: "p", name: "Piano", nameEn: "Plan", totalWeeks: 1, phases: [{ phase: "base", startWeek: 1, endWeek: 1 }],
      config: { daysPerWeek: 1, createdAt: "2026-01-05", startDate: "2026-01-05" },
      weeks: [{ weekNumber: 1, phase: "base", sessions: [{ dayOfWeek: 2, workoutId: "STR-008", sessionType: "strength", estimatedDurationMin: 30 }] }] };
    exportPlanToICS(plan, {}, templates);
    await exportPlanToPDF(plan, {}, templates);
    console.log(JSON.stringify({ ics: await blobs[0].text(), pdf: JSON.stringify(doc.content) }));
    process.exit(0);
  `;
  const result = Bun.spawnSync([process.execPath, "--eval", script], { cwd: import.meta.dir + "/../../.." });
  if (result.exitCode !== 0) throw new Error(result.stderr.toString());
  const { ics, pdf } = JSON.parse(result.stdout.toString().trim().split("\n").at(-1)!);
  const calendar = ics.replace(/\r\n[ \t]/g, "");
  expect(calendar).toContain("[Forza]");
  expect(calendar).toContain(": Mercoledì");
  for (const word of ['"MER"', '"FASE"', '"ZONA"', '"TIPO"', '"DESCRIZIONE"', "strength:intensity."]) expect(pdf).toContain(word);
});
