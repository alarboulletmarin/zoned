import { expect, test } from "bun:test";

test("week volumes, plan chart ticks and calculators localize decimals", () => {
  // Isolate component imports from SVG module stubs in other render tests.
  const script = `
    const { mock } = await import("bun:test");
    const appI18n = { language: "fr" };
    mock.module(process.cwd() + "/src/i18n/index.ts", () => ({ default: appI18n }));
    const { createElement: el } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { default: i18next } = await import("i18next");
    const { I18nextProvider, initReactI18next } = await import("react-i18next");
    const { computeWeekStats } = await import("./src/lib/weekStats.ts");
    const { WeekSummaryBar } = await import("./src/components/weekly/WeekSummaryBar.tsx");
    const { WeekSummaryStrip } = await import("./src/components/weekly/WeekSummaryStrip.tsx");
    const { PlanStatsSection } = await import("./src/components/domain/PlanStatsSection.tsx");
    const { getPrebuiltBySlug } = await import("./src/data/prebuilt-plans/index.ts");
    const { convertPrebuiltToPlan } = await import("./src/lib/prebuiltPlanConverter.ts");
    const { formatDecimal } = await import("./src/components/calc/index.tsx");
    const translation = i18next.createInstance();
    const resources = {};
    for (const lang of ["fr", "en", "de"]) resources[lang] = {
      library: await Bun.file("src/i18n/locales/" + lang + "/library.json").json(),
      plan: await Bun.file("src/i18n/locales/" + lang + "/plan.json").json(),
    };
    await translation.use(initReactI18next).init({ lng: "fr", resources });
    const stats = { ...computeWeekStats([]), sessions: 3, totalMinutes: 252, totalHours: 4.2 };
    const results = [];
    for (const lang of ["fr", "en", "de"]) {
      appI18n.language = lang;
      await translation.changeLanguage(lang);
      const render = (component, props) => renderToStaticMarkup(el(I18nextProvider, { i18n: translation }, el(component, props)));
      const plan = convertPrebuiltToPlan(getPrebuiltBySlug("semi-debutant"));
      plan.peakLongRunKm = 16.5;
      plan.peakWeeklyKm = 45.5;
      results.push({ lang,
        bar: render(WeekSummaryBar, { stats, slots: [], targetVolumeH: 3.5 }),
        strip: render(WeekSummaryStrip, { stats, slots: [], targetVolumeH: 3.5 }),
        statistics: render(PlanStatsSection, { plan, collapsible: false }),
        calculator: formatDecimal(14.5, 2, lang),
      });
    }
    console.log(JSON.stringify(results));
    process.exit(0);
  `;
  const result = Bun.spawnSync([process.execPath, "--eval", script], { cwd: import.meta.dir + "/../../.." });
  if (result.exitCode !== 0) throw new Error(result.stderr.toString());
  const results = JSON.parse(result.stdout.toString().trim().split("\n").at(-1)!);
  for (const { lang, bar, strip, statistics, calculator } of results) {
    const separator = lang === "en" ? "." : ",";
    expect(bar).toContain(`4${separator}2 / 3${separator}5 h`);
    expect(strip).toContain(`4${separator}2/3${separator}5 h`);
    expect(statistics).toContain(`9${separator}5`);
    expect(statistics).toContain(`16${separator}5 km`);
    expect(statistics).toContain(`45${separator}5 km`);
    expect(statistics).toContain(`11${separator}5 km`);
    expect(calculator).toBe(`14${separator}50`);
  }
});
