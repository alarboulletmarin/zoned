import { expect, test } from "bun:test";

test("PDF distances, cue ranges and volume budgets use localized decimals", () => {
  const script = `
    const { mock } = await import("bun:test");
    const i18n = { language: "fr", t: (key) => key };
    mock.module(process.cwd() + "/src/i18n/index.ts", () => ({ default: i18n }));
    let doc;
    mock.module("pdfmake/build/pdfmake", () => ({ default: { createPdf: (d) => { doc = d; return { getBlob: async () => new Blob([]) }; } } }));
    mock.module("pdfmake/build/vfs_fonts", () => ({ default: { vfs: {} } }));
    globalThis.fetch = async () => ({ ok: false });
    URL.createObjectURL = () => "blob:x";
    globalThis.document = { createElement: () => ({ click() {} }), body: { appendChild() {}, removeChild() {} } };
    const { generateRacePlan } = await import("./src/lib/raceSimulator.ts");
    const { exportRaceSimToPDF } = await import("./src/lib/export/raceSimPdf.ts");
    const { exportPlanToPDF } = await import("./src/lib/export/planPdf.ts");
    const { exportWeekToPDF } = await import("./src/lib/export/weekPdf.ts");
    const plan = { id: "p", name: "Plan", nameEn: "Plan", totalWeeks: 1, phases: [{ phase: "base", startWeek: 1, endWeek: 1 }],
      peakWeeklyKm: 45.5, peakLongRunKm: 16.5,
      config: { daysPerWeek: 1, createdAt: "2026-01-05", startDate: "2026-01-05", targetVolumeH: 3.5 },
      weeks: [{ weekNumber: 1, phase: "base", targetLongRunKm: 16.5, sessions: [{ dayOfWeek: 2, workoutId: "__activity_yoga__", sessionType: "yoga", estimatedDurationMin: 252 }] }] };
    const results = [];
    for (const lang of ["fr", "en", "de"]) {
      i18n.language = lang;
      await exportRaceSimToPDF(generateRacePlan({ distanceKm: 12.5, targetTimeSeconds: 4500, startTime: "09:00", strategy: "even" }), lang);
      const race = JSON.stringify(doc.content);
      await exportPlanToPDF(plan, {}, {});
      const training = JSON.stringify(doc.content);
      await exportWeekToPDF(plan, {}, {});
      results.push({ lang, race, training, week: JSON.stringify(doc.content) });
    }
    console.log(JSON.stringify(results));
    process.exit(0);
  `;
  const result = Bun.spawnSync([process.execPath, "--eval", script], { cwd: import.meta.dir + "/../../.." });
  if (result.exitCode !== 0) throw new Error(result.stderr.toString());
  const documents = JSON.parse(result.stdout.toString().trim().split("\n").at(-1)!);
  for (const { lang, race, training, week } of documents) {
    const separator = lang === "en" ? "." : ",";
    expect(race).toContain(`12${separator}5 km`);
    expect(race).toContain(`km 18-12${separator}5`);
    expect(training).toContain(`45${separator}5 km`);
    expect(training).toContain(`16${separator}5 km`);
    expect(week).toContain(`4${separator}2 / 3${separator}5 h`);
  }
});
