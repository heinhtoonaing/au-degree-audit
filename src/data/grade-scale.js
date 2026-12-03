/* Grade scale and grading rules, taken verbatim from the official BSCS 2019
 * graduation checklist (v1.2, Sep 2025), "Setting" sheet.
 *
 * Rules implemented here:
 *  - grades A..D earn credits and count in GPA (F counts 0.00 but earns nothing)
 *  - TR (transfer) earns credits but is EXCLUDED from GPA — including the
 *    GPA denominator when projecting/averaging
 *  - W (withdrawn) earns no credit and is excluded from GPA
 *  - one grade per course: for retakes, enter the latest attempt
 */
export const SCALE = { A: 4.00, "A-": 3.75, "B+": 3.25, B: 3.00, "B-": 2.75, "C+": 2.25, C: 2.00, "C-": 1.75, D: 1.00, F: 0.00 };

export const GRADE_LIST = ["", "TR", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "F", "W"];

/** grades that earn course credits toward the degree */
export const PASSES = new Set(["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D"]);
export const TRANSFER = "TR";

/** does this grade string earn credits toward graduation? */
export const EARNS_CREDIT = (g) => PASSES.has(g) || g === TRANSFER;

/** does this grade string participate in GPA (quality points)? */
export const IN_GPA = (g) => typeof g === "string" && g !== "" && SCALE[g] != null;
