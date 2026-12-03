/* Storage service — schema versioning, normalization, localStorage persistence.
 * Everything a user can import or hand-edit passes through normalize(), which
 * acts as the security boundary: unknown fields are dropped, strings are
 * length-clamped, numbers bounded, and record keys restricted to a safe
 * pattern (they get embedded into HTML attributes and querySelectors).
 */
import { TEMPLATES, GROUP_KEYS, SLOT_GROUPS } from "../data/curriculum.js";
import { GRADE_LIST } from "../data/grade-scale.js";

export const LSKEY = "au-degree-audit-v1";
export const SCHEMA_VERSION = 1;
export const APP_ID = "au-degree-audit";

/** Keys are used in HTML attributes and querySelector calls — allow-list them. */
export const KEY_RE = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,63}$/;

function str(v, max) { return typeof v === "string" ? v.slice(0, max) : ""; }
function clampNum(v, min, max, dflt) { const n = +v; return isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt; }
function clampInt(v, min, max, dflt) { const n = parseInt(v, 10); return isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt; }

export function blank() {
  return seedSlots({ v: SCHEMA_VERSION, app: APP_ID, template: "ids", name: "", target: 2, cap: 18, rows: {}, defs: {} });
}

/** Create any missing elective slot rows (shared by both templates). */
export function seedSlots(s) {
  Object.entries(SLOT_GROUPS).forEach(([group, n]) => {
    for (let i = 1; i <= n; i++) {
      const k = group + ":slot:" + i;
      if (!s.defs[k]) s.defs[k] = { group, code: "", name: "", credits: 3, custom: false };
    }
  });
  return s;
}

function validRowEntry(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const e = {};
  if (typeof v.grade === "string" && v.grade !== "" && GRADE_LIST.includes(v.grade)) e.grade = v.grade;
  if (typeof v.term === "string" && v.term.trim()) e.term = v.term.slice(0, 24);
  return (e.grade || e.term) ? e : null;
}

function validDefEntry(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  if (!GROUP_KEYS.includes(v.group)) return null;
  return {
    group: v.group,
    code: str(v.code, 24),
    name: str(v.name, 120),
    credits: clampInt(v.credits, 0, 30, 3),
    custom: !!v.custom
  };
}

function cleanMap(map, fn) {
  const out = {};
  if (!map || typeof map !== "object") return out;
  for (const [k, v] of Object.entries(map)) {
    if (!KEY_RE.test(k)) continue;
    const cleaned = fn(v);
    if (cleaned) out[k] = cleaned;
  }
  return out;
}

/** Coerce any state-like object into a valid, safe state object. */
export function normalize(s) {
  if (!s || typeof s !== "object") return blank();
  s.v = SCHEMA_VERSION;
  s.app = APP_ID;
  s.template = TEMPLATES[s.template] ? s.template : "ids";
  s.name = str(s.name, 80);
  s.target = clampNum(s.target, 0, 4, 2);
  // a missing/zero credit-load line means "unset", not "warn at 1 credit"
  s.cap = (isFinite(+s.cap) && +s.cap >= 1) ? Math.min(30, Math.round(+s.cap)) : 18;
  s.rows = cleanMap(s.rows, validRowEntry);
  s.defs = cleanMap(s.defs, validDefEntry);
  return seedSlots(s);
}

export function load() {
  try {
    const raw = localStorage.getItem(LSKEY);
    if (!raw) return null;
    return normalize(JSON.parse(raw));
  } catch (e) { return null; }
}

export function save(s) {
  try { localStorage.setItem(LSKEY, JSON.stringify(s)); } catch (e) { /* storage full/blocked — app still works in-memory */ }
}
