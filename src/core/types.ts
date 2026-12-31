export type Severity = 'fixed' | 'check' | 'missing' | 'rejected';

export type Confidence = 'certain' | 'likely' | 'unknown';

export interface Issue {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
  filingIds: string[];
  year?: string;
  original?: string;
  used?: string;
  confidence: Confidence;
}

export interface RawFilingRecord {
  id?: unknown;
  form?: unknown;
  filed?: unknown;
  financial_year?: unknown;
  unit?: unknown;
  revenue?: unknown;
  profit?: unknown;
  shareholders?: unknown;
  directors?: unknown;
  capital_inr?: unknown;
  shares?: unknown;
  raised_inr?: unknown;
  lender?: unknown;
  amount_inr?: unknown;
  name?: unknown;
  note?: unknown;
  [key: string]: unknown;
}

export interface RawCompanyFile {
  company: string;
  note?: string;
  filings: RawFilingRecord[];
}

export interface ValidatedFiling {
  index: number;
  id: string;
  form: string;
  rawFiled: string;
  financialYear: string | null;
  unit: string | null;
  revenueRaw: number | null;
  profitRaw: number | null;
  shareholders: number | null;
  directors: string[] | null;
  capitalInr: number | null;
  shares: number | null;
  raisedInr: number | null;
  lender: string | null;
  amountInr: number | null;
  name: string | null;
  note: string | null;
}

export interface NormalisedFiling {
  id: string;
  form: string;
  displayForm: string;
  filedIso: string | null;
  rawFiled: string;
  dateFormatFixed: boolean;
  financialYear: string | null;
  derivedFy: string;
  unit: string | null;
  unitRaw: string | null;
  revenueRaw: number | null;
  profitRaw: number | null;
  revenueInr: number | null;
  profitInr: number | null;
  shareholders: number | null;
  directors: string[] | null;
  capitalInr: number | null;
  shares: number | null;
  raisedInr: number | null;
  lender: string | null;
  amountInr: number | null;
  name: string | null;
  note: string | null;
  isUnknownForm: boolean;
  unitCorrected: boolean;
  unitCorrectedFrom: string | null;
  dateDoubtful: boolean;
  isRevised: boolean;
  issueIds: string[];
}

export interface TimelineEvent {
  id: string;
  filedIso: string | null;
  form: string;
  displayForm: string;
  summary: string;
  dateDoubtful: boolean;
  isUnknownForm: boolean;
  issueIds: string[];
  detailLines: string[];
}

export interface MoneyPoint {
  valueInr: number;
  filingId: string;
  filedIso: string | null;
  unitCorrected: boolean;
  isRevised: boolean;
  issueIds: string[];
  originalLabel?: string;
}

export interface YearRecord {
  fy: string;
  startYear: number;
  isMissingAccounts: boolean;
  isPartialFirstYear: boolean;
  isLatestEndedUnfiled: boolean;
  revenue: MoneyPoint | null;
  profit: MoneyPoint | null;
  shareholders: number | null;
  hasAnnualReturn: boolean;
  events: TimelineEvent[];
  issueIds: string[];
  sentence: string;
}

export interface StoryResult {
  company: string;
  sourceNote: string | null;
  spanLabel: string;
  headline: string[];
  keyStats: {
    filingCount: number;
    rawCount: number;
    yearCount: number;
    missingAccountsYears: string[];
    latestRevenue: MoneyPoint | null;
    latestProfit: MoneyPoint | null;
    latestFy: string | null;
    firstRevenue: MoneyPoint | null;
    firstFy: string | null;
  };
  years: YearRecord[];
  issues: Issue[];
  topIssues: Issue[];
}

export interface ParseResult {
  ok: boolean;
  data: RawCompanyFile | null;
  error: string | null;
  issues: Issue[];
}
