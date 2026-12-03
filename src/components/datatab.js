/* Data view — identity, backup/restore, demo & reset. Actions live in main.js. */
import { esc } from "./ui.js";

export function renderData(S) {
  const el = document.getElementById("daBody");
  el.innerHTML =
    '<div class="card"><div class="card-head"><h3 class="card-title">Student name</h3></div>' +
      '<div class="f"><label for="daName">Shown on the Overview and when you print</label>' +
      '<input id="daName" value="' + esc(S.name) + '" placeholder="Your name" style="width:min(340px,100%)"></div></div>' +
    '<div class="card"><div class="card-head"><h3 class="card-title">Backup &amp; restore</h3></div>' +
      '<p class="hint" style="margin:0 0 12px">Export saves a JSON copy of everything (grades, terms, template, name). Import validates and restores it on any device or after clearing site data.</p>' +
      '<div class="frow"><button class="btn" id="daExport" type="button">Export JSON</button>' +
      '<label class="btn btn-ghost" style="cursor:pointer">Import file<input id="daImportFile" type="file" accept="application/json,.json" style="display:none"></label></div>' +
      '<div class="f" style="margin-top:14px"><label for="daImportText">…or paste JSON here</label>' +
      '<textarea id="daImportText" rows="4" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:8px;font-family:var(--mono);font-size:12.5px;background:var(--field)" placeholder="{ &quot;app&quot;: &quot;au-degree-audit&quot;, ... }"></textarea></div>' +
      '<div class="frow" style="margin-top:10px"><button class="btn btn-ghost" id="daImportBtn" type="button">Import pasted JSON</button></div></div>' +
    '<div class="card"><div class="card-head"><h3 class="card-title">Import courses from CSV or Excel</h3></div>' +
      '<p class="hint" style="margin:0 0 12px">Choose a .csv, .xlsx, or .xls transcript. Course Code (or Course No.) and Grade/Term are required; Course Name, Semester, Group, and Credits are optional. Excel workbooks can include separate concentration sheets; the sheet that matches your audit best is selected automatically. Review the import prompt to fill matching courses. Existing audit data is merged, not replaced. Add Group for unlisted electives (for example, free, otherelec, or concelec).</p>' +
      '<div class="frow"><label class="btn" style="cursor:pointer">Choose CSV or Excel file<input id="daImportCsv" type="file" accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" style="display:none"></label>' +
      '<button class="btn btn-ghost" id="daCsvTemplate" type="button">Download CSV template</button></div>' +
      '<p class="hint" style="margin:10px 0 0">If a course code appears more than once, the latest non-empty grade and term are used.</p></div>' +
    '<div class="card"><div class="card-head"><h3 class="card-title">Start over</h3></div>' +
      '<div class="frow"><button class="btn btn-ghost" id="daDemo" type="button">Load demo student</button>' +
      '<button class="btn btn-danger" id="daReset" type="button">Reset everything</button></div>' +
      '<p class="hint">The demo student is fictional data so you can see the tool filled in. Reset clears all grades stored in this browser — it warns you first and cannot be undone.</p></div>';
}
