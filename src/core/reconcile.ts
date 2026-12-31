import { formatDate, formatFyLabel, formatInrShort, fyFromStartYear, parseFyStartYear } from './format';
import { fyFromIsoDate } from './normalise';
import type { Issue, NormalisedFiling } from './types';

function contentFingerprint(f: NormalisedFiling): string {
  return JSON.stringify({
    form: f.form,
    filedIso: f.filedIso,
    financialYear: f.financialYear,
    unit: f.unit,
    revenueInr: f.revenueInr,
    profitInr: f.profitInr,
    shareholders: f.shareholders,
    directors: f.directors,
    capitalInr: f.capitalInr,
    shares: f.shares,
    raisedInr: f.raisedInr,
    lender: f.lender,
    amountInr: f.amountInr,
    name: f.name,
    note: f.note,
  });
}

export interface ReconcileResult {
  filings: NormalisedFiling[];
  selectedAccountsByFy: Map<string, NormalisedFiling>;
  missingAccountsYears: string[];
  latestEndedUnfiledFy: string | null;
  issues: Issue[];
}

export interface ReconcileOptions {
  referenceDate?: string; // ISO YYYY-MM-DD, defaults to today
}

export function reconcileFilings(
  input: NormalisedFiling[],
  options: ReconcileOptions = {}
): ReconcileResult {
  const issues: Issue[] = [];

  // 1. Deduplicate by filing id
  const seenById = new Map<string, NormalisedFiling[]>();
  const deduped: NormalisedFiling[] = [];

  for (const f of input) {
    const existing = seenById.get(f.id);
    if (!existing) {
      seenById.set(f.id, [f]);
      deduped.push(f);
      continue;
    }

    const fp = contentFingerprint(f);
    const exactMatch = existing.find((e) => contentFingerprint(e) === fp);
    if (exactMatch) {
      const issueId = `issue-dup-${f.id}`;
      if (!issues.some((i) => i.id === issueId)) {
        const formatNote =
          exactMatch.rawFiled !== f.rawFiled
            ? ` One used "${exactMatch.rawFiled}" and the other used "${f.rawFiled}".`
            : '';
        issues.push({
          id: issueId,
          severity: 'fixed',
          title: `Duplicate filing removed (${f.id})`,
          detail: `${f.id} appears more than once with identical details after standardising dates.${formatNote} Kept one copy so nothing is double-counted.`,
          filingIds: [f.id],
          year: f.derivedFy !== 'Unknown' ? f.derivedFy : undefined,
          original: `2 identical records for ${f.id}`,
          used: `1 record for ${f.id}`,
          confidence: 'certain',
        });
      }
      if (!exactMatch.issueIds.includes(issueId)) {
        exactMatch.issueIds.push(issueId);
      }
    } else {
      existing.push(f);
      deduped.push(f);
      const issueId = `issue-dup-conflict-${f.id}-${existing.length}`;
      issues.push({
        id: issueId,
        severity: 'check',
        title: `Conflicting duplicate id (${f.id})`,
        detail: `${f.id} appears more than once with different details. Both records were kept and not merged.`,
        filingIds: [f.id],
        year: f.derivedFy !== 'Unknown' ? f.derivedFy : undefined,
        original: `Multiple differing records for ${f.id}`,
        used: 'Kept both unmerged',
        confidence: 'unknown',
      });
      f.issueIds.push(issueId);
      existing[0].issueIds.push(issueId);
    }
  }

  // 2. Revisions: group Accounts by financial year; pick latest by filed date
  const accountsByFy = new Map<string, NormalisedFiling[]>();
  for (const f of deduped) {
    if (f.form === 'Accounts' && f.derivedFy !== 'Unknown' && (f.revenueInr !== null || f.profitInr !== null)) {
      const list = accountsByFy.get(f.derivedFy) ?? [];
      list.push(f);
      accountsByFy.set(f.derivedFy, list);
    }
  }

  const selectedAccountsByFy = new Map<string, NormalisedFiling>();
  for (const [fy, list] of accountsByFy.entries()) {
    if (list.length === 1) {
      selectedAccountsByFy.set(fy, list[0]);
      continue;
    }
    const sorted = [...list].sort((a, b) => {
      const da = a.filedIso ?? '';
      const db = b.filedIso ?? '';
      if (da !== db) return da.localeCompare(db);
      return a.id.localeCompare(b.id);
    });
    const earliest = sorted[0];
    const latest = sorted[sorted.length - 1];
    latest.isRevised = true;
    selectedAccountsByFy.set(fy, latest);

    const oldParts: string[] = [];
    const newParts: string[] = [];
    if (earliest.revenueInr !== null) {
      oldParts.push(`revenue ${formatInrShort(earliest.revenueInr)} (${earliest.revenueRaw} ${earliest.unitRaw ?? ''})`.trim());
    }
    if (earliest.profitInr !== null) {
      oldParts.push(`profit ${formatInrShort(earliest.profitInr)} (${earliest.profitRaw} ${earliest.unitRaw ?? ''})`.trim());
    }
    if (latest.revenueInr !== null) {
      newParts.push(`revenue ${formatInrShort(latest.revenueInr)} (${latest.revenueRaw} ${latest.unitRaw ?? ''})`.trim());
    }
    if (latest.profitInr !== null) {
      newParts.push(`profit ${formatInrShort(latest.profitInr)} (${latest.profitRaw} ${latest.unitRaw ?? ''})`.trim());
    }

    const issueId = `issue-revision-${fy}`;
    issues.push({
      id: issueId,
      severity: 'fixed',
      title: `Revised accounts used for ${formatFyLabel(fy)}`,
      detail: `Two Accounts filings exist for ${formatFyLabel(fy)}. Using the later filing (${latest.id}, filed ${formatDate(latest.filedIso)}) instead of ${earliest.id} (filed ${formatDate(earliest.filedIso)}).`,
      filingIds: sorted.map((s) => s.id),
      year: fy,
      original: oldParts.join(', '),
      used: newParts.join(', '),
      confidence: 'certain',
    });
    latest.issueIds.push(issueId);
  }

  // 3. Unit sanity check (e.g. labelled "lakhs" when neighbouring years suggest "crores", factor of 100)
  const orderedAccounts = [...selectedAccountsByFy.entries()]
    .map(([fy, filing]) => ({ fy, startYear: parseFyStartYear(fy) ?? 0, filing }))
    .filter((x) => x.startYear > 0 && x.filing.revenueInr !== null && x.filing.revenueInr > 0)
    .sort((a, b) => a.startYear - b.startYear);

  for (let i = 0; i < orderedAccounts.length; i++) {
    const curr = orderedAccounts[i];
    if (curr.filing.unit !== 'lakhs') continue;

    const prev = i > 0 ? orderedAccounts[i - 1] : null;
    const next = i < orderedAccounts.length - 1 ? orderedAccounts[i + 1] : null;
    const neighbours: number[] = [];
    if (prev?.filing.revenueInr) neighbours.push(prev.filing.revenueInr);
    if (next?.filing.revenueInr) neighbours.push(next.filing.revenueInr);
    if (neighbours.length === 0) continue;

    const currRev = curr.filing.revenueInr!;
    const scaledRev = currRev * 100;

    // Must be under 1/20 of every available neighbour (strictly anomalous drop)
    const underOneTwentieth = neighbours.every((n) => currRev < n / 20);
    if (!underOneTwentieth) continue;

    // Multiplying by 100 must bring it back into a sensible range (0.25x to 4x of neighbour median/mean)
    const avgNeighbour = neighbours.reduce((s, v) => s + v, 0) / neighbours.length;
    const inRangeAfterScale =
      scaledRev >= avgNeighbour * 0.25 && scaledRev <= avgNeighbour * 4;

    if (inRangeAfterScale) {
      const oldRev = curr.filing.revenueInr!;
      const oldProfit = curr.filing.profitInr;
      const oldLabel = `revenue ${curr.filing.revenueRaw} ${curr.filing.unitRaw ?? 'lakhs'}${
        curr.filing.profitRaw !== null ? `, profit ${curr.filing.profitRaw} ${curr.filing.unitRaw ?? 'lakhs'}` : ''
      }`;
      const newLabel = `revenue ${curr.filing.revenueRaw} crores (${formatInrShort(scaledRev)})${
        curr.filing.profitRaw !== null && oldProfit !== null
          ? `, profit ${curr.filing.profitRaw} crores (${formatInrShort(oldProfit * 100)})`
          : ''
      }`;

      curr.filing.revenueInr = Math.round(oldRev * 100);
      if (oldProfit !== null) {
        curr.filing.profitInr = Math.round(oldProfit * 100);
      }
      curr.filing.unitCorrected = true;
      curr.filing.unitCorrectedFrom = curr.filing.unitRaw ?? 'lakhs';
      curr.filing.unit = 'crores';

      const issueId = `issue-unit-label-${curr.filing.id}`;
      issues.push({
        id: issueId,
        severity: 'fixed',
        title: `Likely wrong unit label in ${curr.filing.id} (${formatFyLabel(curr.fy)})`,
        detail: `${curr.filing.id} is labelled "${curr.filing.unitCorrectedFrom}", which makes sales over 20× smaller than neighbouring years. Reading it as "crores" (×100) puts it in line with nearby years. Please confirm against the original PDF.`,
        filingIds: [curr.filing.id],
        year: curr.fy,
        original: oldLabel,
        used: newLabel,
        confidence: 'likely',
      });
      curr.filing.issueIds.push(issueId);
    }
  }

  // 4. Impossible date order: loan repaid dated before matching loan registered
  const loansRegistered = deduped.filter((f) => f.form === 'Loan registered');
  const loansRepaid = deduped.filter((f) => f.form === 'Loan repaid');

  for (const repaid of loansRepaid) {
    const repaidIso = repaid.filedIso;
    if (!repaidIso) continue;
    const match = loansRegistered.find(
      (reg) =>
        reg.filedIso &&
        (reg.lender ?? '').toLowerCase() === (repaid.lender ?? '').toLowerCase() &&
        reg.amountInr === repaid.amountInr &&
        repaidIso < reg.filedIso
    );
    if (match) {
      repaid.dateDoubtful = true;
      const issueId = `issue-loan-order-${repaid.id}`;
      const amountLabel = repaid.amountInr ? formatInrShort(repaid.amountInr) : 'loan';
      const lenderLabel = repaid.lender ? ` with ${repaid.lender}` : '';
      issues.push({
        id: issueId,
        severity: 'check',
        title: `Loan repaid before registered date (${repaid.id})`,
        detail: `Repayment of ${amountLabel}${lenderLabel} (${repaid.id}) is dated ${formatDate(repaid.filedIso)}, which is before the loan registration (${match.id}) on ${formatDate(match.filedIso)}. The date is shown with a warning and not changed.`,
        filingIds: [repaid.id, match.id],
        year: repaid.derivedFy !== 'Unknown' ? repaid.derivedFy : undefined,
        original: `${repaid.id} dated ${formatDate(repaid.filedIso)}`,
        used: `Flagged as doubtful (kept at ${formatDate(repaid.filedIso)})`,
        confidence: 'unknown',
      });
      repaid.issueIds.push(issueId);
      match.issueIds.push(issueId);
    }
  }

  // 5. Missing accounts years between first and latest accounts year
  const accountStartYears = [...selectedAccountsByFy.keys()]
    .map((fy) => parseFyStartYear(fy))
    .filter((y): y is number => y !== null)
    .sort((a, b) => a - b);

  const missingAccountsYears: string[] = [];
  if (accountStartYears.length >= 2) {
    const first = accountStartYears[0];
    const last = accountStartYears[accountStartYears.length - 1];
    for (let y = first + 1; y < last; y++) {
      const fy = fyFromStartYear(y);
      if (!selectedAccountsByFy.has(fy)) {
        missingAccountsYears.push(fy);
        issues.push({
          id: `issue-missing-accounts-${fy}`,
          severity: 'missing',
          title: `Accounts missing for ${formatFyLabel(fy)}`,
          detail: `No Accounts filing for ${formatFyLabel(fy)} appears in this file. The charts leave this year as a visible gap with no guessed figures.`,
          filingIds: [],
          year: fy,
          original: 'Not in file',
          used: 'Left blank (gap)',
          confidence: 'certain',
        });
      }
    }
  }

  // 6. Missing annual returns for years that have accounts
  const returnFys = new Set(
    deduped.filter((f) => f.form === 'Annual return').map((f) => f.derivedFy)
  );
  const missingReturnFys = [...selectedAccountsByFy.keys()]
    .filter((fy) => !returnFys.has(fy))
    .sort((a, b) => (parseFyStartYear(a) ?? 0) - (parseFyStartYear(b) ?? 0));

  if (missingReturnFys.length > 0) {
    issues.push({
      id: 'issue-missing-annual-returns',
      severity: 'missing',
      title: `Annual return not in this file for ${missingReturnFys.length} year${missingReturnFys.length > 1 ? 's' : ''}`,
      detail: `These years have Accounts filings but no Annual return in this file: ${missingReturnFys.map(formatFyLabel).join(', ')}. An Annual return lists shareholders and ownership details.`,
      filingIds: [],
      confidence: 'certain',
    });
  }

  // 7. Latest ended financial year with no accounts
  const refIso = options.referenceDate ?? new Date().toISOString().slice(0, 10);
  const refFy = fyFromIsoDate(refIso);
  const refStart = refFy ? parseFyStartYear(refFy) : null;
  let latestEndedUnfiledFy: string | null = null;

  if (refStart !== null && accountStartYears.length > 0) {
    const prevEndedStart = refStart - 1;
    const latestAccountStart = accountStartYears[accountStartYears.length - 1];
    if (prevEndedStart > latestAccountStart) {
      const fy = fyFromStartYear(prevEndedStart);
      latestEndedUnfiledFy = fy;
      issues.push({
        id: `issue-latest-ended-${fy}`,
        severity: 'missing',
        title: `${formatFyLabel(fy)} accounts not in this file`,
        detail: `${formatFyLabel(fy)} ended on 31 March ${prevEndedStart + 1}. No Accounts filing for it appears in this file — it may simply be awaiting filing or missing from this export.`,
        filingIds: [],
        year: fy,
        original: 'Not in file',
        used: 'Shown as not in this file',
        confidence: 'unknown',
      });
    }
  }

  return {
    filings: deduped,
    selectedAccountsByFy,
    missingAccountsYears,
    latestEndedUnfiledFy,
    issues,
  };
}
