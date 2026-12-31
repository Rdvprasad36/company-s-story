const LAKH = 100_000;
const CRORE = 10_000_000;

function trimTrailingZero(value: string): string {
  return value.replace(/\.0$/, '').replace(/(\.\d*?[1-9])0+$/, '$1');
}

/**
 * Format integer rupees into plain Indian wording (crore / lakh / rupee).
 * Always expects integer rupees.
 */
export function formatInrShort(rupees: number): string {
  if (!Number.isFinite(rupees)) return '—';
  const sign = rupees < 0 ? '−' : '';
  const abs = Math.abs(Math.round(rupees));

  if (abs >= CRORE) {
    const cr = abs / CRORE;
    const digits = cr >= 100 ? 1 : 2;
    return `${sign}₹${trimTrailingZero(cr.toFixed(digits))} crore`;
  }
  if (abs >= LAKH) {
    const lk = abs / LAKH;
    const digits = lk >= 100 ? 1 : 1;
    return `${sign}₹${trimTrailingZero(lk.toFixed(digits))} lakh`;
  }
  return `${sign}₹${abs.toLocaleString('en-IN')}`;
}

/**
 * Compact format for chart labels (e.g. "₹11.2 Cr", "₹18.4 L", "−₹3.1 L").
 */
export function formatInrCompact(rupees: number): string {
  if (!Number.isFinite(rupees)) return '—';
  const sign = rupees < 0 ? '−' : '';
  const abs = Math.abs(Math.round(rupees));

  if (abs >= CRORE) {
    const cr = abs / CRORE;
    const digits = cr >= 10 ? 1 : 2;
    return `${sign}₹${trimTrailingZero(cr.toFixed(digits))} Cr`;
  }
  if (abs >= LAKH) {
    const lk = abs / LAKH;
    return `${sign}₹${trimTrailingZero(lk.toFixed(1))} L`;
  }
  return `${sign}₹${abs.toLocaleString('en-IN')}`;
}

/**
 * Format integer rupees as exact lakhs for tables/verification.
 */
export function formatLakhsExact(rupees: number): string {
  if (!Number.isFinite(rupees)) return '—';
  const sign = rupees < 0 ? '−' : '';
  const abs = Math.abs(Math.round(rupees));
  const lk = abs / LAKH;
  return `${sign}₹${trimTrailingZero(lk.toFixed(2))} L`;
}

/**
 * Format ISO date "YYYY-MM-DD" to readable "11 Jul 2016".
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(iso: string | null): string {
  if (!iso) return 'Date unknown';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12) return iso;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/**
 * Format financial year string as "FY 2023-24".
 */
export function formatFyLabel(fy: string): string {
  return fy.startsWith('FY ') ? fy : `FY ${fy}`;
}

/**
 * Build a financial year string from start year, e.g. 2023 -> "2023-24".
 */
export function fyFromStartYear(startYear: number): string {
  const nextShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${nextShort}`;
}

/**
 * Parse start year from "2023-24" or "2023-2024".
 */
export function parseFyStartYear(fy: string): number | null {
  const cleaned = fy.replace(/^FY\s+/i, '').trim();
  const m = /^(\d{4})-(\d{2}|\d{4})$/.exec(cleaned);
  if (!m) return null;
  return Number(m[1]);
}
