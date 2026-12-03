/* Pure planner helpers — grouping rows into terms and credit-load checks. */
import { termSort } from "./audit.js";
import { statusOf } from "./audit.js";

/**
 * Group rows by their assigned term.
 * Returns terms sorted chronologically: [{ name, rows, credits, plannedCredits }].
 */
export function collectTerms(allRows, rows) {
  const map = {};
  allRows.forEach(r => {
    const tm = ((rows[r.key] || {}).term || "").trim();
    if (!tm) return;
    (map[tm] = map[tm] || []).push(r);
  });
  return Object.keys(map).sort(termSort).map(name => {
    const groupRows = map[name];
    const credits = groupRows.reduce((a, r) => a + r.credits, 0);
    const plannedCredits = groupRows.reduce((a, r) => a + (statusOf(rows[r.key], r) === "plan" ? r.credits : 0), 0);
    return { name, rows: groupRows, credits, plannedCredits };
  });
}

/** Rows with no grade and no term — the pool a plan is built from. */
export function unscheduledRows(allRows, rows) {
  return allRows.filter(r => statusOf(rows[r.key], r) === "none");
}

/** True when a term's total credits exceed the student's personal warning line. */
export function overLoad(term, cap) { return term.credits > cap; }
