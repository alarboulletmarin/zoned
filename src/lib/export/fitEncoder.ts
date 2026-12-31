/**
 * Independently implemented subset of the public FIT wire format:
 * https://developer.garmin.com/fit/protocol/
 * https://developer.garmin.com/fit/file-types/workout/
 * Only file_id, workout and heart-rate workout_step messages are emitted.
 * CRC uses the reflected CRC-16 polynomial, without a vendor lookup table.
 */
export interface FitWorkoutStep {
  name: string;
  durationMs: number;
  /** Ends the step instead of the duration. */
  distanceM?: number;
  /** Open step: the runner presses Lap. */
  open?: boolean;
  zone: number;
  intensity: number;
}

export function fitCrc(bytes: Uint8Array): number {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xa001 : 0);
    }
  }
  return crc;
}

// Limits are payload bytes, with a separate trailing NUL. Never split UTF-8.
function fitString(value: string, limit: number): Uint8Array {
  const result = new Uint8Array(limit + 1);
  const nul = value.indexOf("\0");
  new TextEncoder().encodeInto(nul < 0 ? value : value.slice(0, nul), result.subarray(0, limit));
  return result;
}

type Field = readonly [number, number, number];

export function encodeFitWorkout(name: string, steps: FitWorkoutStep[], now = Date.now()): Uint8Array<ArrayBuffer> {
  // message_index reserves its upper four bits for flags (12-bit index).
  if (steps.length > 0x1000) throw new RangeError("Too many FIT workout steps");
  const data: number[] = [];
  const uint = (value: number, size: number) => {
    for (let i = 0; i < size; i++) data.push((value >>> (i * 8)) & 0xff);
  };
  const definition = (local: number, global: number, fields: readonly Field[]) => {
    data.push(0x40 | local, 0, 0); // Definition, reserved, little-endian architecture.
    uint(global, 2);
    data.push(fields.length);
    for (const field of fields) data.push(...field);
  };

  definition(0, 0, [[0, 1, 0], [1, 2, 0x84], [2, 2, 0x84], [3, 4, 0x8c], [4, 4, 0x86]]);
  data.push(0, 5); // Local message 0, file type workout.
  uint(255, 2); // Development manufacturer: Zoned has no assigned manufacturer ID.
  uint(0, 2);
  uint((now % 0xffffffff) || 1, 4);
  uint(Math.floor(now / 1000) - 631065600, 4); // FIT epoch: 1989-12-31 UTC.

  definition(1, 26, [[4, 1, 0], [6, 2, 0x84], [8, 65, 7]]);
  data.push(1, 1); // Local message 1, running (existing export behavior).
  uint(steps.length, 2);
  data.push(...fitString(name, 64));

  definition(2, 27, [[254, 2, 0x84], [0, 33, 7], [1, 1, 0], [2, 4, 0x86], [3, 1, 0], [4, 4, 0x86], [7, 1, 0]]);
  steps.forEach((step, index) => {
    // wkt_step_duration: 0 time in ms, 1 distance in cm, 5 open (no value).
    const [type, value] = step.open ? [5, 0xffffffff] : step.distanceM != null ? [1, Math.round(step.distanceM * 100)] : [0, step.durationMs];
    if (!step.open && (!Number.isInteger(value) || value < 0 || value > 0xfffffffe)) {
      throw new RangeError("Invalid FIT step duration");
    }
    data.push(2);
    uint(index, 2);
    data.push(...fitString(step.name, 32), type);
    uint(value, 4);
    data.push(1); // Heart-rate target.
    uint(step.zone, 4);
    data.push(step.intensity);
  });

  const file = new Uint8Array(14 + data.length + 2);
  const view = new DataView(file.buffer);
  file.set([14, 0x10]); // 14-byte header, protocol 1.0 (no FIT 2 features).
  view.setUint16(2, 2100, true); // Profile 21.00; only longstanding fields used.
  view.setUint32(4, data.length, true);
  file.set([0x2e, 0x46, 0x49, 0x54], 8);
  view.setUint16(12, fitCrc(file.subarray(0, 12)), true);
  file.set(data, 14);
  view.setUint16(file.length - 2, fitCrc(file.subarray(0, -2)), true);
  return file;
}
