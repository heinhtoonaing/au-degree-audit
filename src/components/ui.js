/* Shared UI helpers: escaping, small widgets, one course row renderer. */
import { GRADE_LIST } from "../data/grade-scale.js";
import { statusOf } from "../engine/audit.js";

export function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, m =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

let toastT;
export function toast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove("show"), 2600);
}

export function flashSave() {
  const el = document.getElementById("saveState");
  if (!el) return;
  el.textContent = "saved ✓";
  el.classList.add("flash");
  clearTimeout(flashSave._t);
  flashSave._t = setTimeout(() => { el.textContent = "saved locally"; el.classList.remove("flash"); }, 1600);
}

export function gradeOptions(v) {
  return GRADE_LIST.map(g => '<option value="' + g + '"' + (g === v ? " selected" : "") + '>' + (g || "— grade —") + '</option>').join("");
}

const DOT = { done: "done", tr: "tr", plan: "plan", fail: "fail", w: "w", none: "none" };

/** One checklist/planner course row. `r` from buildRows(), `rows` = state.rows. */
export function rowHTML(r, rows) {
  const st = rows[r.key] || {};
  const grade = st.grade || "", term = st.term || "";
  const dot = DOT[statusOf(st, r)] || "none";
  const key = esc(r.key);
  const gradeSel = '<select class="c-grade" data-k="' + key + '" aria-label="Grade">' + gradeOptions(grade) + '</select>';
  const termIn = '<input class="c-term" data-k="' + key + '" value="' + esc(term) + '" placeholder="term" aria-label="Term">';

  if (r.kind === "slot" || r.kind === "custom") {
    return '<div class="check-row">' +
      '<span class="dot ' + dot + '"></span>' +
      '<span class="c-code"><input class="d-in d-code" data-d="code" data-k="' + key + '" value="' + esc(r.code) + '" placeholder="CODE" aria-label="Course code" style="width:100%"></span>' +
      '<span class="c-title"><input class="d-in" data-d="name" data-k="' + key + '" value="' + esc(r.name) + '" placeholder="' + (r.kind === "custom" ? "Course title" : "Course title — fill this slot") + '" aria-label="Course title" style="width:100%"></span>' +
      '<span class="c-cr"><input class="d-in num" data-d="credits" data-k="' + key + '" value="' + r.credits + '" inputmode="numeric" aria-label="Credits" style="width:100%"></span>' +
      '<span class="c-ctrl">' + gradeSel + termIn + (r.kind === "custom" ? '<button class="rm no-print" type="button" data-rm="' + key + '" aria-label="Remove course">✕</button>' : "") + '</span>' +
      '</div>';
  }
  return '<div class="check-row">' +
    '<span class="dot ' + dot + '"></span>' +
    '<span class="c-code">' + esc(r.code) + '</span>' +
    '<span class="c-title">' + esc(r.name) + '</span>' +
    '<span class="c-cr num">' + r.credits + '</span>' +
    '<span class="c-ctrl">' + gradeSel + termIn + '</span>' +
    '</div>';
}
