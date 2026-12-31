import { fyFromStartYear, parseFyStartYear } from './format';
import type { Issue, NormalisedFiling, ValidatedFiling } from './types';

const KNOWN_FORMS = new Set([
  'Incorporation',
  'Accounts',
  'Annual return',
  'Share allotment',
  'Loan registered',
  'Loan repaid',
  'Director left',
  'Director joined',
]);

const UNIT_MULTIPLIER: Record<string, number> = {
  rupee: 1,
  rupees: 1,
  inr: 1,
  lakh: 100_000,
  lakhs: 100_000,
  lac: 100_000,
  lacs: 100_000,
  crore: 10_000_000,
  crores: 10_000_000,
  cr: 10_000_000,
};

export function canonicalUnit(unit: string | null): 'rupees' | 'lakhs' | 'crores' | null {
  if (!unit) return null;
  const key = unit.trim().toLowerCase();
  const mult = UNIT_MULTIPLIER[key];
  if (mult === 1) return 'rupees';
  if (mult === 100_000) return 'lakhs';
  if (mult === 10_000_000) return 'crores';
  return null;
}

export function unitMultiplier(unit: 'rupees' | 'lakhs' | 'crores'): number {
  if (unit === 'rupees') return 1;
  if (unit === 'lakhs') return 100_000;
  return 10_000_000;
}

interface ParsedDate {
  iso: string | null;
  formatFixed: boolean;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

export function normaliseDate(raw: string): ParsedDate {
  const trimmed = raw.trim();

  // ISO: YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidCalendarDate(y, m, d)) {
      return { iso: trimmed, formatFixed: false };
    }
    return { iso: null, formatFixed: false };
  }

  // Indian format: DD/MM/YYYY
  const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    const y = Number(dmyMatch[3]);
    if (isValidCalendarDate(y, m, d)) {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return { iso, formatFixed: true };
    }
    return { iso: null, formatFixed: false };
  }

  return { iso: null, formatFixed: false };
}

/**
 * Indian financial year runs April 1 to March 31.
 * Example: 2020-01-20 -> "2019-20"; 2020-12-02 -> "2020-21".
 */
export function fyFromIsoDate(iso: string | null): string | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const startYear = month >= 4 ? year : year - 1;
  return fyFromStartYear(startYear);
}

export interface NormaliseResult {
  filings: NormalisedFiling[];
  issues: Issue[];
}

export function normaliseFilings(records: ValidatedFiling[]): NormaliseResult {
  const filings: NormalisedFiling[] = [];
  const issues: Issue[] = [];

  for (const r of records) {
    const issueIds: string[] = [];
    const { iso, formatFixed } = normaliseDate(r.rawFiled);

    if (iso === null) {
      const id = `issue-date-unreadable-${r.id}-${r.index}`;
      issues.push({
        id,
        severity: 'check',
        title: `Unreadable filing date in ${r.id}`,
        detail: `Could not read "${r.rawFiled}" as YYYY-MM-DD or DD/MM/YYYY. Kept the raw text for review.`,
        filingIds: [r.id],
        year: r.financialYear ?? undefined,
        original: r.rawFiled,
        confidence: 'unknown',
      });
      issueIds.push(id);
    } else if (formatFixed) {
      const id = `issue-date-format-${r.id}`;
      // Only add once per filing id if same non-ISO format repeats
      if (!issues.some((i) => i.id === id)) {
        issues.push({
          id,
          severity: 'fixed',
          title: `Date format standardised (${r.id})`,
          detail: `Converted "${r.rawFiled}" (DD/MM/YYYY) to standard ISO date "${iso}" so filings sort accurately.`,
          filingIds: [r.id],
          year: r.financialYear ?? fyFromIsoDate(iso) ?? undefined,
          original: r.rawFiled,
          used: iso,
          confidence: 'certain',
        });
      }
      issueIds.push(id);
    }

    const fyStart = r.financialYear ? parseFyStartYear(r.financialYear) : null;
    const derivedFy =
      fyStart !== null ? fyFromStartYear(fyStart) : fyFromIsoDate(iso) ?? 'Unknown';

    const unit = canonicalUnit(r.unit);
    let revenueInr: number | null = null;
    let profitInr: number | null = null;

    if (r.revenueRaw !== null || r.profitRaw !== null) {
      if (unit === null) {
        const id = `issue-unknown-unit-${r.id}-${r.index}`;
        issues.push({
          id,
          severity: 'check',
          title: `Unknown unit "${r.unit ?? 'missing'}" in ${r.id}`,
          detail: `Only rupees, lakhs, and crores can be converted safely. Numbers from ${r.id} are excluded from charts.`,
          filingIds: [r.id],
          year: derivedFy,
          original: r.unit ?? 'none',
          used: 'excluded from charts',
          confidence: 'certain',
        });
        issueIds.push(id);
      } else {
        const mult = unitMultiplier(unit);
        revenueInr = r.revenueRaw !== null ? Math.round(r.revenueRaw * mult) : null;
        profitInr = r.profitRaw !== null ? Math.round(r.profitRaw * mult) : null;
      }
    }

    const isUnknownForm = !KNOWN_FORMS.has(r.form);
    const displayForm = isUnknownForm ? 'Other filing' : r.form;

    filings.push({
      id: r.id,
      form: r.form,
      displayForm,
      filedIso: iso,
      rawFiled: r.rawFiled,
      dateFormatFixed: formatFixed,
      financialYear: fyStart !== null ? fyFromStartYear(fyStart) : null,
      derivedFy,
      unit,
      unitRaw: r.unit,
      revenueRaw: r.revenueRaw,
      profitRaw: r.profitRaw,
      revenueInr,
      profitInr,
      shareholders: r.shareholders,
      directors: r.directors,
      capitalInr: r.capitalInr !== null ? Math.round(r.capitalInr) : null,
      shares: r.shares,
      raisedInr: r.raisedInr !== null ? Math.round(r.raisedInr) : null,
      lender: r.lender,
      amountInr: r.amountInr !== null ? Math.round(r.amountInr) : null,
      name: r.name,
      note: r.note,
      isUnknownForm,
      unitCorrected: false,
      unitCorrectedFrom: null,
      dateDoubtful: false,
      isRevised: false,
      issueIds,
    });
  }

  return { filings, issues };
}
