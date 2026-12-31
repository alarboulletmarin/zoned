import { describe, expect, test } from "bun:test";
import { emptyPlanForm } from "@/lib/planCreate";
import { formForLink } from "./linkParams";

const TODAY = "2026-12-30";
const read = (query: string) => formForLink(emptyPlanForm(), new URLSearchParams(query), TODAY);

describe("the answers of a /plan/new link", () => {
  test("fills the goal, the date and the sessions", () => {
    expect(read("distance=semi&date=2027-05-30&days=5")).toMatchObject({
      planPurpose: "race", raceDistance: "semi", practice: "road", raceDate: "2027-05-30", daysPerWeek: 5,
    });
  });

  test("ignores the whole link without a distance it knows", () => {
    for (const query of ["", "distance=", "distance=15K&date=2027-05-30", "distance=toString", "date=2027-05-30&days=5"]) {
      expect(read(query)).toEqual(emptyPlanForm());
    }
  });

  test("ignores a wrong date or number of sessions, and keeps the rest", () => {
    for (const date of ["", "2027-02-31", "2027-13-01", "30/05/2027", "2026-12-29", "demain"]) {
      expect(read(`distance=10K&days=3&date=${date}`)).toMatchObject({
        raceDistance: "10K", raceDate: emptyPlanForm().raceDate, daysPerWeek: 3,
      });
    }
    for (const days of ["", "0", "2", "8", "3.5", "trois"]) {
      expect(read(`distance=10K&date=2027-05-30&days=${days}`).daysPerWeek).toBe(emptyPlanForm().daysPerWeek);
    }
  });

  test("keeps a date that is too close: the date screen says so", () => {
    expect(read("distance=marathon&date=2027-01-10").raceDate).toBe("2027-01-10");
  });
});
