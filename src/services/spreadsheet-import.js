import * as XLSX from "xlsx";
import { mergeCsv } from "./csv-import.js";

const csvCell = value => '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"';

/** Read the first worksheet with a course header, then use the CSV merge rules. */
export function mergeWorkbook(buffer, current) {
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength > 10_000_000) {
    return { ok: false, reason: "Excel file is empty or larger than 10 MB" };
  }
  try {
    const workbook = XLSX.read(new Uint8Array(buffer), { type: "array", cellFormula: false });
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: false, blankrows: false });
      if (!rows.length) continue;
      const csv = rows.map(row => row.map(csvCell).join(",")).join("\r\n");
      const result = mergeCsv(csv, current);
      if (result.ok) return result;
    }
    return { ok: false, reason: "No worksheet contains Course Code and Grade/Term headers in its first 10 rows" };
  } catch {
    return { ok: false, reason: "Could not read this Excel workbook. Save it as .xlsx or .xls and try again." };
  }
}
