import { expect, test } from "bun:test";
import { encodeFitWorkout, fitCrc } from "./fitEncoder";

// Test reader consumes the field definitions instead of assuming record offsets.
function readMessages(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const definitions = new Map<number, { global: number; fields: number[][] }>();
  const messages: { global: number; fields: Record<number, number | string> }[] = [];
  const end = bytes[0] + view.getUint32(4, true);
  let offset = bytes[0];
  while (offset < end) {
    const header = bytes[offset++];
    const local = header & 15;
    if (header & 0x40) {
      if (bytes[offset++] !== 0 || bytes[offset++] !== 0) throw new Error("Invalid definition");
      const global = view.getUint16(offset, true);
      offset += 2;
      const count = bytes[offset++];
      const fields: number[][] = [];
      for (let i = 0; i < count; i++, offset += 3) fields.push([...bytes.subarray(offset, offset + 3)]);
      definitions.set(local, { global, fields });
    } else {
      const definition = definitions.get(local);
      if (!definition) throw new Error("Missing definition");
      const fields: Record<number, number | string> = {};
      for (const [id, size, type] of definition.fields) {
        if (type === 7) {
          const raw = bytes.subarray(offset, offset + size);
          const nul = raw.indexOf(0);
          if (nul < 0) throw new Error("Unterminated string");
          fields[id] = new TextDecoder("utf-8", { fatal: true }).decode(raw.subarray(0, nul));
        } else {
          fields[id] = size === 4 ? view.getUint32(offset, true) : size === 2 ? view.getUint16(offset, true) : bytes[offset];
        }
        offset += size;
      }
      messages.push({ global: definition.global, fields });
    }
  }
  if (offset !== end || end + 2 !== bytes.length) throw new Error("Invalid file size");
  return messages;
}

const step = { name: "Fast", durationMs: 30500, zone: 5, intensity: 0 };

test("FIT header, sizes, CRC and file identity", () => {
  expect(fitCrc(new TextEncoder().encode("123456789"))).toBe(0xbb3d);
  const bytes = encodeFitWorkout("Workout", [step], Date.UTC(2026, 0, 1));
  const view = new DataView(bytes.buffer);
  expect([...bytes.subarray(0, 2)]).toEqual([14, 0x10]);
  expect(new TextDecoder().decode(bytes.subarray(8, 12))).toBe(".FIT");
  expect(view.getUint32(4, true)).toBe(bytes.length - 16);
  expect(fitCrc(bytes.subarray(0, 14))).toBe(0);
  expect(fitCrc(bytes)).toBe(0);
  const corrupt = bytes.slice();
  corrupt[50] ^= 1;
  expect(fitCrc(corrupt)).not.toBe(0);
  const messages = readMessages(bytes);
  expect(messages.map((message) => message.global)).toEqual([0, 26, 27]);
  expect(messages[0].fields).toMatchObject({ 0: 5, 1: 255, 2: 0, 4: 1136160000 });
  expect(messages[1].fields).toEqual({ 4: 1, 6: 1, 8: "Workout" });
  expect(messages[2].fields).toEqual({ 254: 0, 0: "Fast", 1: 0, 2: 30500, 3: 1, 4: 5, 7: 0 });
});

test("UTF-8 names are bounded without splitting code points and always terminated", () => {
  for (const [name, expected] of [
    ["a".repeat(64), "a".repeat(64)],
    ["é".repeat(40), "é".repeat(32)],
    ["a".repeat(63) + "🏃", "a".repeat(63)],
    ["漢".repeat(30), "漢".repeat(21)],
    ["before\0after", "before"],
    ["", ""],
  ]) {
    const messages = readMessages(encodeFitWorkout(name, [{ ...step, name }]));
    expect(messages[1].fields[8]).toBe(expected);
    expect(new TextEncoder().encode(messages[2].fields[0] as string).length).toBeLessThanOrEqual(32);
  }
  expect(readMessages(encodeFitWorkout("", [{ ...step, name: "🏃".repeat(9) }]))[2].fields[0]).toBe("🏃".repeat(8));
});

test("zero steps and numeric encoding boundaries do not wrap", () => {
  expect(readMessages(encodeFitWorkout("Empty", []))[1].fields[6]).toBe(0);
  for (const durationMs of [0, 1, 0xfffffffe]) {
    expect(readMessages(encodeFitWorkout("", [{ ...step, durationMs }]))[2].fields[2]).toBe(durationMs);
  }
  for (const durationMs of [-1, NaN, Infinity, 1.5, 0xffffffff]) {
    expect(() => encodeFitWorkout("", [{ ...step, durationMs }])).toThrow(RangeError);
  }
  const largest = readMessages(encodeFitWorkout("", Array(0x1000).fill(step)));
  expect(largest.at(-1)!.fields[254]).toBe(0x0fff);
  expect(() => encodeFitWorkout("", Array(0x1001).fill(step))).toThrow(RangeError);
});

test("a step ends on its distance, on the Lap button or on its time", () => {
  const messages = readMessages(encodeFitWorkout("", [
    { ...step, distanceM: 400 },
    { ...step, distanceM: 21097.5 },
    { ...step, durationMs: 60000, open: true },
    step,
  ]));
  // wkt_step_duration, then its value: centimetres, "invalid" for an open step, milliseconds.
  expect(messages.slice(2).map(({ fields }) => [fields[1], fields[2]])).toEqual([[1, 40000], [1, 2109750], [5, 0xffffffff], [0, 30500]]);
  // The target stays a heart-rate zone: no pace, whatever the block says.
  expect(messages.slice(2).every(({ fields }) => fields[3] === 1 && fields[4] === 5)).toBe(true);
  expect(() => encodeFitWorkout("", [{ ...step, distanceM: -1 }])).toThrow(RangeError);
  expect(() => encodeFitWorkout("", [{ ...step, distanceM: NaN }])).toThrow(RangeError);
});

test("public export preserves locale names, step mapping and offline download", () => {
  // Isolate locale/DOM stubs from the rest of the suite.
  const script = `
    const { mock } = await import("bun:test");
    const locale = { language: "fr" };
    mock.module(process.cwd() + "/src/i18n/index.ts", () => ({ default: locale }));
    globalThis.fetch = () => { throw new Error("Network forbidden"); };
    let blob, filename;
    URL.createObjectURL = (value) => { blob = value; return "blob:fit"; };
    const anchor = { click() { filename = this.download; } };
    globalThis.document = { createElement: () => anchor, body: { appendChild() {}, removeChild() {} } };
    const { exportToFIT } = await import("./src/lib/export/fit.ts");
    const { templates } = await import("./src/data/workouts/vma.json");
    const segment = (description, zone, role = "effort") => ({ kind: "segment", description, durationSec: 30.5, zone, role });
    const workout = { ...templates[0], id: "FIT-001", name: "Seance", nameEn: "Session", nameIt: "Seduta",
      warmupStructure: [segment("Warmup")],
      mainSetStructure: [segment("Sprint", "Z6"), segment("Rest", "Z1", "recovery")],
      cooldownStructure: [segment("Cooldown", "Z2"),
        { kind: "segment", description: "Vite", descriptionIt: "Veloce", distanceM: 400, zone: "Z5" },
        { kind: "segment", description: "Trail", distanceKm: 1.2, durationSec: 600, zone: "Z2" },
        { kind: "segment", description: "Libre", lapButton: true, durationSec: 60, zone: "Z1" }] };
    const results = [];
    for (const language of ["fr", "en", "it"]) {
      locale.language = language;
      await exportToFIT(workout);
      results.push({ filename, type: blob.type, bytes: [...new Uint8Array(await blob.arrayBuffer())] });
    }
    locale.language = "fr";
    await exportToFIT({ ...workout, id: "CUSTOM-001" });
    results.push({ filename, type: blob.type, bytes: [...new Uint8Array(await blob.arrayBuffer())] });
    console.log(JSON.stringify(results));
    process.exit(0);
  `;
  const result = Bun.spawnSync([process.execPath, "--eval", script], { cwd: import.meta.dir + "/../../.." });
  if (result.exitCode !== 0) throw new Error(result.stderr.toString());
  const exports = JSON.parse(result.stdout.toString()) as { filename: string; type: string; bytes: number[] }[];
  expect(exports).toHaveLength(4);
  const custom = exports.pop()!;
  expect(custom.filename).toBe("CUSTOM-001.fit");
  expect(readMessages(new Uint8Array(custom.bytes))[1].fields[8]).toBe("Seance");
  exports.forEach((output, locale) => {
    expect(output.filename).toBe("FIT-001.fit");
    expect(output.type).toBe("application/octet-stream");
    const messages = readMessages(new Uint8Array(output.bytes));
    expect(messages[1].fields).toEqual({ 4: 1, 6: 7, 8: locale === 2 ? "Seduta" : "Session" });
    expect(messages.slice(2).map(message => message.fields)).toEqual([
      { 254: 0, 0: "Warmup", 1: 0, 2: 30500, 3: 1, 4: 2, 7: 2 },
      { 254: 1, 0: "Sprint", 1: 0, 2: 30500, 3: 1, 4: 5, 7: 0 },
      { 254: 2, 0: "Rest", 1: 0, 2: 30500, 3: 1, 4: 1, 7: 1 },
      { 254: 3, 0: "Cooldown", 1: 0, 2: 30500, 3: 1, 4: 2, 7: 3 },
      { 254: 4, 0: locale === 2 ? "Veloce" : "Vite", 1: 1, 2: 40000, 3: 1, 4: 5, 7: 3 },
      { 254: 5, 0: "Trail", 1: 0, 2: 600000, 3: 1, 4: 2, 7: 3 },
      { 254: 6, 0: "Libre", 1: 5, 2: 0xffffffff, 3: 1, 4: 1, 7: 3 },
    ]);
  });
});
