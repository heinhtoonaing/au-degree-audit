/* Phase 4 — suggestions & forecast built ONLY on verified data:
 * the official checklist, the eligibility gaps, and the term labels the
 * student typed. No invented prerequisites or course sequences — the UI
 * says so explicitly.
 */
import { buildRows, statusOf, termSort } from "./audit.js";
import { collectTerms } from "./planner.js";
import { assessGraduation } from "./eligibility.js";

const UNPASSED = new Set(["none", "fail", "w"]);

/** First term label after the chronologically latest term in use ("1/2026" -> "2/2026"). */
export function nextTermLabel(allRows, rows) {
  const terms = collectTerms(allRows, rows);
  if (!terms.length) return "";
  const m = /^(\d+)\s*\/\s*(\d+)$/.exec(terms[terms.length - 1].name);
  if (!m) return "";
  let no = +m[1] + 1, yr = +m[2];
  if (no > 3) { no = 1; yr += 1; } // AU terms 1 / 2 / summer — the field is editable either way
  return no + "/" + yr;
}

/** What to take next, in checklist priority order, capped at the load line. */
export function suggestNextTerm(templateId, rows, defs, cap) {
  const a = assessGraduation(templateId, rows, defs);
  let budget = Math.max(0, Math.round(cap) || 0);
  const items = [];
  const pick = (r, g, kind, why) => {
    if (budget < r.credits) return;
    items.push({ key: r.key, group: g.key, code: r.code, name: r.name, credits: r.credits, kind, why });
    budget -= r.credits;
  };
  a.groups.forEach(g => {
    g.retakes.forEach(r => pick(r, g, "retake", "not yet passed (F/W) — retake it"));
    g.outstanding.forEach(r => pick(r, g, "take", g.name + " requirement"));
    if (g.isPool && g.remaining > 0) {
      let picked = 0;
      for (const r of buildRows(templateId, defs).filter(r => r.group === g.key && r.kind === "pool" && UNPASSED.has(statusOf(rows[r.key], r)))) {
        if (picked >= g.remaining || budget < r.credits) break;
        pick(r, g, "pool", "pool credit for " + g.name);
        picked += r.credits;
      }
    }
    if (!g.satisfied) g.unfilledSlots.forEach(r => pick(r, g, "slot", "name this slot in the Checklist"));
  });
  const suggested = {};
  items.forEach(it => { suggested[it.group] = (suggested[it.group] || 0) + it.credits; });
  const stillNeeded = a.groups.reduce((s, g) =>
    s + (g.satisfied ? 0 : Math.max(0, g.remaining - g.planned - (suggested[g.key] || 0))), 0);
  return {
    items,
    credits: items.reduce((s, i) => s + i.credits, 0),
    stillNeeded,
    done: a.groups.every(g => g.satisfied)
  };
}

/** Term-by-term walkthrough of the current plan: when does the checklist complete? */
export function forecastGraduation(templateId, rows, defs) {
  const a = assessGraduation(templateId, rows, defs);
  const all = buildRows(templateId, defs);
  const byTerm = {};
  all.forEach(r => {
    if (statusOf(rows[r.key], r) !== "plan") return;
    const tm = (rows[r.key].term || "").trim();
    (byTerm[tm] = byTerm[tm] || []).push(r);
  });
  const names = Object.keys(byTerm).sort(termSort);
  const need = {}, acc = {};
  a.groups.forEach(g => { need[g.key] = g.req - g.earned; });
  let cum = a.earned, done = null;
  const steps = names.map(name => {
    const rs = byTerm[name];
    const load = rs.reduce((x, r) => x + r.credits, 0);
    cum += load;
    rs.forEach(r => { acc[r.group] = (acc[r.group] || 0) + r.credits; });
    const completes = done === null && a.groups.every(g => need[g.key] <= (acc[g.key] || 0));
    if (completes) done = name;
    return { name, load, cum, completes };
  });
  const stillUnplanned = a.groups.reduce((s, g) => s + Math.max(0, need[g.key] - (acc[g.key] || 0)), 0);
  return { steps, done, stillUnplanned, earnedNow: a.earned, total: a.total };
}
