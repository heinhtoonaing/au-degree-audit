/* Pure degree-audit engine — takes (templateId, rows, defs) and computes.
 * rows = { [key]: {grade?, term?} }   defs = { [key]: {group, code, name, credits, custom?} }
 * No DOM, no storage: everything here is unit-tested.
 */
import { TEMPLATES } from "../data/curriculum.js";
import { EARNS_CREDIT, IN_GPA, SCALE, PASSES } from "../data/grade-scale.js";

/**
 * Every course row visible under a template + the student's slot/custom rows.
 * kind: "fixed" | "pool" | "slot" | "custom"
 */
export function buildRows(templateId, defs) {
  const out = [];
  const t = TEMPLATES[templateId];
  if (!t) return out;
  t.groups.forEach(g => {
    (g.fixed || []).forEach(c => out.push({ key: g.key + ":" + c[0], group: g.key, code: c[0], name: c[1], credits: 3, kind: "fixed", minGrade: g.minGrade || "" }));
    if (g.pool) g.pool.list.forEach(c => out.push({ key: g.key + ":pool:" + c[0], group: g.key, code: c[0], name: c[1], credits: 3, kind: "pool" }));
    Object.keys(defs).forEach(k => {
      const d = defs[k];
      if (d && d.group === g.key) {
        out.push({ key: k, group: g.key, code: d.code || "", name: d.name || "", credits: +d.credits || 3, kind: d.custom ? "custom" : "slot" });
      }
    });
  });
  return out;
}

/** Status of one course entry: tr | done | fail | w | plan | none */
export function statusOf(entry, course = {}) {
  const st = entry || {}; const g = st.grade || "";
  if (g === "TR") return "tr";
  if (PASSES.has(g)) return course.minGrade && SCALE[g] < SCALE[course.minGrade] ? "fail" : "done";
  if (g === "F") return "fail";
  if (g === "W") return "w";
  if ((st.term || "").trim()) return "plan";
  return "none";
}

/**
 * Degree-wide totals. earned includes TR credits; gcr (graded credits) is the
 * GPA denominator — these differ whenever the student has transfer credit.
 */
export function summarize(templateId, rows, defs) {
  const all = buildRows(templateId, defs);
  let earned = 0, qp100 = 0, gcr = 0, graded = 0;
  all.forEach(r => {
    const g = (rows[r.key] || {}).grade || "";
    if (EARNS_CREDIT(g) && statusOf(rows[r.key], r) !== "fail") earned += r.credits;
    if (IN_GPA(g)) { qp100 += Math.round(SCALE[g] * 100) * r.credits; gcr += r.credits; graded++; }
  });
  return { all, earned, qp100, gcr, graded, gpa: gcr ? qp100 / (100 * gcr) : null };
}

/** Earned + planned credits for one requirement group. */
export function groupProgress(templateId, rows, defs, groupKey) {
  let earned = 0, planned = 0;
  buildRows(templateId, defs).forEach(r => {
    if (r.group !== groupKey) return;
    const s = statusOf(rows[r.key], r);
    if (s === "done" || s === "tr") earned += r.credits;
    if (s === "plan") planned += r.credits;
  });
  return { earned, planned };
}

/** Sort AU terms ("1/2026", "2/2024", ...); unparseable labels sort last. */
export function termSort(a, b) {
  const p = x => { const m = /^(\d+)\s*\/\s*(\d+)$/.exec(x); return m ? (+m[2]) * 10 + (+m[1]) : 9e9; };
  const ka = p(a), kb = p(b);
  return ka !== kb ? ka - kb : a.localeCompare(b);
}
