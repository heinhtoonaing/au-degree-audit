/* Planner view — suggestions, forecast, terms with credit loads + unscheduled work. */
import { summarize } from "../engine/audit.js";
import { collectTerms, unscheduledRows, overLoad } from "../engine/planner.js";
import { suggestNextTerm, forecastGraduation, nextTermLabel } from "../engine/suggest.js";
import { esc, rowHTML } from "./ui.js";

export function renderPlanner(S) {
  const el = document.getElementById("plBody");
  const c = summarize(S.template, S.rows, S.defs);
  const terms = collectTerms(c.all, S.rows);
  const sug = suggestNextTerm(S.template, S.rows, S.defs, S.cap);
  const fc = forecastGraduation(S.template, S.rows, S.defs);
  const nxt = nextTermLabel(c.all, S.rows);

  const sugIcon = k => k === "retake" ? "↻" : k === "slot" ? "☐" : k === "pool" ? "☰" : "•";
  const suggestHTML =
    '<section class="card"><div class="card-head"><h3 class="card-title">Suggested next term</h3>' +
    '<div class="card-note num">' + (sug.items.length ? sug.items.length + " course" + (sug.items.length === 1 ? "" : "s") + " · " + sug.credits + " cr" : "nothing to add") + '</div></div>' +
    (sug.items.length
      ? '<div class="remgrid">' + sug.items.map(it =>
          '<div class="rem-item"><span class="act-k">' + sugIcon(it.kind) + '</span>' +
          '<span style="flex:1">' + esc(it.code || "(unnamed elective slot)") + (it.name ? " — " + esc(it.name) : "") +
          ' <span class="card-note">' + esc(it.why) + '</span></span>' +
          '<span class="card-note num">' + it.credits + ' cr</span></div>').join("") + '</div>' +
        '<div class="frow" style="margin-top:12px"><div class="f"><label for="plSugTerm">Plan these for term</label>' +
        '<input id="plSugTerm" class="d-in" value="' + esc(nxt || "1/2026") + '" style="width:120px"></div>' +
        '<button id="plSugBtn" class="btn btn-sm" type="button">Plan these</button></div>'
      : '<p class="hint" style="margin:0">' + (sug.done
          ? "Every requirement is met — nothing left to schedule."
          : sug.stillNeeded
            ? "Nothing fits under your " + S.cap + "-credit warning line. Raise the line above, or schedule the remaining courses across later terms yourself."
            : "Everything required is already scheduled — nothing to suggest.") + '</p>') +
    (sug.stillNeeded > 0 && sug.items.length ? '<p class="hint">' + sug.stillNeeded + ' more credits of requirements still need a later term.</p>' : "") +
    '<p class="hint">Suggestions only reflect what the checklist still requires — the order is the template order, not academic sequencing, and prerequisites are not modeled. Confirm course availability and sequencing with your advisor. Retakes keep their F/W until you edit the grade after the retake.</p>' +
    '</section>';

  const forecastHTML =
    '<section class="card"><div class="card-head"><h3 class="card-title">Graduation forecast</h3>' +
    '<div class="card-note num">' + (fc.done ? "completes " + esc(fc.done) : fc.stillUnplanned + " cr unplanned") + '</div></div>' +
    (fc.steps.length
      ? '<div class="remgrid">' + fc.steps.map(st =>
          '<div class="rem-item"><span class="act-k">▸</span><span style="flex:1">Term <b>' + esc(st.name) + '</b>' +
          ' <span class="card-note">' + st.load + ' cr planned</span></span>' +
          '<span class="card-note num">' + st.cum + ' / ' + fc.total + ' cr' + (st.completes ? " · ✓ complete" : "") + '</span></div>').join("") + '</div>'
      : '<p class="hint" style="margin:0">No future terms planned yet — use the suggestion above or type terms in the Checklist.</p>') +
    '<p class="hint">' + (fc.done
      ? 'Projected to finish the checklist in <b>Term ' + esc(fc.done) + '</b> — assuming every planned course is passed.'
      : 'The current plan leaves <b>' + fc.stillUnplanned + ' credits</b> of requirements unscheduled. Planned courses beyond a group\u2019s requirement don\u2019t close other groups\u2019 gaps — each group must reach its own credits.') +
    ' Loads count courses marked as planned; a retake enters the forecast once you regrade it after the retake.</p>' +
    '</section>';

  const termsHTML = terms.length
    ? terms.map(term => {
        const warn = overLoad(term, S.cap);
        return '<section class="card"><div class="term-head"><h3 class="term-title">Term ' + esc(term.name) + '</h3>' +
          '<span class="term-cred num' + (warn ? ' warn' : '') + '">' + term.credits + ' credits' + (warn ? ' · above your ' + S.cap + ' cr warning line' : '') + '</span></div>' +
          '<div class="tlist">' + term.rows.map(r => rowHTML(r, S.rows)).join("") + '</div></section>';
      }).join("")
    : '<div class="card"><p class="hint" style="margin:0">Nothing planned yet. Use the suggestion above, or type a term on any course — e.g. <code>1/2026</code> — in the Checklist.</p></div>';

  const unplanned = unscheduledRows(c.all, S.rows);
  const unplannedHTML = '<section class="card"><div class="card-head"><h3 class="card-title">Not yet scheduled</h3><div class="card-note num">' + unplanned.length + ' courses</div></div>' +
    (unplanned.length
      ? '<div class="tlist">' + unplanned.map(r => rowHTML(r, S.rows)).join("") + '</div><p class="hint">Type a term next to a course to schedule it. Courses with a grade but no term are kept as completed history.</p>'
      : '<p class="hint" style="margin:0">Everything is scheduled or completed.</p>') +
    '</section>';

  el.innerHTML =
    suggestHTML +
    forecastHTML +
    '<div class="card"><div class="card-head"><h3 class="card-title">Load warning</h3></div>' +
      '<div class="frow"><div class="f"><label for="plCapIn">Warn above this many credits per term</label>' +
      '<input id="plCapIn" type="number" min="1" max="30" value="' + S.cap + '" style="width:120px"></div></div>' +
      '<p class="hint">This is only a personal reminder — the tool does not know the official maximum course load for your intake. Check the university catalog.</p></div>' +
    termsHTML + unplannedHTML;
}
