import { describe, expect, it } from "vitest";
import {
  formatProfileChoice,
  formatProfileMetric,
  formatProgramDay,
} from "./profile-formatters";

describe("profile formatters", () => {
  it("turns API choice values into readable labels", () => {
    expect(formatProfileChoice("medical_clearance")).toBe("Medical clearance");
    expect(formatProfileChoice("moderate")).toBe("Moderate");
  });

  it("shows a clear fallback for missing values", () => {
    expect(formatProfileChoice(null)).toBe("Not provided");
    expect(formatProfileMetric(null, "kg")).toBe("Not provided");
  });

  it("formats numeric profile metrics with their units", () => {
    expect(formatProfileMetric(68.5, "kg")).toBe("68.5 kg");
    expect(formatProfileMetric(2200, "kcal/day")).toBe("2,200 kcal/day");
  });

  it("labels the current day as the current program day", () => {
    expect(formatProgramDay(12)).toBe("Day 12");
    expect(formatProgramDay(null)).toBe("Not provided");
  });
});
