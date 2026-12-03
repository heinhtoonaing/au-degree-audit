/* GPA tools view — target-GPA calculator, projection, scale reference. */
import { SCALE } from "../data/grade-scale.js";
import { TEMPLATES } from "../data/curriculum.js";
import { summarize } from "../engine/audit.js";
import { neededAvg, projectedGpa, maxReachableGpa, fmtGpa } from "../engine/gpa.js";

export function renderTools(S) {
  const el = document.getElementById("twBody");
  const c = summarize(S.template, S.rows, S.defs);
  const t = TEMPLATES[S.template];
  const rem = Math.max(0, t.total - c.earned);

  const scaleRows = Object.keys(SCALE).map(g =>
    '<tr><td>' + g + '</td><td class="num">' + SCALE[g].toFixed(2) + '</td></tr>').join("") +
    '<tr><td>TR</td><td class="num">transfer</td></tr>' +
    '<tr><td>W</td><td class="num">withdrawn</td></tr>';

  el.innerHTML =
    '<div class="card"><div class="card-head"><h3 class="card-title">What do I need for my target GPA?</h3></div>' +
      '<div class="frow">' +
        '<div class="f"><label for="twTarget">Target cumulative GPA</label><input id="twTarget" type="number" step="0.01" min="0" max="4" value="' + S.target + '" style="width:120px"></div>' +
        '<div class="f"><label for="twRem">Credits remaining (default: required − earned)</label><input id="twRem" type="number" min="0" max="200" value="' + rem + '" style="width:120px"></div>' +
      '</div><div class="out" id="twTargetOut"></div></div>' +
    '<div class="card"><div class="card-head"><h3 class="card-title">If next term goes well…</h3></div>' +
      '<div class="frow">' +
        '<div class="f"><label for="twCr">Credits you will take</label><input id="twCr" type="number" min="0" max="30" value="12" style="width:120px"></div>' +
        '<div class="f"><label for="twAvg">Average grade value you expect</label><input id="twAvg" type="number" step="0.01" min="0" max="4" value="3.00" style="width:120px"></div>' +
      '</div><div class="out" id="twProjOut"></div></div>' +
    '<div class="card"><div class="card-head"><h3 class="card-title">Grade scale & rules used here</h3><div class="card-note">from the official checklist (Setting sheet)</div></div>' +
      '<div class="table-scroll"><table class="scale"><thead><tr><th>Grade</th><th>Value</th></tr></thead><tbody>' + scaleRows + '</tbody></table></div>' +
      '<ul class="rules">' +
        '<li>GPA = Σ(grade value × course credits) ÷ graded credits, shown to 2 decimals.</li>' +
        '<li>TR (transfer) courses earn credits but are excluded from GPA — including the target-GPA math.</li>' +
        '<li>W (withdrawn) and empty grades earn no credit and are excluded from GPA.</li>' +
        '<li>Grades A through D earn credits; F earns none but counts 0.00 in GPA.</li>' +
        '<li>Retaken courses: the tool keeps one grade per course — edit it to your latest attempt.</li>' +
      '</ul></div>';

  updateToolsOutputs(S);
}

/** Recompute both tool outputs from the current inputs + state. */
export function updateToolsOutputs(S) {
  const c = summarize(S.template, S.rows, S.defs);
  const targetOut = document.getElementById("twTargetOut");
  const projOut = document.getElementById("twProjOut");
  if (!targetOut || !projOut) return;

  const target = Math.max(0, Math.min(4, parseFloat(document.getElementById("twTarget").value) || 0));
  const rem = Math.max(0, parseInt(document.getElementById("twRem").value, 10) || 0);
  if (c.gpa == null) {
    targetOut.textContent = "Add some grades in the Checklist first, so there is a starting GPA.";
    projOut.textContent = "Add some grades in the Checklist first, so there is a starting GPA.";
    return;
  }
  const need = neededAvg(c.qp100, c.gcr, rem, target);
  let line;
  if (need == null) line = "No remaining credits entered — your cumulative GPA would stay " + fmtGpa(c.gpa) + ".";
  else if (need <= 0) line = "Already secured: even 0.00 from here keeps you at or above " + fmtGpa(target) + ".";
  else if (need > 4) line = "Not reachable — you would need a " + fmtGpa(need) + " average, but the best possible on " + rem + " credits is " + fmtGpa(maxReachableGpa(c.qp100, c.gcr, rem)) + ".";
  else line = "Average <b>" + fmtGpa(need) + "</b> over the next " + rem + " credits to graduate at <b>" + fmtGpa(target) + "</b>.";
  targetOut.innerHTML = line;

  const cr = Math.max(0, parseInt(document.getElementById("twCr").value, 10) || 0);
  const avg = Math.max(0, Math.min(4, parseFloat(document.getElementById("twAvg").value) || 0));
  projOut.innerHTML = "Averaging <b>" + fmtGpa(avg) + "</b> over " + cr + " credits moves your cumulative GPA to <b>" + fmtGpa(projectedGpa(c.qp100, c.gcr, cr, avg)) + "</b>.";
}
