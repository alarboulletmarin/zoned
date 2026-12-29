import { expect, test } from "bun:test";
import { workoutImage } from "./workoutImage";

test("share cards fall back unless the exact image exists", () => {
  expect(workoutImage("NEW-001", [])).toBe("og-library.png");
  expect(workoutImage("REC-001", ["og/workout/REC-001.png"])).toBe("og/workout/REC-001.png");
  expect(workoutImage("REC-001", ["/public/og/workout/REC-001.png"])).toBe("og/workout/REC-001.png");
  expect(workoutImage("REC-001", ["og/workout/REC-001.png.bak"])).toBe("og-library.png");
  expect(workoutImage("", ["og/workout/REC-001.png"])).toBe("og-library.png");
});
