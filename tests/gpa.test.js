import { describe, it, expect } from "vitest";
import { neededAvg, projectedGpa, maxReachableGpa, roundGpa, fmtGpa, gradePoints100 } from "../src/engine/gpa.js";

describe("neededAvg — required average to reach a target cumulative GPA", () => {
  it("plain case: 15 graded credits at 60 quality points, 15 to go, target 3.50 → 3.00", () => {
    expect(neededAvg(6000, 15, 15, 3.5)).toBeCloseTo(3.0, 6);
  });

  it("excludes transfer credits from the GPA denominator (the regression case)", () => {
    // Demo-like student: 66 graded credits / 207.75 qp, 12 TR credits earned
    // (NOT in the GPA denominator), 54 credits remaining, target 2.00.
    // Correct: (2.00*120 - 207.75)/54 = 0.5972 — NOT (2.00*132 - 207.75)/54 = 1.0417.
    const need = neededAvg(20775, 66, 54, 2.0);
    expect(need).toBeCloseTo(3225 / 5400, 6);
    expect(need).not.toBeCloseTo(1.0417, 2);
  });

  it("returns null when there are no remaining credits", () => {
    expect(neededAvg(20775, 66, 0, 3.0)).toBeNull();
    expect(neededAvg(20775, 66, -5, 3.0)).toBeNull();
  });

  it("returns a value above 4.00 when the target is unreachable", () => {
    // 90 graded credits at exactly 3.00, 42 to go, target 4.00
    const need = neededAvg(27000, 90, 42, 4.0);
    expect(need).toBeGreaterThan(4);
    expect(need).toBeCloseTo(25800 / 4200, 6);
  });

  it("returns a negative value when the target is already secured", () => {
    expect(neededAvg(27000, 90, 42, 2.0)).toBeLessThan(0);
  });

  it("works when the student has no graded credits yet", () => {
    expect(neededAvg(0, 0, 132, 2.5)).toBeCloseTo(2.5, 6);
  });
});

describe("projectedGpa", () => {
  it("adds extra credits at the expected average", () => {
    expect(projectedGpa(20775, 66, 12, 3.5)).toBeCloseTo(24975 / 7800, 6);
  });
  it("with zero extra credits returns the current GPA (TR stays out)", () => {
    expect(projectedGpa(20775, 66, 0, 4.0)).toBeCloseTo(20775 / 6600, 6);
  });
  it("returns null with no graded and no extra credits", () => {
    expect(projectedGpa(0, 0, 0, 3.0)).toBeNull();
  });
});

describe("maxReachableGpa", () => {
  it("best case: 4.00 average on all remaining credits", () => {
    expect(maxReachableGpa(20775, 66, 54)).toBeCloseTo(42375 / 12000, 6);
  });
  it("with nothing remaining, the best reachable GPA is the current one", () => {
    expect(maxReachableGpa(20775, 66, 0)).toBeCloseTo(3.147727, 4);
  });
  it("returns null with no graded and no remaining credits", () => {
    expect(maxReachableGpa(0, 0, 0)).toBeNull();
  });
});

describe("formatting helpers", () => {
  it("roundGpa rounds to 2 decimals", () => {
    expect(roundGpa(3.147727)).toBe(3.15);
    expect(roundGpa(2.777)).toBe(2.78);
  });
  it("fmtGpa handles null and formats to 2 decimals", () => {
    expect(fmtGpa(null)).toBe("—");
    expect(fmtGpa(3.147727)).toBe("3.15");
    expect(fmtGpa(0)).toBe("0.00");
  });
  it("gradePoints100 converts grade+credits into hundredths; TR/W/empty are 0", () => {
    expect(gradePoints100("A", 3)).toBe(1200);
    expect(gradePoints100("B-", 3)).toBe(825);
    expect(gradePoints100("F", 3)).toBe(0);
    expect(gradePoints100("TR", 3)).toBe(0);
    expect(gradePoints100("W", 3)).toBe(0);
    expect(gradePoints100("", 3)).toBe(0);
  });
});
