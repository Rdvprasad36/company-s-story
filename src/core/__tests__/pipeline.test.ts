import { describe, expect, it } from 'vitest';
import sampleData from '../../data/filings.json';
import { buildStoryFromText, buildStoryFromObject } from '../index';
import { parseCompanyJson } from '../parse';

describe('parseCompanyJson', () => {
  it('rejects empty text with a friendly message', () => {
    const res = parseCompanyJson('   ');
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/empty/i);
  });

  it('rejects broken JSON with a friendly message', () => {
    const res = parseCompanyJson('{ not json');
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/valid JSON/i);
  });

  it('rejects {} and [] with a friendly message', () => {
    expect(parseCompanyJson('{}').ok).toBe(false);
    expect(parseCompanyJson('[]').ok).toBe(false);
  });

  it('refuses files over 2 MB', () => {
    const huge = 'a'.repeat(2 * 1024 * 1024 + 10);
    const res = parseCompanyJson(huge);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/2 MB/i);
  });
});

describe('sample filings pipeline', () => {
  const story = buildStoryFromObject(sampleData, { referenceDate: '2026-12-31' });

  it('produces 8 filed accounts years plus 1 missing gap (FY 2020-21)', () => {
    const accountYears = story.years.filter((y) => y.revenue !== null);
    expect(accountYears).toHaveLength(8);
    expect(story.keyStats.missingAccountsYears).toContain('2020-21');
  });

  it('computes exact revenue in integer rupees (lakhs: 18.4, 96.4, 214.7, 198.3, gap, 412.9, 638, 891, 1124.6)', () => {
    const byFy = new Map(story.years.map((y) => [y.fy, y]));
    expect(byFy.get('2016-17')?.revenue?.valueInr).toBe(1_840_000);
    expect(byFy.get('2017-18')?.revenue?.valueInr).toBe(9_640_000);
    expect(byFy.get('2018-19')?.revenue?.valueInr).toBe(21_470_000);
    expect(byFy.get('2019-20')?.revenue?.valueInr).toBe(19_830_000);
    expect(byFy.get('2020-21')?.revenue).toBeNull();
    expect(byFy.get('2020-21')?.isMissingAccounts).toBe(true);
    expect(byFy.get('2021-22')?.revenue?.valueInr).toBe(41_290_000);
    expect(byFy.get('2022-23')?.revenue?.valueInr).toBe(63_800_000);
    expect(byFy.get('2023-24')?.revenue?.valueInr).toBe(89_100_000);
    expect(byFy.get('2024-25')?.revenue?.valueInr).toBe(112_460_000);
  });

  it('computes exact profit in integer rupees (lakhs: -3.1, 4.1, 18.2, -22.6, gap, 29.8, 54, 77, 102.3)', () => {
    const byFy = new Map(story.years.map((y) => [y.fy, y]));
    expect(byFy.get('2016-17')?.profit?.valueInr).toBe(-310_000);
    expect(byFy.get('2017-18')?.profit?.valueInr).toBe(410_000);
    expect(byFy.get('2018-19')?.profit?.valueInr).toBe(1_820_000);
    expect(byFy.get('2019-20')?.profit?.valueInr).toBe(-2_260_000);
    expect(byFy.get('2020-21')?.profit).toBeNull();
    expect(byFy.get('2021-22')?.profit?.valueInr).toBe(2_980_000);
    expect(byFy.get('2022-23')?.profit?.valueInr).toBe(5_400_000);
    expect(byFy.get('2023-24')?.profit?.valueInr).toBe(7_700_000);
    expect(byFy.get('2024-25')?.profit?.valueInr).toBe(10_230_000);
  });

  it('deduplicates S1081 and flags DD/MM/YYYY date normalisation', () => {
    expect(story.keyStats.rawCount).toBe(19);
    expect(story.keyStats.filingCount).toBe(18);
    expect(story.issues.some((i) => i.filingIds.includes('S1081') && /duplicate/i.test(i.title))).toBe(true);
    expect(story.issues.some((i) => i.filingIds.includes('S1081') && /date format/i.test(i.title))).toBe(true);
  });

  it('detects wrong unit label on S1239 (likely crores instead of lakhs)', () => {
    const unitIssue = story.issues.find(
      (i) => i.filingIds.includes('S1239') && /unit/i.test(i.title)
    );
    expect(unitIssue).toBeDefined();
    expect(unitIssue?.confidence).toBe('likely');
    expect(unitIssue?.severity).toBe('fixed');
    expect(unitIssue?.original).toMatch(/lakh/i);
    expect(unitIssue?.used).toMatch(/crore/i);
  });

  it('uses latest revised accounts for FY 2021-22 and records both values', () => {
    const revIssue = story.issues.find(
      (i) => i.filingIds.includes('S1166') && i.filingIds.includes('S1171')
    );
    expect(revIssue).toBeDefined();
    expect(revIssue?.original).toMatch(/402\.9/);
    expect(revIssue?.used).toMatch(/412\.9/);
  });

  it('flags loan repayment dated before loan registration without guessing a new date', () => {
    const loanIssue = story.issues.find(
      (i) => i.filingIds.includes('S1190') && i.filingIds.includes('S1102')
    );
    expect(loanIssue).toBeDefined();
    expect(loanIssue?.severity).toBe('check');
    expect(loanIssue?.confidence).toBe('unknown');
  });

  it('flags missing annual returns and latest ended year without accounts', () => {
    expect(story.issues.some((i) => /annual return/i.test(i.title))).toBe(true);
    const fy2526 = story.years.find((y) => y.fy === '2025-26');
    expect(fy2526?.isLatestEndedUnfiled).toBe(true);
    expect(fy2526?.revenue).toBeNull();
  });

  it('never uses forbidden words like defaulted, late, or non-compliant', () => {
    const text = [
      ...story.headline,
      ...story.years.map((y) => y.sentence),
      ...story.issues.flatMap((i) => [i.title, i.detail]),
    ].join(' ');
    expect(text).not.toMatch(/\b(defaulted|late|non-compliant)\b/i);
  });

  it('stays consistent when all ids are renamed and all years are shifted', () => {
    const shifted = {
      company: 'Renamed Test Co',
      filings: sampleData.filings.map((f, idx) => {
        const shiftDate = (d: string) => {
          const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
          if (iso) return `${Number(iso[1]) - 5}-${iso[2]}-${iso[3]}`;
          const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d);
          if (dmy) return `${dmy[1]}/${dmy[2]}/${Number(dmy[3]) - 5}`;
          return d;
        };
        const shiftFy = (fy: string | null) => {
          if (!fy) return null;
          const m = /^(\d{4})-(\d{2})$/.exec(fy);
          if (!m) return fy;
          const s = Number(m[1]) - 5;
          return `${s}-${String((s + 1) % 100).padStart(2, '0')}`;
        };
        return {
          ...f,
          id: f.id === 'S1081' ? 'X999' : `X${100 + idx}`,
          filed: shiftDate(f.filed),
          financial_year: shiftFy(f.financial_year),
        };
      }),
    };
    const shiftedStory = buildStoryFromObject(shifted, { referenceDate: '2021-12-31' });
    expect(shiftedStory.keyStats.filingCount).toBe(18);
    expect(shiftedStory.keyStats.missingAccountsYears).toHaveLength(1);
    expect(shiftedStory.issues.some((i) => /duplicate/i.test(i.title))).toBe(true);
    expect(shiftedStory.issues.some((i) => /unit/i.test(i.title) && i.confidence === 'likely')).toBe(true);
    expect(shiftedStory.issues.some((i) => /repaid before/i.test(i.title))).toBe(true);
  });

  it('handles a single filing without crashing', () => {
    const res = buildStoryFromText(
      JSON.stringify({
        company: 'Solo Co',
        filings: [{ id: 'F1', form: 'Incorporation', filed: '2024-05-01', financial_year: null }],
      }),
      { referenceDate: '2026-12-31' }
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.story.company).toBe('Solo Co');
    expect(res.story.years.length).toBeGreaterThanOrEqual(1);
  });

  it('keeps same id with different content flagged and unmerged', () => {
    const res = buildStoryFromText(
      JSON.stringify({
        company: 'Conflict Co',
        filings: [
          { id: 'A1', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 100, profit: 10 },
          { id: 'A1', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 120, profit: 12 },
        ],
      }),
      { referenceDate: '2026-12-31' }
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.story.issues.some((i) => /conflicting duplicate/i.test(i.title))).toBe(true);
  });

  it('labels unknown form types as Other filing and excludes unknown units from charts', () => {
    const res = buildStoryFromText(
      JSON.stringify({
        company: 'Weird Co',
        filings: [
          { id: 'W1', form: 'Custom Notice', filed: '2024-06-01', financial_year: '2024-25' },
          { id: 'W2', form: 'Accounts', filed: '2025-10-01', financial_year: '2024-25', unit: 'millions', revenue: 5, profit: 1 },
        ],
      }),
      { referenceDate: '2026-12-31' }
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const fy = res.story.years.find((y) => y.fy === '2024-25');
    expect(fy?.revenue).toBeNull();
    expect(fy?.events.some((e) => e.displayForm === 'Other filing')).toBe(true);
    expect(res.story.issues.some((i) => /unknown unit/i.test(i.title))).toBe(true);
  });
});
