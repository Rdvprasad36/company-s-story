import type { Issue, ParseResult, RawCompanyFile, RawFilingRecord } from './types';

export const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

export function parseCompanyJson(text: string): ParseResult {
  if (typeof text !== 'string' || text.trim().length === 0) {
    return {
      ok: false,
      data: null,
      error: 'The input is empty. Paste company filing JSON or choose a .json file.',
      issues: [],
    };
  }

  const byteSize = new TextEncoder().encode(text).length;
  if (byteSize > MAX_FILE_BYTES) {
    return {
      ok: false,
      data: null,
      error: `This file is larger than 2 MB (${(byteSize / (1024 * 1024)).toFixed(1)} MB). Please use a smaller JSON file.`,
      issues: [],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Syntax error';
    return {
      ok: false,
      data: null,
      error: `This is not valid JSON. Check for missing commas, quotes, or brackets. (${reason})`,
      issues: [],
    };
  }

  return parseCompanyObject(parsed);
}

export function parseCompanyObject(input: unknown): ParseResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      ok: false,
      data: null,
      error:
        'Expected a JSON object with a "company" name and a "filings" list. Arrays or empty values cannot be read.',
      issues: [],
    };
  }

  const obj = input as Record<string, unknown>;
  if (!Array.isArray(obj.filings)) {
    return {
      ok: false,
      data: null,
      error: 'The JSON is missing a "filings" list.',
      issues: [],
    };
  }

  const issues: Issue[] = [];
  let company = 'Unnamed company';
  if (typeof obj.company === 'string' && obj.company.trim().length > 0) {
    company = obj.company.trim();
  } else {
    issues.push({
      id: 'issue-company-name',
      severity: 'missing',
      title: 'Company name missing',
      detail: 'No "company" name was found in this file, so "Unnamed company" is shown.',
      filingIds: [],
      confidence: 'certain',
    });
  }

  const note =
    typeof obj.note === 'string' && obj.note.trim().length > 0 ? obj.note.trim() : undefined;

  const data: RawCompanyFile = {
    company,
    note,
    filings: obj.filings as RawFilingRecord[],
  };

  if (data.filings.length === 0) {
    return {
      ok: false,
      data,
      error: 'This file has zero filings. There is nothing to build a timeline from yet.',
      issues,
    };
  }

  return { ok: true, data, error: null, issues };
}
