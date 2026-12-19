export interface CategorySavingsRow {
  count: number;
  estimatedValue: number;
}

export interface AnonymizedHandoverCsvRow {
  completed_date: string;
  category_name: string;
  department_name: string;
  estimated_value_inr: number;
}

/**
 * Computes estimated replacement savings (INR) strictly as:
 *   sum(category.estimated_value * completed_handover_count)
 */
export function computeEstimatedSavingsInr(rows: readonly CategorySavingsRow[]): number {
  let total = 0;
  for (const row of rows) {
    const count = Number.isFinite(row.count) && row.count > 0 ? Math.floor(row.count) : 0;
    const val =
      Number.isFinite(row.estimatedValue) && row.estimatedValue > 0
        ? Math.floor(row.estimatedValue)
        : 0;
    total += count * val;
  }
  return total;
}

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) && amount >= 0 ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

/**
 * Escapes CSV cells against RFC 4180 quoting issues AND spreadsheet formula injection (=, +, -, @).
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

export function buildHandoversCsv(rows: readonly AnonymizedHandoverCsvRow[]): string {
  const header = 'date,category,department,estimated_value_inr';
  const lines = rows.map((row) =>
    [
      escapeCsvCell(row.completed_date),
      escapeCsvCell(row.category_name),
      escapeCsvCell(row.department_name),
      escapeCsvCell(row.estimated_value_inr),
    ].join(','),
  );
  return [header, ...lines].join('\n');
}
