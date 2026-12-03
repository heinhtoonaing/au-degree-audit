import { GRADE_LIST } from "../data/grade-scale.js";
import { buildRows } from "../engine/audit.js";

function parseTable(text, delimiter) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === "") quoted = true;
    else if (ch === delimiter) { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += ch;
  }
  row.push(field);
  if (row.some(cell => cell.trim()) || rows.length === 0) rows.push(row);
  return rows;
}

function selectDelimiter(text) {
  const candidates = [",", ";", "\t"];
  return candidates.reduce((best, delimiter) =>
    parseTable(text.slice(0, text.indexOf("\n") < 0 ? text.length : text.indexOf("\n")), delimiter)[0].length >
      parseTable(text.slice(0, text.indexOf("\n") < 0 ? text.length : text.indexOf("\n")), best)[0].length
      ? delimiter : best, ",");
}

const headerKey = value => String(value || "").replace(/^\uFEFF/, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const cleanCode = value => String(value || "").toUpperCase().replace(/\s+/g, "").slice(0, 24);
const groupKey = value => {
  const key = headerKey(value);
  if (["ge", "general", "generaleducation", "generaleducationcourses", "ageneraleducation"].includes(key)) return "ge";
  if (["basic", "basiccourses", "specializedbasiccourses", "bspecializedbasiccourses", "core"].includes(key)) return "basic";
  if (["majorreq", "majorrequired", "majorrequiredcourses"].includes(key)) return "majorreq";
  if (["concelec", "concentration", "concentrationelectives", "group1a", "group1b", "majorconcentrationelectives"].includes(key)) return "concelec";
  if (["otherelec", "othermajorelective", "othermajorelectives", "othermajorelectivecourses", "group2"].includes(key)) return "otherelec";
  if (["free", "freeelective", "freeelectives", "freeelectivecourses", "cfreeelectivecourses"].includes(key)) return "free";
  return "";
};

const COURSE_HEADERS = ["coursecode", "courseid", "subjectcode", "code", "courseno", "coursenumber", "subjectnumber"];
const GRADE_HEADERS = ["grade", "finalgrade", "lettergrade", "result"];
const TERM_HEADERS = ["term", "semester", "semesterterm", "academicterm", "semesteryear"];
const NAME_HEADERS = ["coursename", "subjectname", "title", "name"];
const GROUP_HEADERS = ["group", "coursegroup", "electivegroup", "requirementgroup", "category", "requirement"];
const CREDIT_HEADERS = ["credits", "credit", "credithours", "unit", "units"];
const KIND_ORDER = { fixed: 0, pool: 1, custom: 2, slot: 3 };

const columnIndex = (header, names) => header.findIndex(cell => names.includes(headerKey(cell)));
const valueAt = (row, index) => index < 0 ? "" : String(row[index] || "").trim();

/** Merge a header-based student transcript CSV into the current audit state. */
export function mergeCsv(text, current) {
  if (typeof text !== "string" || text.length > 1_000_000) return { ok: false, reason: "CSV file is empty or larger than 1 MB" };
  const source = text.replace(/^\uFEFF/, "").trim();
  if (!source) return { ok: false, reason: "CSV file is empty" };
  const rows = parseTable(source, selectDelimiter(source));
  if (rows.length < 2) return { ok: false, reason: "CSV needs a header row and at least one course row" };
  const headerRow = rows.slice(0, 10).findIndex(row =>
    columnIndex(row, COURSE_HEADERS) >= 0 &&
    (columnIndex(row, GRADE_HEADERS) >= 0 || columnIndex(row, TERM_HEADERS) >= 0)
  );
  if (headerRow < 0) return { ok: false, reason: "Could not find a Course Code and Grade/Term header in the first 10 rows" };

  const header = rows[headerRow];
  const codeCol = columnIndex(header, COURSE_HEADERS);
  const gradeCol = columnIndex(header, GRADE_HEADERS);
  const termCol = columnIndex(header, TERM_HEADERS);
  const nameCol = columnIndex(header, NAME_HEADERS);
  const groupCol = columnIndex(header, GROUP_HEADERS);
  const creditCol = columnIndex(header, CREDIT_HEADERS);
  if (codeCol < 0) return { ok: false, reason: "Add a Course Code column (or Code / Subject Code)" };
  if (gradeCol < 0 && termCol < 0) return { ok: false, reason: "Add a Grade or Term column" };
  if (rows.length > 501) return { ok: false, reason: "CSV has more than 500 course rows" };

  // A course has one grade in this app. If the CSV lists retakes, the last
  // non-empty grade/term for that code represents the latest attempt.
  const records = new Map();
  let skipped = 0, duplicates = 0;
  for (let i = headerRow + 1; i < rows.length; i++) {
    const row = rows[i];
    const code = cleanCode(valueAt(row, codeCol));
    if (!code) continue;
    const rawGrade = valueAt(row, gradeCol).toUpperCase();
    const term = valueAt(row, termCol).slice(0, 24);
    if (rawGrade && !GRADE_LIST.includes(rawGrade)) { skipped++; continue; }
    if (!rawGrade && !term) { skipped++; continue; }
    const record = {
      code,
      grade: rawGrade,
      term,
      name: valueAt(row, nameCol).slice(0, 120),
      group: groupKey(valueAt(row, groupCol)),
      credits: Math.max(0, Math.min(30, parseInt(valueAt(row, creditCol), 10) || 3)),
      rowNumber: i + 1
    };
    if (records.has(code)) {
      duplicates++;
      const previous = records.get(code);
      records.set(code, {
        ...previous,
        ...record,
        grade: record.grade || previous.grade,
        term: record.term || previous.term,
        name: record.name || previous.name,
        group: record.group || previous.group
      });
    } else records.set(code, record);
  }
  if (!records.size) return { ok: false, reason: "No rows contained a valid course code and grade or term" };

  const next = JSON.parse(JSON.stringify(current));
  let imported = 0;
  for (const record of records.values()) {
    const candidates = buildRows(next.template, next.defs)
      .filter(course => cleanCode(course.code) === record.code)
      .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
    let target = candidates[0];
    if (!target) {
      if (!record.group) { skipped++; continue; }
      const slot = buildRows(next.template, next.defs).find(course => course.group === record.group && course.kind === "slot" && !course.code);
      if (slot) target = slot;
      else {
        const base = "csv:" + record.code.replace(/[^A-Z0-9_-]/g, "-");
        let key = base, suffix = 2;
        while (next.defs[key] && !(next.defs[key].group === record.group && cleanCode(next.defs[key].code) === record.code)) key = base + "-" + suffix++;
        if (!next.defs[key]) next.defs[key] = { group: record.group, code: record.code, name: record.name, credits: record.credits, custom: true };
        else if (record.name) next.defs[key].name = record.name;
        target = { key };
      }
    }
    if (target.kind === "slot") {
      const def = next.defs[target.key];
      def.code = record.code;
      if (record.name) def.name = record.name;
      def.credits = record.credits;
    }
    const entry = next.rows[target.key] || {};
    if (record.grade) entry.grade = record.grade;
    if (record.term) entry.term = record.term;
    next.rows[target.key] = entry;
    imported++;
  }
  if (!imported) return { ok: false, reason: "No CSV course codes matched this curriculum. Add a Group column for custom/elective courses." };
  return { ok: true, state: next, imported, skipped, duplicates };
}

export const CSV_TEMPLATE = "Course Code,Course Name,Grade,Term,Group,Credits\r\n";
