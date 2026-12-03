import * as XLSX from "xlsx";
import { mergeCsv } from "./csv-import.js?v=1.3.4";

const csvCell = value => '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"';

/** Read the worksheet that best matches the active audit, then use the CSV merge rules. */
export function mergeWorkbook(buffer, current) {
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength > 10_000_000) {
    return { ok: false, reason: "Excel file is empty or larger than 10 MB" };
  }
  try {
    const workbook = XLSX.read(new Uint8Array(buffer), { type: "array", cellFormula: false });
    let bestResult = null;
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: false, blankrows: false });
      if (!rows.length) continue;
      const csv = rows.map(row => row.map(csvCell).join(",")).join("\r\n");
      const result = mergeCsv(csv, current);
      // A transcript may include separate worksheets for each concentration.
      // Prefer the sheet that matches the most courses in the active audit.
      if (result.ok && (!bestResult || result.imported > bestResult.imported)) bestResult = result;
    }
    if (bestResult) return bestResult;
    return { ok: false, reason: "No worksheet has a Course Code (or Course No.) and Grade/Term header in its first 10 rows" };
  } catch {
    return { ok: false, reason: "Could not read this Excel workbook. Save it as .xlsx or .xls and try again." };
  }
}
