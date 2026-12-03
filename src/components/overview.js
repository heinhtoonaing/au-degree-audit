/* Overview view — stats, per-group progress, target-GPA line, remaining work. */
import { TEMPLATES } from "../data/curriculum.js";
import { summarize, groupProgress, statusOf } from "../engine/audit.js";
import { neededAvg, maxReachableGpa, fmtGpa } from "../engine/gpa.js";
import { collectTerms } from "../engine/planner.js";
import { esc } from "./ui.js";

export function renderOverview(S) {
  const el = document.getElementById("ovBody");
  const t = TEMPLATES[S.template];
  const c = summarize(S.template, S.rows, S.defs);
  const rem = Math.max(0, t.total - c.earned);
  const pct = Math.min(100, Math.round(c.earned / t.total * 100));

  const hello = S.name ? "Hi " + esc(S.name.split(" ")[0]) + " — here's where you stand." : "Here's where you stand.";

  const plannedTerms = collectTerms(c.all, S.rows).filter(term => term.rows.some(r => statusOf(S.rows[r.key]) === "plan"));
  let nextVal = "—", nextSub = "no planned courses yet";
  if (plannedTerms.length) {
    nextVal = esc(plannedTerms[0].name);
    nextSub = plannedTerms[0].credits + " credits planned";
  }

  const gpaSub = c.gpa == null ? "set some grades in the Checklist" : "across " + c.gcr + " graded credits (TR excluded)";
  const remSub = c.graded ? (rem === 0 ? "every required credit is earned — congratulations!" : "keep going — you're " + pct + "% of the way there") : "start by marking completed courses";

  let targetHTML = "";
  if (c.gpa != null && rem > 0) {
    const need = neededAvg(c.qp100, c.gcr, rem, S.target);
    let line = "";
    if (need != null) {
      if (need <= 0) line = "Already secured — even straight F's from here keep you at or above " + fmtGpa(S.target) + ".";
      else if (need > 4) line = "Out of reach with " + rem + " credits left (you'd need a " + fmtGpa(need) + " average — max possible is " + fmtGpa(maxReachableGpa(c.qp100, c.gcr, rem)) + ").";
      else line = "To finish with a <b>" + fmtGpa(S.target) + "</b> cumulative GPA, average about <b>" + fmtGpa(need) + "</b> per course over the remaining <b>" + rem + "</b> credits.";
    }
    if (line) targetHTML = '<div class="card no-print"><div class="card-head"><h3 class="card-title">Target: ' + fmtGpa(S.target) + ' GPA</h3></div><p class="hint" style="margin:0">' + line + '</p></div>';
  }

  const hasActivity = Object.values(S.rows || {}).some(row => row && (row.grade || row.term));
  const gettingStarted = hasActivity ? "" :
    '<section class="setup-card" aria-labelledby="setupTitle">' +
      '<div class="setup-copy"><span class="setup-kicker">YOUR DEGREE, AT A GLANCE</span>' +
        '<h3 id="setupTitle">Let’s set up your audit</h3>' +
        '<p>Choose your concentration, add completed courses, and map out what comes next. Your progress saves in this browser.</p>' +
        '<div class="setup-choices" aria-label="Choose concentration">' +
          Object.values(TEMPLATES).map(x => '<button class="setup-choice' + (x.id === S.template ? ' is-on' : '') + '" type="button" data-tpl="' + x.id + '" aria-pressed="' + (x.id === S.template) + '">' + esc(x.label) + '</button>').join("") +
        '</div>' +
      '</div>' +
      '<div class="setup-actions">' +
        '<button class="setup-action primary" type="button" data-go="checklist"><span class="setup-step">01</span><span><strong>Add completed courses</strong><small>Enter grades and terms in your checklist</small></span><span class="setup-arrow" aria-hidden="true">↗</span></button>' +
        '<button class="setup-action" type="button" data-go="data"><span class="setup-step">02</span><span><strong>Bring your existing data</strong><small>Import a backup or explore sample data</small></span><span class="setup-arrow" aria-hidden="true">↗</span></button>' +
        '<div class="setup-private"><span aria-hidden="true">●</span> Private by default · saved on this device</div>' +
      '</div>' +
    '</section>';
  const cats = t.groups.map(g => {
    const ge = groupProgress(S.template, S.rows, S.defs, g.key);
    const p = Math.min(100, Math.round(ge.earned / g.req * 100));
    const leftCr = Math.max(0, g.req - ge.earned);
    const leftTxt = leftCr === 0 ? "complete" : (ge.planned ? leftCr + " cr left · " + ge.planned + " cr planned" : leftCr + " cr left");
    return '<div class="cat"><div class="cat-top"><span class="cat-name">' + esc(g.name) + '</span><span class="cat-cr num">' + ge.earned + " / " + g.req + " cr · " + leftTxt + '</span></div><div class="bar"><i style="width:' + p + '%"></i></div></div>';
  }).join("");

  const remRows = c.all.filter(r => { const s = statusOf(S.rows[r.key], r); return s === "none" || s === "plan" || s === "fail" || s === "w"; });
  const fixedLeft = remRows.filter(r => r.kind !== "pool");
  const remHTML = fixedLeft.length
    ? fixedLeft.map(r => {
        const s = statusOf(S.rows[r.key], r);
        const chip = s === "plan" ? '<span class="card-note">· planned</span>' : (s === "fail" ? '<span class="card-note" style="color:var(--bad)">· needs retake</span>' : "");
        return '<div class="rem-item"><span class="c-code">' + esc(r.code || "(course to fill)") + '</span><span style="flex:1">' + esc(r.name || "Empty elective slot — fill it in the Checklist") + '</span>' + chip + '</div>';
      }).join("")
    : '<p class="hint">No remaining fixed courses — check whether you still need pool/slot credits below.</p>';
  const poolHTML = t.groups.filter(g => g.pool).map(g => {
    const ge = groupProgress(S.template, S.rows, S.defs, g.key);
    if (ge.earned >= g.req) return "";
    return '<div class="rem-item"><span class="c-code">' + (g.key === "ge" ? "GE pool" : "concentration pool") + '</span><span style="flex:1">Pick <b>' + (g.req - ge.earned) + ' more credits</b> from ' + esc(g.name) + '</span></div>';
  }).join("");

  el.innerHTML =
    '<p class="lede" style="margin-bottom:18px">' + hello + '</p>' +
    gettingStarted +
    '<div class="statgrid">' +
      '<div class="stat"><div class="stat-label">Cumulative GPA</div><div class="stat-value num">' + fmtGpa(c.gpa) + '</div><div class="stat-sub">' + gpaSub + '</div></div>' +
      '<div class="stat"><div class="stat-label">Credits earned</div><div class="stat-value num">' + c.earned + ' / ' + t.total + '</div><div class="bar"><i style="width:' + pct + '%"></i></div><div class="stat-sub">' + t.label + ' · 2019 curriculum</div></div>' +
      '<div class="stat"><div class="stat-label">Credits remaining</div><div class="stat-value num">' + rem + '</div><div class="stat-sub">' + remSub + '</div></div>' +
      '<div class="stat"><div class="stat-label">Next planned term</div><div class="stat-value num">' + nextVal + '</div><div class="stat-sub">' + nextSub + '</div></div>' +
    '</div>' +
    '<div class="card"><div class="card-head"><h3 class="card-title">Requirements by group</h3><div class="card-note">' + t.label + '</div></div><div class="cats">' + cats + '</div></div>' +
    targetHTML +
    '<div class="card"><div class="card-head"><h3 class="card-title">Still to complete</h3><div class="card-note num">' + remRows.length + ' courses listed</div></div><div class="remgrid">' + remHTML + poolHTML + '</div></div>';
}

