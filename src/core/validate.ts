import type { Issue, RawFilingRecord, ValidatedFiling } from './types';

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return null;
}

function asStringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const cleaned = value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).map((v) => v.trim());
  return cleaned.length > 0 ? cleaned : null;
}

export interface ValidateResult {
  records: ValidatedFiling[];
  issues: Issue[];
}

export function validateFilings(rawFilings: RawFilingRecord[]): ValidateResult {
  const records: ValidatedFiling[] = [];
  const issues: Issue[] = [];

  rawFilings.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      issues.push({
        id: `issue-reject-row-${index + 1}`,
        severity: 'rejected',
        title: `Ignored unreadable row #${index + 1}`,
        detail: 'This entry is not a JSON object, so it was skipped.',
        filingIds: [],
        original: JSON.stringify(raw),
        confidence: 'certain',
      });
      return;
    }

    const id = asNonEmptyString(raw.id);
    const form = asNonEmptyString(raw.form);
    const rawFiled = asNonEmptyString(raw.filed);

    if (!id || !form || !rawFiled) {
      const missing: string[] = [];
      if (!id) missing.push('id');
      if (!form) missing.push('form');
      if (!rawFiled) missing.push('filed');
      issues.push({
        id: `issue-reject-row-${index + 1}`,
        severity: 'rejected',
        title: `Skipped incomplete record${id ? ` (${id})` : ` (#${index + 1})`}`,
        detail: `Missing required field(s): ${missing.join(', ')}.`,
        filingIds: id ? [id] : [],
        original: JSON.stringify(raw),
        confidence: 'certain',
      });
      return;
    }

    const financialYear = asNonEmptyString(raw.financial_year);
    const unit = asNonEmptyString(raw.unit);

    let revenueRaw = asFiniteNumber(raw.revenue);
    if (raw.revenue !== undefined && raw.revenue !== null && revenueRaw === null) {
      issues.push({
        id: `issue-bad-revenue-${id}-${index}`,
        severity: 'check',
        title: `Non-numeric revenue in ${id}`,
        detail: `The revenue value could not be read as a number and was excluded from charts.`,
        filingIds: [id],
        year: financialYear ?? undefined,
        original: String(raw.revenue),
        used: 'excluded',
        confidence: 'certain',
      });
    }

    let profitRaw = asFiniteNumber(raw.profit);
    if (raw.profit !== undefined && raw.profit !== null && profitRaw === null) {
      issues.push({
        id: `issue-bad-profit-${id}-${index}`,
        severity: 'check',
        title: `Non-numeric profit in ${id}`,
        detail: `The profit value could not be read as a number and was excluded from charts.`,
        filingIds: [id],
        year: financialYear ?? undefined,
        original: String(raw.profit),
        used: 'excluded',
        confidence: 'certain',
      });
    }

    if (revenueRaw !== null && revenueRaw < 0) {
      issues.push({
        id: `issue-neg-revenue-${id}-${index}`,
        severity: 'check',
        title: `Negative revenue reported in ${id}`,
        detail: `Revenue is negative (${revenueRaw}). Please verify the original filing.`,
        filingIds: [id],
        year: financialYear ?? undefined,
        original: String(revenueRaw),
        confidence: 'unknown',
      });
    }

    records.push({
      index,
      id,
      form,
      rawFiled,
      financialYear,
      unit,
      revenueRaw,
      profitRaw,
      shareholders: asFiniteNumber(raw.shareholders),
      directors: asStringArray(raw.directors),
      capitalInr: asFiniteNumber(raw.capital_inr),
      shares: asFiniteNumber(raw.shares),
      raisedInr: asFiniteNumber(raw.raised_inr),
      lender: asNonEmptyString(raw.lender),
      amountInr: asFiniteNumber(raw.amount_inr),
      name: asNonEmptyString(raw.name),
      note: asNonEmptyString(raw.note),
    });
  });

  return { records, issues };
}
