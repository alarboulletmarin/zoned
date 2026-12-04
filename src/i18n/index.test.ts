import { expect, test } from "bun:test";

// Other suites mock @/i18n process-wide. Exercise the real detector/init in
// fresh processes, with browser storage and history, without leaking mocks.
function runBrowser(search: string, stored: string | null, stamped: string, switchTo?: string, unreadable: boolean | "read" = false) {
  const script = `
    const { LANGUAGES, LANGUAGE_CODES } = await import('./src/i18n/languages.ts');
    LANGUAGES.it = { ...LANGUAGES.en, suffix: 'It' };
    LANGUAGE_CODES.push('it');
    const initial = ${JSON.stringify(stored)};
    const values = new Map(initial === null ? [] : [['zoned-language', initial]]);
    const writes = [];
    globalThis.localStorage = {
      getItem: (k) => { if (${JSON.stringify(unreadable)}) throw new Error('denied'); return values.get(k) ?? null; },
      setItem: (k,v) => { if (${unreadable === true}) throw new Error('denied'); values.set(k,v); writes.push([k,v]); },
      removeItem: (k) => values.delete(k),
    };
    globalThis.document = { documentElement: { getAttribute: () => ${JSON.stringify(stamped)} } };
    const state = { idx: 4, key: 'router', usr: { test: true } };
    let replaced = null;
    globalThis.window = { localStorage, location: { search: ${JSON.stringify(search)}, href: 'https://zoned.run/x' + ${JSON.stringify(search)} + '#part' }, history: { state, replaceState: (s, title, url) => { if (s !== state) throw new Error('lost history.state'); replaced = url; } } };
    globalThis.requestIdleCallback = () => 0;
    const mod = await import('./src/i18n/index.ts');
    await mod.i18nReady;
    const detected = mod.activeLanguage();
    const bootWrites = writes.filter(([key]) => key === 'zoned-language');
    ${switchTo ? `await mod.changeLanguage(${JSON.stringify(switchTo)});` : ""}
    console.log(JSON.stringify({detected, bootWrites, stored: values.get('zoned-language') ?? null, replaced}));
  `;
  const result = Bun.spawnSync([process.execPath, "--eval", script], { cwd: import.meta.dir + "/../.." });
  if (result.exitCode !== 0) throw new Error(result.stderr.toString());
  return JSON.parse(result.stdout.toString().trim());
}

test("detector clamps query codes without writing over a stored preference", () => {
  for (const [query, expected] of [["en", "en"], ["it-IT", "it"], ["de", "fr"], ["", "fr"]]) {
    const result = runBrowser(`?lang=${query}`, "it", "fr");
    expect(result.detected).toBe(expected);
    // A supported ?lang= is a choice and is kept; anything else never is.
    expect(result.stored).toBe(query === "en" ? "en" : "it");
  }
});
test("bare URL reads storage before the HTML language, including a third language", () => {
  for (const stored of ["fr", "en", "it"]) {
    expect(runBrowser("", stored, "fr").detected).toBe(stored);
    expect(runBrowser("", stored, "en").stored).toBe(stored);
  }
  expect(runBrowser("", null, "en").detected).toBe("en");
  expect(runBrowser("", "de", "fr").detected).toBe("fr");
  expect(runBrowser("", "it", "en", undefined, true).detected).toBe("en");
  expect(runBrowser("", "it", "en", undefined, "read").detected).toBe("en");
});
test("codes in another case or with a region are still understood", () => {
  expect(runBrowser("?lang=EN", null, "fr")).toMatchObject({ detected: "en", stored: "en" });
  expect(runBrowser("", "EN", "fr").detected).toBe("en");
  expect(runBrowser("", "en-US", "fr").detected).toBe("en");
});
test("explicit changes persist, and only they or the URL do", () => {
  expect(runBrowser("", "en", "en", "fr").stored).toBe("fr");
  expect(runBrowser("?lang=en", null, "en").stored).toBe("en");
  expect(runBrowser("", null, "en").stored).toBeNull();
  expect(runBrowser("?lang=en", null, "fr", undefined, true).detected).toBe("en");
});
test("two quick switches end on the last choice, even when the first loads slower", () => {
  const script = `
    const { mock } = await import("bun:test");
    const { LANGUAGES, LANGUAGE_CODES } = await import("./src/i18n/languages.ts");
    LANGUAGES.it = { ...LANGUAGES.en, suffix: "It" };
    LANGUAGE_CODES.push("it");
    let release;
    const slow = new Promise((resolve) => { release = resolve; });
    mock.module(process.cwd() + "/src/i18n/overlay.ts", () => ({ loadOverlays: (lng) => (lng === "it" ? slow : Promise.resolve()), registerCollection() {} }));
    const values = new Map();
    globalThis.localStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: (k) => values.delete(k) };
    globalThis.document = { documentElement: { getAttribute: () => "fr" } };
    globalThis.window = { localStorage, location: { search: "" } };
    globalThis.requestIdleCallback = () => 0;
    const mod = await import("./src/i18n/index.ts");
    await mod.i18nReady;
    const first = mod.changeLanguage("it");
    await mod.changeLanguage("en");
    release();
    await first;
    console.log(JSON.stringify({ lang: mod.getCurrentLanguage(), stored: values.get("zoned-language") }));
  `;
  const result = Bun.spawnSync([process.execPath, "--eval", script], { cwd: import.meta.dir + "/../.." });
  if (result.exitCode !== 0) throw new Error(result.stderr.toString());
  expect(JSON.parse(result.stdout.toString().trim())).toEqual({ lang: "en", stored: "en" });
});
