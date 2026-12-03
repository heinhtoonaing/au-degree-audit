/* Graduation eligibility engine — pure assessment of checklist requirements.
 *
 * Scope (honest): eligibility here means every requirement group's earned
 * credits (passed + transfer) has reached its required amount. University-side
 * clearance — official GPA minimums, residency rules, application paperwork —
 * is NOT modeled; the UI states this explicitly.
 *
 * Returns a report: overall status (eligible | on-track | gaps), per-group
 * gaps with explanations, and a concrete action list of what's still missing.
 */
import { TEMPLATES } from "../data/curriculum.js";
import { buildRows, groupProgress, statusOf, summarize } from "./audit.js";

const OUTSTANDING = new Set(["none"]); // untouched, not planned
const ATTENTION = new Set(["fail", "w"]);           // attempted but not passed

export function assessGraduation(templateId, rows, defs) {
  const t = TEMPLATES[templateId];
  if (!t) return null;
  const c = summarize(templateId, rows, defs);

  const groups = t.groups.map(g => {
    const ge = groupProgress(templateId, rows, defs, g.key);
    const grows = c.all.filter(r => r.group === g.key);
    const remaining = Math.max(0, g.req - ge.earned);
    const outstanding = grows.filter(r => r.kind === "fixed" && OUTSTANDING.has(statusOf(rows[r.key], r)));
    const retakes = grows.filter(r => r.kind !== "pool" && ATTENTION.has(statusOf(rows[r.key], r)));
    // "unfilled" = untouched: no course named AND not scheduled yet — a planned
    // (but still unnamed) slot is already tracked in `planned`
    const unfilledSlots = grows.filter(r => r.kind === "slot" && !r.code && statusOf(rows[r.key]) === "none");
    const unfilledSlotCr = unfilledSlots.reduce((a, r) => a + r.credits, 0);
    const openPool = g.pool ? grows.filter(r => r.kind === "pool" && ["none", "fail", "w"].includes(statusOf(rows[r.key], r))) : [];
    const satisfied = remaining === 0;
    const onTrack = !satisfied && ge.planned >= remaining;
    return {
      key: g.key, name: g.name, req: g.req,
      earned: ge.earned, planned: ge.planned, remaining,
      satisfied, onTrack,
      outstanding, retakes,
      isPool: !!g.pool, openPool: openPool.length,
      unfilledSlots, unfilledSlotCr
    };
  });

  const unsatisfied = groups.filter(g => !g.satisfied);
  const status = !unsatisfied.length ? "eligible" : unsatisfied.every(g => g.onTrack) ? "on-track" : "gaps";

  const actions = [];
  groups.forEach(g => {
    g.retakes.forEach(r => {
      const failed = statusOf(rows[r.key], r) === "fail";
      actions.push({
        kind: failed ? "retake" : "reenter", group: g.key, code: r.code, name: r.name,
        text: (failed ? "Retake " : "Re-complete ") + r.code + " — " + r.name
      });
    });
    g.outstanding.forEach(r => actions.push({
      kind: "take", group: g.key, code: r.code, name: r.name,
      text: "Complete " + r.code + " — " + r.name
    }));
    if (g.isPool && g.remaining > 0) actions.push({
      kind: "pool", group: g.key,
      text: "Pick " + g.remaining + " more credits from " + g.name +
        " (" + g.openPool + " option" + (g.openPool === 1 ? "" : "s") + " still open)"
    });
    // an unfilled slot only matters while the group still needs credits —
    // if custom courses covered the requirement, the empty slot is cosmetic
    if (!g.satisfied && g.unfilledSlots.length) actions.push({
      kind: "slots", group: g.key,
      text: "Fill " + g.unfilledSlots.length + " empty slot" + (g.unfilledSlots.length === 1 ? "" : "s") +
        " in " + g.name + " (" + g.unfilledSlotCr + " cr)"
    });
  });

  return {
    status, groups, actions,
    templateLabel: t.label,
    earned: c.earned, total: t.total,
    totalRemaining: Math.max(0, t.total - c.earned),
    plannedTotal: groups.reduce((a, g) => a + g.planned, 0),
    gpa: c.gpa
  };
}
