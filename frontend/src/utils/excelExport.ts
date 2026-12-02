import ExcelJS from 'exceljs';

export type DateRangePreset =
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'last_6_months'
  | 'this_year'
  | 'all_time'
  | 'custom';

export const DATE_RANGE_OPTIONS: Array<{ value: DateRangePreset; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7_days', label: 'Last 7 Days' },
  { value: 'last_30_days', label: 'Last 30 Days' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'last_3_months', label: 'Last 3 Months' },
  { value: 'last_6_months', label: 'Last 6 Months' },
  { value: 'this_year', label: 'This Year' },
  { value: 'all_time', label: 'All Time' },
  { value: 'custom', label: 'Custom Date Range' },
];

export interface ResolvedDateRange {
  startDate: string | null; // YYYY-MM-DD in IST
  endDate: string | null;   // YYYY-MM-DD in IST
  label: string;
  fileSuffix: string;
}

/**
 * Returns current date string (YYYY-MM-DD) in IST (Asia/Kolkata).
 */
export function getTodayIstDateString(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Formats a Date or date-string into IST readable date+time.
 */
export function formatIstDateTime(input?: string | Date | null): string {
  if (!input) return '—';
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return String(input);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

/**
 * Formats a date/timestamp into YYYY-MM-DD in IST for reliable range filtering.
 */
export function toIstDateKey(input?: string | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  // Pure YYYY-MM-DD date strings are already calendar dates
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  // Handle "YYYY-MM-DD HH:MM AM/PM" demo order timestamps
  if (/^\d{4}-\d{2}-\d{2}\s/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

function addDaysToYmd(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function addMonthsToYmd(ymd: string, deltaMonths: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + deltaMonths, d));
  return dt.toISOString().slice(0, 10);
}

/**
 * Resolves any preset or custom date range into IST YYYY-MM-DD bounds.
 */
export function resolveIstDateRange(
  preset: DateRangePreset,
  customStart?: string,
  customEnd?: string
): { range?: ResolvedDateRange; error?: string } {
  const today = getTodayIstDateString();
  const [year, month] = today.split('-').map(Number);

  switch (preset) {
    case 'today':
      return {
        range: {
          startDate: today,
          endDate: today,
          label: `Today (${today})`,
          fileSuffix: `${today}_to_${today}`,
        },
      };
    case 'yesterday': {
      const yest = addDaysToYmd(today, -1);
      return {
        range: {
          startDate: yest,
          endDate: yest,
          label: `Yesterday (${yest})`,
          fileSuffix: `${yest}_to_${yest}`,
        },
      };
    }
    case 'last_7_days': {
      const start = addDaysToYmd(today, -6);
      return {
        range: {
          startDate: start,
          endDate: today,
          label: `Last 7 Days (${start} to ${today})`,
          fileSuffix: `${start}_to_${today}`,
        },
      };
    }
    case 'last_30_days': {
      const start = addDaysToYmd(today, -29);
      return {
        range: {
          startDate: start,
          endDate: today,
          label: `Last 30 Days (${start} to ${today})`,
          fileSuffix: `${start}_to_${today}`,
        },
      };
    }
    case 'this_month': {
      const start = `${year}-${String(month).padStart(2, '0')}-01`;
      return {
        range: {
          startDate: start,
          endDate: today,
          label: `This Month (${start} to ${today})`,
          fileSuffix: `${start}_to_${today}`,
        },
      };
    }
    case 'last_month': {
      const firstOfThisMonth = new Date(Date.UTC(year, month - 1, 1));
      const lastOfPrevMonth = new Date(firstOfThisMonth.getTime() - 86400000);
      const py = lastOfPrevMonth.getUTCFullYear();
      const pm = String(lastOfPrevMonth.getUTCMonth() + 1).padStart(2, '0');
      const pd = String(lastOfPrevMonth.getUTCDate()).padStart(2, '0');
      const start = `${py}-${pm}-01`;
      const end = `${py}-${pm}-${pd}`;
      return {
        range: {
          startDate: start,
          endDate: end,
          label: `Last Month (${start} to ${end})`,
          fileSuffix: `${start}_to_${end}`,
        },
      };
    }
    case 'last_3_months': {
      const start = addMonthsToYmd(today, -3);
      return {
        range: {
          startDate: start,
          endDate: today,
          label: `Last 3 Months (${start} to ${today})`,
          fileSuffix: `${start}_to_${today}`,
        },
      };
    }
    case 'last_6_months': {
      const start = addMonthsToYmd(today, -6);
      return {
        range: {
          startDate: start,
          endDate: today,
          label: `Last 6 Months (${start} to ${today})`,
          fileSuffix: `${start}_to_${today}`,
        },
      };
    }
    case 'this_year': {
      const start = `${year}-01-01`;
      return {
        range: {
          startDate: start,
          endDate: today,
          label: `This Year (${start} to ${today})`,
          fileSuffix: `${start}_to_${today}`,
        },
      };
    }
    case 'all_time':
      return {
        range: {
          startDate: null,
          endDate: null,
          label: 'All Time',
          fileSuffix: 'All_Time',
        },
      };
    case 'custom': {
      const s = (customStart || '').trim();
      const e = (customEnd || '').trim();
      if (!s || !e) {
        return { error: 'Please select both Start Date and End Date.' };
      }
      if (s > e) {
        return { error: 'Start Date cannot be later than End Date.' };
      }
      return {
        range: {
          startDate: s,
          endDate: e,
          label: `${s} to ${e}`,
          fileSuffix: `${s}_to_${e}`,
        },
      };
    }
  }
}

export function isDateWithinIstRange(
  rawDate: string | null | undefined,
  range: ResolvedDateRange
): boolean {
  if (!range.startDate && !range.endDate) return true;
  const key = toIstDateKey(rawDate);
  if (!key) return false;
  if (range.startDate && key < range.startDate) return false;
  if (range.endDate && key > range.endDate) return false;
  return true;
}

/**
 * Neutralizes Excel/Google Sheets formula injection (=, +, -, @, tab, CR).
 */
export function sanitizeExcelText(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export interface ExcelColumnDef {
  header: string;
  key: string;
  type?: 'text' | 'currency' | 'number';
  minWidth?: number;
  maxWidth?: number;
}

export interface ExcelExportOptions {
  reportTitle: string;
  sheetName: string;
  fileName: string;
  periodLabel: string;
  columns: ExcelColumnDef[];
  rows: Array<Record<string, string | number>>;
  summaryRows?: Array<{
    label: string;
    values: Record<string, string | number>;
  }>;
}

/**
 * Generates and triggers download of a styled .xlsx workbook using ExcelJS.
 */
export async function exportStyledExcelReport(options: ExcelExportOptions): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Akhand Bharat Parishad Akhada Peeth';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(options.sheetName.slice(0, 31));
  const colCount = options.columns.length;
  const lastColLetter = sheet.getColumn(colCount).letter;

  // Row 1: Official Ashram Name Banner
  sheet.mergeCells(`A1:${lastColLetter}1`);
  const bannerCell = sheet.getCell('A1');
  bannerCell.value = 'AKHAND BHARAT PARISHAD AKHADA PEETH';
  bannerCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  bannerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEE8C2B' } };
  bannerCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(1).height = 30;

  // Row 2: Report Title
  sheet.mergeCells(`A2:${lastColLetter}2`);
  const titleCell = sheet.getCell('A2');
  titleCell.value = options.reportTitle;
  titleCell.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF1F2937' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF4E8' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(2).height = 24;

  // Row 3: Period & Generated Timestamp (IST)
  sheet.mergeCells(`A3:${lastColLetter}3`);
  const metaCell = sheet.getCell('A3');
  metaCell.value = `Reporting Period: ${options.periodLabel}   |   Generated On (IST): ${formatIstDateTime(
    new Date()
  )}`;
  metaCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF4B5563' } };
  metaCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCFAF8' } };
  metaCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(3).height = 20;

  // Row 4: Spacer
  sheet.getRow(4).height = 8;

  // Row 5: Column Headers
  const headerRow = sheet.getRow(5);
  headerRow.height = 26;
  options.columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4A6741' } };
    cell.alignment = { vertical: 'middle', horizontal: col.type === 'currency' ? 'right' : 'left', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFD6D3D1' } },
      bottom: { style: 'thin', color: { argb: 'FFD6D3D1' } },
      left: { style: 'thin', color: { argb: 'FFD6D3D1' } },
      right: { style: 'thin', color: { argb: 'FFD6D3D1' } },
    };
  });

  // Track max lengths for column widths
  const maxLengths = options.columns.map((c) => c.header.length + 4);

  // Data Rows (starting row 6)
  options.rows.forEach((rowObj, rIdx) => {
    const row = sheet.getRow(6 + rIdx);
    row.height = 22;
    const isAlt = rIdx % 2 === 1;

    options.columns.forEach((col, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      const rawVal = rowObj[col.key];

      if (col.type === 'currency') {
        const num = Number(rawVal) || 0;
        cell.value = num;
        cell.numFmt = '₹#,##0.00';
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else if (col.type === 'number') {
        const num = Number(rawVal) || 0;
        cell.value = num;
        cell.numFmt = '#,##0';
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else {
        const safeText = sanitizeExcelText(rawVal);
        cell.value = safeText;
        cell.numFmt = '@'; // Force text format to preserve mobile numbers, UTRs, PINs
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      }

      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF111827' } };
      if (isAlt) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCFAF8' } };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE7E5E4' } },
        bottom: { style: 'thin', color: { argb: 'FFE7E5E4' } },
        left: { style: 'thin', color: { argb: 'FFE7E5E4' } },
        right: { style: 'thin', color: { argb: 'FFE7E5E4' } },
      };

      const len = String(rawVal ?? '').length + 3;
      if (len > maxLengths[cIdx]) maxLengths[cIdx] = len;
    });
  });

  // Summary Rows at bottom
  let nextRowNum = 6 + options.rows.length;
  if (options.summaryRows && options.summaryRows.length > 0) {
    nextRowNum += 1; // 1 blank spacer row
    options.summaryRows.forEach((sumRow) => {
      const row = sheet.getRow(nextRowNum++);
      row.height = 24;
      options.columns.forEach((col, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        if (cIdx === 0) {
          cell.value = sumRow.label;
        } else if (sumRow.values[col.key] !== undefined) {
          const v = sumRow.values[col.key];
          if (col.type === 'currency') {
            cell.value = Number(v) || 0;
            cell.numFmt = '₹#,##0.00';
            cell.alignment = { vertical: 'middle', horizontal: 'right' };
          } else if (col.type === 'number') {
            cell.value = Number(v) || 0;
            cell.numFmt = '#,##0';
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
          } else {
            cell.value = sanitizeExcelText(v);
            cell.numFmt = '@';
          }
        }
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF111827' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF4E8' } };
        cell.border = {
          top: { style: 'medium', color: { argb: 'FFEE8C2B' } },
          bottom: { style: 'medium', color: { argb: 'FFEE8C2B' } },
        };
      });
    });
  }

  // Apply readable column widths
  options.columns.forEach((col, idx) => {
    const minW = col.minWidth ?? 14;
    const maxW = col.maxWidth ?? 42;
    sheet.getColumn(idx + 1).width = Math.min(maxW, Math.max(minW, maxLengths[idx]));
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = options.fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
