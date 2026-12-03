/* Pure GPA math — no DOM, no storage, fully unit-tested.
 * Quality points are carried in hundredths (qp100) as integers to avoid
 * floating-point drift: 207.75 points -> qp100 = 20775.
 */
import { SCALE } from "../data/grade-scale.js";

/**
 * Average grade value needed over the remaining credits to reach `target`
 * cumulative GPA at graduation.
 *
 * IMPORTANT: the GPA denominator is GRADED credits only. Transfer credits
 * count toward the degree but are excluded from GPA, so `gradedCredits`
 * (not total earned credits) must be passed in — otherwise TR-heavy students
 * get a wrong (too pessimistic) required average.
 */
export function neededAvg(qp100, gradedCredits, remainingCredits, target) {
  if (!(remainingCredits > 0)) return null;
  return (Math.round(target * 100) * (gradedCredits + remainingCredits) - qp100) / (remainingCredits * 100);
}

/** Cumulative GPA after taking `extraCredits` more credits at `avg` average. */
export function projectedGpa(qp100, gradedCredits, extraCredits, avg) {
  const total = gradedCredits + extraCredits;
  if (total <= 0) return null;
  return (qp100 + Math.round(avg * 100) * extraCredits) / (100 * total);
}

/** Best cumulative GPA still reachable with a 4.00 average on remaining credits. */
export function maxReachableGpa(qp100, gradedCredits, remainingCredits) {
  const total = gradedCredits + remainingCredits;
  if (total <= 0) return null;
  return (qp100 + 400 * remainingCredits) / (100 * total);
}

/** Round a raw GPA value to the 2-decimal number the UI displays. */
export function roundGpa(gpa) { return Math.round(gpa * 100) / 100; }

/** Format a GPA value (or null) for display. */
export function fmtGpa(x) { return (x == null) ? "—" : roundGpa(x).toFixed(2); }

/** Quality points (hundredths) for a grade applied to `credits`. */
export function gradePoints100(grade, credits) {
  if (!IN_GPA_local(grade)) return 0;
  return Math.round(SCALE[grade] * 100) * credits;
}
function IN_GPA_local(g) { return typeof g === "string" && g !== "" && SCALE[g] != null; }
