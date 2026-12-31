import { formatDate, formatFyLabel, formatInrShort, fyFromStartYear, parseFyStartYear } from './format';
import { normaliseFilings } from './normalise';
import { parseCompanyJson, parseCompanyObject } from './parse';
import { reconcileFilings } from './reconcile';
import type { Issue, MoneyPoint, NormalisedFiling, StoryResult, TimelineEvent, YearRecord } from './types';
import { validateFilings } from './validate';

function describeEvent(f: NormalisedFiling): { summary: string; detailLines: string[] } {
  const details: string[] = [];
  switch (f.form) {
    case 'Incorporation': {
      const dirs = f.directors?.join(', ');
      const cap = f.capitalInr !== null ? formatInrShort(f.capitalInr) : null;
      if (dirs) details.push(`Directors: ${dirs}`);
      if (cap) details.push(`Starting capital: ${cap}`);
      return {
        summary: `Company incorporated${dirs ? ` by ${dirs}` : ''}${cap ? ` with ${cap} capital` : ''}.`,
        detailLines: details,
      };
    }
    case 'Accounts': {
      const rev = f.revenueInr !== null ? formatInrShort(f.revenueInr) : null;
      const prof = f.profitInr !== null ? formatInrShort(f.profitInr) : null;
      if (rev) details.push(`Sales: ${rev}`);
      if (prof) details.push(`${f.profitInr !== null && f.profitInr < 0 ? 'Loss' : 'Profit'}: ${prof}`);
      if (f.isRevised) details.push('Revised accounts (replaced an earlier filing)');
      if (f.unitCorrected) details.push(`Unit read as crores (originally labelled "${f.unitCorrectedFrom}")`);
      return {
        summary: `${f.isRevised ? 'Revised accounts' : 'Accounts'} filed${rev ? ` — sales ${rev}` : ''}${prof ? `, ${f.profitInr !== null && f.profitInr < 0 ? 'loss' : 'profit'} ${prof}` : ''}.`,
        detailLines: details,
      };
    }
    case 'Annual return': {
      const sh = f.shareholders !== null ? `${f.shareholders} shareholders` : null;
      if (sh) details.push(`Shareholders: ${f.shareholders}`);
      return {
        summary: `Annual return filed${sh ? ` showing ${sh}` : ''}.`,
        detailLines: details,
      };
    }
    case 'Share allotment': {
      const raised = f.raisedInr !== null ? formatInrShort(f.raisedInr) : null;
      const shares = f.shares !== null ? `${f.shares.toLocaleString('en-IN')} shares` : null;
      if (shares) details.push(`Shares issued: ${shares}`);
      if (raised) details.push(`Amount raised: ${raised}`);
      return {
        summary: `New shares issued${shares ? ` (${shares})` : ''}${raised ? `, raising ${raised}` : ''}.`,
        detailLines: details,
      };
    }
    case 'Loan registered': {
      const amt = f.amountInr !== null ? formatInrShort(f.amountInr) : null;
      if (f.lender) details.push(`Lender: ${f.lender}`);
      if (amt) details.push(`Amount: ${amt}`);
      return {
        summary: `Loan registered${amt ? ` for ${amt}` : ''}${f.lender ? ` from ${f.lender}` : ''}.`,
        detailLines: details,
      };
    }
    case 'Loan repaid': {
      const amt = f.amountInr !== null ? formatInrShort(f.amountInr) : null;
      if (f.lender) details.push(`Lender: ${f.lender}`);
      if (amt) details.push(`Amount: ${amt}`);
      if (f.dateDoubtful) details.push('Date is earlier than loan registration — needs checking');
      return {
        summary: `Loan marked repaid${amt ? ` (${amt})` : ''}${f.lender ? ` to ${f.lender}` : ''}${f.dateDoubtful ? ' — date looks wrong' : ''}.`,
        detailLines: details,
      };
    }
    case 'Director left':
      return {
        summary: `Director left${f.name ? `: ${f.name}` : ''}.`,
        detailLines: f.name ? [`Name: ${f.name}`] : [],
      };
    case 'Director joined':
      return {
        summary: `Director joined${f.name ? `: ${f.name}` : ''}.`,
        detailLines: f.name ? [`Name: ${f.name}`] : [],
      };
    default:
      return {
        summary: `Other filing (${f.form}) recorded on ${formatDate(f.filedIso)}.`,
        detailLines: [`Original form type: ${f.form}`],
      };
  }
}

function makeYearSentence(year: YearRecord): string {
  if (year.isLatestEndedUnfiled) {
    return `${formatFyLabel(year.fy)} ended without accounts in this file.`;
  }
  if (year.isMissingAccounts) {
    if (year.events.length > 0) {
      return `No accounts in this file for ${formatFyLabel(year.fy)}, though ${year.events.length} other filing${year.events.length > 1 ? 's were' : ' was'} dated in this year.`;
    }
    return `No accounts or filings for ${formatFyLabel(year.fy)} appear in this file.`;
  }
  const parts: string[] = [];
  if (year.isPartialFirstYear) {
    parts.push('First partial year after incorporation.');
  }
  if (year.revenue) {
    parts.push(`Sales were ${formatInrShort(year.revenue.valueInr)}`);
  }
  if (year.profit) {
    const pLabel = year.profit.valueInr < 0 ? 'a loss of' : 'a profit of';
    if (parts.length > 0 && parts[parts.length - 1].startsWith('Sales')) {
      parts[parts.length - 1] += ` with ${pLabel} ${formatInrShort(Math.abs(year.profit.valueInr))}.`;
    } else {
      parts.push(`Recorded ${pLabel} ${formatInrShort(Math.abs(year.profit.valueInr))}.`);
    }
  } else if (parts.length > 0 && parts[parts.length - 1].startsWith('Sales')) {
    parts[parts.length - 1] += '.';
  }

  if (year.revenue?.unitCorrected) {
    parts.push('Unit label looks wrong — shown as crores.');
  }
  if (year.revenue?.isRevised) {
    parts.push('Uses revised accounts.');
  }
  return parts.join(' ') || `Activity recorded in ${formatFyLabel(year.fy)}.`;
}

const SEVERITY_RANK: Record<Issue['severity'], number> = {
  check: 0,
  rejected: 1,
  fixed: 2,
  missing: 3,
};

function pickTopIssues(issues: Issue[]): Issue[] {
  return [...issues]
    .sort((a, b) => {
      const rankDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
      if (rankDiff !== 0) return rankDiff;
      // Bubble up "likely" unit fixes ahead of "certain" date format cleanups
      if (a.confidence === 'likely' && b.confidence !== 'likely') return -1;
      if (b.confidence === 'likely' && a.confidence !== 'likely') return 1;
      return 0;
    })
    .slice(0, 3);
}

export interface BuildOptions {
  referenceDate?: string;
}

export function buildStoryFromObject(
  input: unknown,
  options: BuildOptions = {}
): StoryResult {
  const parsed = parseCompanyObject(input);
  if (!parsed.ok || !parsed.data) {
    throw new Error(parsed.error ?? 'Could not parse filing data.');
  }

  const validated = validateFilings(parsed.data.filings);
  const normalised = normaliseFilings(validated.records);
  const reconciled = reconcileFilings(normalised.filings, options);

  const allIssues: Issue[] = [
    ...parsed.issues,
    ...validated.issues,
    ...normalised.issues,
    ...reconciled.issues,
  ];

  // Collect all relevant financial years
  const startYears = new Set<number>();
  for (const f of reconciled.filings) {
    const sy = parseFyStartYear(f.derivedFy);
    if (sy !== null) startYears.add(sy);
  }
  for (const fy of reconciled.missingAccountsYears) {
    const sy = parseFyStartYear(fy);
    if (sy !== null) startYears.add(sy);
  }
  if (reconciled.latestEndedUnfiledFy) {
    const sy = parseFyStartYear(reconciled.latestEndedUnfiledFy);
    if (sy !== null) startYears.add(sy);
  }

  const sortedYears = [...startYears].sort((a, b) => a - b);
  const firstStart = sortedYears[0];
  const lastAccountStart = [...reconciled.selectedAccountsByFy.keys()]
    .map((fy) => parseFyStartYear(fy))
    .filter((y): y is number => y !== null)
    .sort((a, b) => a - b)
    .at(-1);

  const incorporationFiling = reconciled.filings.find((f) => f.form === 'Incorporation');
  const incFy = incorporationFiling?.derivedFy ?? null;

  // Group events by year
  const eventsByFy = new Map<string, TimelineEvent[]>();
  const issueIdsByFy = new Map<string, Set<string>>();

  for (const f of reconciled.filings) {
    if (f.derivedFy === 'Unknown') continue;
    const { summary, detailLines } = describeEvent(f);
    const ev: TimelineEvent = {
      id: f.id,
      filedIso: f.filedIso,
      form: f.form,
      displayForm: f.displayForm,
      summary,
      dateDoubtful: f.dateDoubtful,
      isUnknownForm: f.isUnknownForm,
      issueIds: [...f.issueIds],
      detailLines,
    };
    const list = eventsByFy.get(f.derivedFy) ?? [];
    list.push(ev);
    eventsByFy.set(f.derivedFy, list);

    const iset = issueIdsByFy.get(f.derivedFy) ?? new Set<string>();
    f.issueIds.forEach((id) => iset.add(id));
    issueIdsByFy.set(f.derivedFy, iset);
  }

  for (const iss of allIssues) {
    if (iss.year) {
      const iset = issueIdsByFy.get(iss.year) ?? new Set<string>();
      iset.add(iss.id);
      issueIdsByFy.set(iss.year, iset);
    }
  }

  const years: YearRecord[] = sortedYears.map((startYear) => {
    const fy = fyFromStartYear(startYear);
    const acct = reconciled.selectedAccountsByFy.get(fy) ?? null;
    const events = (eventsByFy.get(fy) ?? []).sort((a, b) =>
      (a.filedIso ?? '').localeCompare(b.filedIso ?? '')
    );
    const annualReturn = reconciled.filings.find(
      (f) => f.form === 'Annual return' && f.derivedFy === fy
    );

    const revenue: MoneyPoint | null =
      acct && acct.revenueInr !== null
        ? {
            valueInr: acct.revenueInr,
            filingId: acct.id,
            filedIso: acct.filedIso,
            unitCorrected: acct.unitCorrected,
            isRevised: acct.isRevised,
            issueIds: [...acct.issueIds],
            originalLabel: acct.unitCorrected
              ? `${acct.revenueRaw} ${acct.unitCorrectedFrom ?? 'lakhs'}`
              : undefined,
          }
        : null;

    const profit: MoneyPoint | null =
      acct && acct.profitInr !== null
        ? {
            valueInr: acct.profitInr,
            filingId: acct.id,
            filedIso: acct.filedIso,
            unitCorrected: acct.unitCorrected,
            isRevised: acct.isRevised,
            issueIds: [...acct.issueIds],
            originalLabel: acct.unitCorrected
              ? `${acct.profitRaw} ${acct.unitCorrectedFrom ?? 'lakhs'}`
              : undefined,
          }
        : null;

    const isMissingAccounts = reconciled.missingAccountsYears.includes(fy);
    const isLatestEndedUnfiled = reconciled.latestEndedUnfiledFy === fy;
    const isPartialFirstYear =
      incFy === fy &&
      incorporationFiling?.filedIso !== null &&
      incorporationFiling?.filedIso !== undefined &&
      !incorporationFiling.filedIso.endsWith('-04-01');

    const record: YearRecord = {
      fy,
      startYear,
      isMissingAccounts,
      isPartialFirstYear,
      isLatestEndedUnfiled,
      revenue,
      profit,
      shareholders: annualReturn?.shareholders ?? null,
      hasAnnualReturn: Boolean(annualReturn),
      events,
      issueIds: [...(issueIdsByFy.get(fy) ?? [])],
      sentence: '',
    };
    record.sentence = makeYearSentence(record);
    return record;
  });

  // Build plain-English 2-3 sentence headline
  const accountsYears = years.filter((y) => y.revenue !== null);
  const firstRevYear = accountsYears[0] ?? null;
  const latestRevYear = accountsYears[accountsYears.length - 1] ?? null;
  const headline: string[] = [];

  if (firstRevYear && latestRevYear && firstRevYear !== latestRevYear) {
    const partialNote = firstRevYear.isPartialFirstYear ? ' (a partial first year)' : '';
    headline.push(
      `Sales grew from ${formatInrShort(firstRevYear.revenue!.valueInr)} in ${formatFyLabel(firstRevYear.fy)}${partialNote} to ${formatInrShort(latestRevYear.revenue!.valueInr)} in ${formatFyLabel(latestRevYear.fy)}.`
    );
  } else if (latestRevYear) {
    headline.push(
      `This file shows ${formatInrShort(latestRevYear.revenue!.valueInr)} in sales for ${formatFyLabel(latestRevYear.fy)}.`
    );
  } else {
    headline.push(
      `This file contains ${reconciled.filings.length} filing${reconciled.filings.length === 1 ? '' : 's'} with no Accounts figures to plot.`
    );
  }

  if (latestRevYear?.profit) {
    const profWord = latestRevYear.profit.valueInr < 0 ? 'a loss of' : 'a profit of';
    const lossYears = accountsYears.filter((y) => y.profit && y.profit.valueInr < 0);
    if (lossYears.length > 0 && latestRevYear.profit.valueInr > 0) {
      headline.push(
        `In ${formatFyLabel(latestRevYear.fy)} it made ${profWord} ${formatInrShort(Math.abs(latestRevYear.profit.valueInr))}, after losses in ${lossYears.map((y) => formatFyLabel(y.fy)).join(' and ')}.`
      );
    } else {
      headline.push(
        `In ${formatFyLabel(latestRevYear.fy)} it recorded ${profWord} ${formatInrShort(Math.abs(latestRevYear.profit.valueInr))}.`
      );
    }
  }

  if (reconciled.missingAccountsYears.length > 0) {
    const gaps = reconciled.missingAccountsYears.map(formatFyLabel).join(', ');
    headline.push(
      `Accounts for ${gaps} are not in this file, so those years are left as gaps rather than estimated.`
    );
  }

  const spanLabel =
    firstStart !== undefined && lastAccountStart !== undefined
      ? `${formatFyLabel(fyFromStartYear(firstStart))} to ${formatFyLabel(fyFromStartYear(lastAccountStart))}`
      : years.length > 0
      ? `${formatFyLabel(years[0].fy)}${years.length > 1 ? ` to ${formatFyLabel(years[years.length - 1].fy)}` : ''}`
      : 'No years';

  return {
    company: parsed.data.company,
    sourceNote: parsed.data.note ?? null,
    spanLabel,
    headline,
    keyStats: {
      filingCount: reconciled.filings.length,
      rawCount: parsed.data.filings.length,
      yearCount: accountsYears.length,
      missingAccountsYears: reconciled.missingAccountsYears,
      latestRevenue: latestRevYear?.revenue ?? null,
      latestProfit: latestRevYear?.profit ?? null,
      latestFy: latestRevYear?.fy ?? null,
      firstRevenue: firstRevYear?.revenue ?? null,
      firstFy: firstRevYear?.fy ?? null,
    },
    years,
    issues: allIssues,
    topIssues: pickTopIssues(allIssues),
  };
}

export function buildStoryFromText(
  text: string,
  options: BuildOptions = {}
): { ok: true; story: StoryResult } | { ok: false; error: string } {
  const parsed = parseCompanyJson(text);
  if (!parsed.ok || !parsed.data) {
    return { ok: false, error: parsed.error ?? 'Could not read this file.' };
  }
  try {
    const story = buildStoryFromObject(parsed.data, options);
    return { ok: true, story };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Something went wrong reading this file.',
    };
  }
}
