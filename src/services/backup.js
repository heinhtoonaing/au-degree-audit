/* Backup service — versioned export + validating import.
 * sanitizeBackup() is the only entry point for imported data; it runs every
 * record through storage.normalize() and reports how many entries were
 * rejected so the UI can tell the user what happened.
 */
import { SCHEMA_VERSION, APP_ID, normalize } from "./storage.js";

export function exportBackup(s) {
  return JSON.stringify({ ...s, app: APP_ID, v: SCHEMA_VERSION, exportedAt: new Date().toISOString() }, null, 2);
}

/**
 * Validate + sanitize a parsed backup object.
 * Returns { ok:true, value, dropped } or { ok:false, reason }.
 */
export function sanitizeBackup(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "Backup must be a JSON object" };
  }
  if (typeof raw.rows !== "object" || raw.rows === null || Array.isArray(raw.rows)) {
    return { ok: false, reason: "'rows' is missing or malformed" };
  }
  if (typeof raw.defs !== "object" || raw.defs === null || Array.isArray(raw.defs)) {
    return { ok: false, reason: "'defs' is missing or malformed" };
  }
  if (raw.v != null && raw.v > SCHEMA_VERSION) {
    return { ok: false, reason: "Backup was made by a newer app version (schema v" + raw.v + ")" };
  }
  const value = normalize({
    template: raw.template,
    name: raw.name,
    target: raw.target,
    cap: raw.cap,
    rows: raw.rows,
    defs: raw.defs
  });
  // count raw entries that did NOT survive sanitization (normalize may also
  // add seeded slot rows, so we must not diff raw vs clean key counts)
  const rejected = (rawMap, cleanMap) =>
    Object.keys(rawMap).filter(k => !(k in cleanMap)).length;
  const dropped = rejected(raw.rows, value.rows) + rejected(raw.defs, value.defs);
  return { ok: true, value, dropped };
}
