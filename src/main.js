/* App entry point — owns state, view switching, and all event wiring.
 * Renderers are pure-ish components that receive the state; all mutations
 * happen here, followed by save() + re-render.
 */
import { load, save, blank, normalize, LSKEY } from "./services/storage.js";
import { exportBackup, sanitizeBackup } from "./services/backup.js";
import { CSV_TEMPLATE, mergeCsv } from "./services/csv-import.js?v=1.3.4";
import { mergeWorkbook } from "./services/spreadsheet-import.js?v=1.3.4";
import { DEMO } from "./services/demo-data.js";
import { TEMPLATES } from "./data/curriculum.js";
import { summarize } from "./engine/audit.js";
import { assessGraduation } from "./engine/eligibility.js";
import { suggestNextTerm, forecastGraduation } from "./engine/suggest.js";
import { renderOverview } from "./components/overview.js";
import { renderGraduation } from "./components/graduation.js";
import { renderChecklist } from "./components/checklist.js";
import { renderPlanner } from "./components/planner.js";
import { renderTools, updateToolsOutputs } from "./components/tools.js";
import { renderData } from "./components/datatab.js?v=1.3.4";
import { toast, flashSave } from "./components/ui.js";

const APP_VERSION = "1.3.4";

let S = load() || blank();
let currentView = "overview";

const RENDERERS = { overview: renderOverview, graduation: renderGraduation, checklist: renderChecklist, planner: renderPlanner, tools: renderTools, data: renderData };

function setView(v) {
  currentView = v;
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("is-on", b.dataset.view === v));
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("hidden", s.id !== "view-" + v));
  RENDERERS[v](S);
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
}
function renderView() { RENDERERS[currentView](S); }

function commit() { save(S); flashSave(); renderView(); }

function addCustom(group) {
  const k = "c-" + Date.now().toString(36);
  S.defs[k] = { group, code: "", name: "", credits: 3, custom: true };
  commit();
  const inp = document.querySelector('[data-d="code"][data-k="' + k + '"]');
  if (inp) inp.focus();
}

function loadDemo() {
  if (Object.keys(S.rows).length && !confirm("Replace your current data with the demo student?")) return;
  S = normalize(JSON.parse(JSON.stringify(DEMO)));
  commit();
  toast("Demo student loaded — all demo data is fictional");
}

function resetAll() {
  const n = Object.keys(S.rows).length;
  if (!confirm("Delete " + n + " course entries (grades/terms) and all custom courses stored in this browser? This cannot be undone.")) return;
  S = blank();
  commit();
  toast("Everything cleared");
}

function doExport() {
  const blob = new Blob([exportBackup(S)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "au-degree-audit-data.json";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  toast("Backup downloaded");
}

function downloadCsvTemplate() {
  const blob = new Blob([CSV_TEMPLATE], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "au-degree-audit-template.csv";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

async function importCsvFile(file) {
  let result;
  try {
    const extension = file.name.toLowerCase().split(".").pop();
    if (extension === "csv") result = mergeCsv(await file.text(), S);
    else if (extension === "xlsx" || extension === "xls") result = mergeWorkbook(await file.arrayBuffer(), S);
    else { toast("Choose a .csv, .xlsx, or .xls file"); return; }
  } catch { toast("Could not read that file"); return; }
  if (!result.ok) { toast("Course import rejected: " + result.reason); return; }
  const detail = result.skipped ? "\n" + result.skipped + " row(s) will be skipped." : "";
  const duplicate = result.duplicates ? "\n" + result.duplicates + " duplicate course row(s) will use the latest non-empty grade/term." : "";
  if (!confirm("Import " + result.imported + " course row(s) from " + file.name + "? Matching grades and terms will update; other audit data will be kept." + detail + duplicate)) return;
  S = result.state;
  commit();
  toast("Courses imported: " + result.imported + (result.skipped ? ", " + result.skipped + " skipped" : ""));
}

function applyImportedText(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch (e) { toast("Could not parse that JSON"); return false; }
  const res = sanitizeBackup(parsed);
  if (!res.ok) { toast("Import rejected: " + res.reason); return false; }
  S = res.value;
  commit();
  toast("Backup restored" + (res.dropped ? " — " + res.dropped + " invalid entries dropped" : ""));
  return true;
}

/* ---------- events ---------- */
document.addEventListener("change", e => {
  const t = e.target;
  if (t.classList.contains("c-grade")) {
    S.rows[t.dataset.k] = S.rows[t.dataset.k] || {};
    if (t.value) S.rows[t.dataset.k].grade = t.value; else delete S.rows[t.dataset.k].grade;
    commit();
  } else if (t.classList.contains("c-term")) {
    S.rows[t.dataset.k] = S.rows[t.dataset.k] || {};
    const v = (t.value || "").trim();
    if (v) S.rows[t.dataset.k].term = v.slice(0, 24); else delete S.rows[t.dataset.k].term;
    commit();
  } else if (t.dataset && t.dataset.d) {
    const d = S.defs[t.dataset.k];
    if (!d) return;
    const f = t.dataset.d;
    if (f === "credits") d.credits = Math.max(0, Math.min(30, parseInt(t.value, 10) || 0));
    else if (f === "code") d.code = (typeof t.value === "string" ? t.value : "").slice(0, 24);
    else if (f === "name") d.name = (typeof t.value === "string" ? t.value : "").slice(0, 120);
    commit();
  } else if (t.id === "plCapIn") {
    S.cap = Math.max(1, Math.min(30, parseInt(t.value, 10) || 18));
    commit();
  } else if (t.id === "twTarget") {
    S.target = Math.max(0, Math.min(4, parseFloat(t.value) || 0));
    save(S); flashSave(); updateToolsOutputs(S);
  } else if (t.id === "twRem" || t.id === "twCr" || t.id === "twAvg") {
    updateToolsOutputs(S);
  } else if (t.id === "daName") {
    S.name = t.value.slice(0, 80);
    save(S); flashSave();
  } else if (t.id === "daImportFile" && t.files && t.files[0]) {
    const r = new FileReader();
    r.onload = () => applyImportedText(r.result);
    r.readAsText(t.files[0]);
  } else if (t.id === "daImportCsv" && t.files && t.files[0]) {
    const file = t.files[0];
    t.value = "";
    importCsvFile(file);
  }
});

document.addEventListener("click", e => {
  const tab = e.target.closest(".tab");
  if (tab) { setView(tab.dataset.view); return; }
  const go = e.target.closest("[data-go]");
  if (go && RENDERERS[go.dataset.go]) { setView(go.dataset.go); return; }  const tpl = e.target.closest("[data-tpl]");
  if (tpl) { S.template = tpl.dataset.tpl; commit(); return; }
  const add = e.target.closest("[data-add]");
  if (add) { addCustom(add.dataset.add); return; }
  const rm = e.target.closest("[data-rm]");
  if (rm) {
    const k = rm.dataset.rm;
    if (confirm("Remove this course?")) { delete S.defs[k]; delete S.rows[k]; commit(); }
    return;
  }
  if (e.target.id === "plSugBtn") {
    const inp = document.getElementById("plSugTerm");
    const term = ((inp && inp.value) || "").trim().slice(0, 24);
    if (!term) { toast("Type a term label first — e.g. 1/2026"); return; }
    const sug = suggestNextTerm(S.template, S.rows, S.defs, S.cap);
    if (!sug.items.length) { toast("Nothing to suggest right now"); return; }
    sug.items.forEach(it => { S.rows[it.key] = S.rows[it.key] || {}; S.rows[it.key].term = term; });
    commit();
    toast("Planned " + sug.credits + " credits for term " + term);
    return;
  }
  if (e.target.id === "daExport") doExport();
  else if (e.target.id === "daCsvTemplate") downloadCsvTemplate();
  else if (e.target.id === "daImportBtn") applyImportedText(document.getElementById("daImportText").value);
  else if (e.target.id === "daDemo") loadDemo();
  else if (e.target.id === "daReset") resetAll();
});

/* ---------- debug/testing handle (also lets you poke at it from the console) ---------- */
window.AUDIT = {
  version: APP_VERSION,
  get state() { return S; },
  templates: TEMPLATES,
  summarize: () => summarize(S.template, S.rows, S.defs),
  assess: () => assessGraduation(S.template, S.rows, S.defs),
  suggest: () => suggestNextTerm(S.template, S.rows, S.defs, S.cap),
  forecast: () => forecastGraduation(S.template, S.rows, S.defs),
  loadDemo,
  doExport,
  applyImportedText
};


/* Install and cache the hosted app for offline use. The standalone file works
 * directly from disk and does not need a service worker. */
let installPrompt = null;
const installButton = document.getElementById("installApp");
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  if (installButton) installButton.hidden = false;
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  if (installButton) installButton.hidden = true;
});
if (installButton) installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.hidden = true;
});
if ((location.protocol === "https:" || location.hostname === "localhost") && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
}
setView("overview");



