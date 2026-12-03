/* Graduation view — eligibility status, per-group gaps, concrete action list.
 * Every claim is grounded in the checklist template; university-side clearance
 * is explicitly out of scope (see banner text).
 */
import { assessGraduation } from "../engine/eligibility.js";
import { fmtGpa } from "../engine/gpa.js";
import { esc } from "./ui.js";

const STATUS = {
  "eligible": {
    cls: "ok", title: "Requirements met",
    body: "Every requirement group has reached its credits. Final graduation clearance is the university's official process (GPA minimums, residency rules, paperwork) — book the graduation check with your advisor."
  },
  "on-track": {
    cls: "go", title: "On track",
    body: "What's left is covered by the terms you've planned. Keep the grades up — a failed planned course opens the gap again."
  },
  "gaps": {
    cls: "warn", title: "Not on track yet",
    body: "Some remaining requirements have no plan yet. Work through the list below and schedule courses in the Planner."
  }
};

export function renderGraduation(S) {
  const el = document.getElementById("grBody");
  const a = assessGraduation(S.template, S.rows, S.defs);
  const st = STATUS[a.status];

  const banner =
    '<div class="gstatus ' + st.cls + '">' +
      '<h3>' + st.title + ' · ' + esc(a.templateLabel) + '</h3>' +
      '<p>' + st.body + '</p>' +
      '<div class="statgrid gnums">' +
        '<div class="stat"><div class="stat-label">Credits earned</div><div class="stat-value num">' + a.earned + ' / ' + a.total + '</div></div>' +
        '<div class="stat"><div class="stat-label">Still required</div><div class="stat-value num">' + a.totalRemaining + '</div><div class="stat-sub">' + a.plannedTotal + ' cr planned</div></div>' +
        '<div class="stat"><div class="stat-label">Cumulative GPA</div><div class="stat-value num">' + fmtGpa(a.gpa) + '</div><div class="stat-sub">advisory only — confirm the official minimum with your advisor</div></div>' +
      '</div>' +
    '</div>';

  const groupCards = a.groups.map(g => {
    const p = Math.min(100, Math.round(g.earned / g.req * 100));
    const lines = [];
    if (g.satisfied) {
      lines.push('<b>Requirement met</b> — ' + g.earned + ' / ' + g.req + ' cr' +
        (g.earned > g.req ? ' (' + (g.earned - g.req) + ' cr beyond the requirement still count toward your total)' : ''));
    } else {
      if (g.retakes.length) lines.push('<b>Not passed — retake needed:</b> ' + g.retakes.map(r => esc(r.code || "(unnamed)")).join(", "));
      if (g.outstanding.length) {
        const codes = g.outstanding.map(r => esc(r.code));
        const shown = codes.slice(0, 6).join(", ") + (codes.length > 6 ? " … +" + (codes.length - 6) + " more" : "");
        lines.push('<b>Outstanding required courses:</b> ' + shown);
      }
      if (g.isPool && g.remaining > 0) lines.push('<b>' + g.remaining + ' cr from the pool</b> — ' + g.openPool + ' option' + (g.openPool === 1 ? "" : "s") + ' open');
      if (g.unfilledSlots.length) lines.push('<b>' + g.unfilledSlots.length + ' slot' + (g.unfilledSlots.length === 1 ? "" : "s") + ' unfilled</b> (' + g.unfilledSlotCr + ' cr) — name the courses in the Checklist');
      if (g.planned > 0) lines.push('<b>' + g.planned + ' cr planned</b>' + (g.onTrack ? ' — covers this group' : ' — not enough to cover this group yet'));
    }
    return '<section class="card">' +
      '<div class="card-head"><h3 class="card-title">' + esc(g.name) + '</h3><div class="card-note num">' + g.earned + ' / ' + g.req + ' cr' + (g.satisfied ? ' ✓' : '') + '</div></div>' +
      '<div class="bar" style="margin:0 0 4px"><i style="width:' + p + '%"></i></div>' +
      lines.map(l => '<p class="hint">' + l + '</p>').join("") +
      '</section>';
  }).join("");

  const actionIcons = { retake: "↻", reenter: "↻", take: "•", pool: "☰", slots: "☐" };
  const actionsHTML = a.actions.length
    ? '<section class="card"><div class="card-head"><h3 class="card-title">To graduate you still need</h3><div class="card-note num">' + a.actions.length + ' item' + (a.actions.length === 1 ? "" : "s") + '</div></div>' +
      '<div class="actlist">' + a.actions.map(x =>
        '<div class="rem-item"><span class="act-k">' + (actionIcons[x.kind] || "•") + '</span><span style="flex:1">' + esc(x.text) + '</span><span class="card-note">' + x.kind + '</span></div>'
      ).join("") + '</div></section>'
    : '<section class="card"><p class="hint" style="margin:0">Nothing left on the checklist — see the status above.</p></section>';

  el.innerHTML =
    banner +
    actionsHTML +
    groupCards +
    '<div class="card"><p class="hint" style="margin:0">Eligibility here covers only the course &amp; credit requirements of the official checklist template. It does not include university clearance steps (minimum GPA per policy, residency, application) — always confirm with your academic advisor.</p></div>';
}
