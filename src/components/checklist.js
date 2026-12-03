/* Checklist view — the requirement template with per-course grade/term inputs. */
import { TEMPLATES } from "../data/curriculum.js";
import { buildRows, groupProgress, statusOf } from "../engine/audit.js";
import { esc, rowHTML } from "./ui.js";

export function renderChecklist(S) {
  const el = document.getElementById("clBody");
  const t = TEMPLATES[S.template];
  const all = buildRows(S.template, S.defs);

  const pills = '<div class="pillbar" role="tablist" aria-label="Concentration template">' +
    Object.values(TEMPLATES).map(x =>
      '<button class="pill' + (x.id === S.template ? ' is-on' : '') + '" type="button" data-tpl="' + x.id + '">' + x.label + ' · ' + x.total + ' cr</button>'
    ).join("") + '</div>';
  const banner = '<div class="banner">Template generated from the official BSCS 2019 graduation checklist (v1.2, Sep 2025). Course options can differ by intake year — always confirm with your advisor. Your changes are saved in this browser.</div>';

  const groupHTML = t.groups.map(g => {
    const ge = groupProgress(S.template, S.rows, S.defs, g.key);
    const p = Math.min(100, Math.round(ge.earned / g.req * 100));
    const rows = all.filter(r => r.group === g.key);
    const fixedRows = rows.filter(r => r.kind === "fixed");
    const poolRows = rows.filter(r => r.kind === "pool");
    const poolTaken = poolRows.filter(r => statusOf(S.rows[r.key]) !== "none");
    const poolRest = poolRows.filter(r => statusOf(S.rows[r.key]) === "none");
    const slotRows = rows.filter(r => r.kind === "slot" || r.kind === "custom");

    let body = fixedRows.map(r => rowHTML(r, S.rows)).join("");
    if (poolTaken.length) body += poolTaken.map(r => rowHTML(r, S.rows)).join("");
    if (g.pool && poolRest.length) {
      body += '<details class="pool"' + (poolTaken.length ? "" : " open") + '><summary>' + (poolTaken.length ? "Pool options not taken (" + poolRest.length + ")" : "Pool options (" + poolRest.length + ") — need " + Math.max(0, g.req - ge.earned) + " more credits here") + '</summary>' + poolRest.map(r => rowHTML(r, S.rows)).join("") + '</details>';
    }
    if (slotRows.length) body += slotRows.map(r => rowHTML(r, S.rows)).join("");
    if (ge.earned > g.req) body += '<p class="hint">+' + (ge.earned - g.req) + ' credits beyond the requirement — they still count toward your total.</p>';

    return '<section class="card" data-group="' + g.key + '">' +
      '<div class="card-head"><h3 class="card-title">' + esc(g.name) + '</h3><div class="card-note num">' + ge.earned + ' / ' + g.req + ' cr earned</div></div>' +
      '<div class="bar" style="margin:0 0 4px"><i style="width:' + p + '%"></i></div>' +
      '<p class="hint">' + esc(g.note) + '</p>' +
      '<div style="margin-top:6px">' + body + '</div>' +
      '<button class="addbtn no-print" type="button" data-add="' + g.key + '">+ Add a course to this group</button>' +
      '</section>';
  }).join("");

  el.innerHTML = pills + banner + groupHTML;
}
