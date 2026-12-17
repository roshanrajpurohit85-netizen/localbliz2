export const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_CSV_ROWS = 2000;

export interface ParsedCsvTable {
  headers: string[];
  rows: string[][];
  truncated: boolean;
}

/**
 * Parses RFC-4180 style CSV text safely without external dependencies.
 * Enforces row and size limits to prevent browser hangs on untrusted files.
 */
export function parseCsvText(raw: string): ParsedCsvTable {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
      if (rows.length > MAX_CSV_ROWS + 1) break;
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }

  if (rows.length === 0) return { headers: [], rows: [], truncated: false };
  const headers = rows[0].map((h, idx) => h || `Column ${idx + 1}`);
  const dataRows = rows.slice(1, MAX_CSV_ROWS + 1);
  return {
    headers,
    rows: dataRows,
    truncated: rows.length - 1 > MAX_CSV_ROWS,
  };
}

export function validateCsvFile(file: File): string | null {
  if (file.size === 0) return 'This file is empty. Please choose a CSV file with at least one row.';
  if (file.size > MAX_CSV_BYTES) {
    return 'File is larger than 2 MB. Split it into smaller monthly files and try again.';
  }
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.csv') && !lower.endsWith('.txt') && file.type !== 'text/csv') {
    return 'Please upload a .csv file. In Excel or Google Sheets, choose File → Download / Save As → CSV.';
  }
  return null;
}

export function parseNumericCell(val: string | undefined): number | null {
  if (!val) return null;
  const cleaned = val.replace(/[₹$€£,\s]/g, '').trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/**
 * Neutralizes spreadsheet formula injection when generating downloadable CSVs.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const MONTHLY_NUMBERS_CSV_TEMPLATE = [
  'month,revenue,expenses,customers,marketing_spend,notes',
  'Oct 2026,185000,148000,230,8000,Festive sales lift',
  'Nov 2026,200000,162000,250,10000,Higher stock purchase',
  'Dec 2026,210000,174000,255,12000,Extra weekend staff',
].join('\n');

export function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
