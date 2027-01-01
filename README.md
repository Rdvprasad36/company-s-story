# FileSure — Company Filing Story

A single-page web app that turns a company's raw filing JSON into a clear, honest story a business owner, CA, or lawyer can read in one minute.

> **Live demo:** https://filesure-story-blond.vercel.app
> **Repository:** https://github.com/Rdvprasad36/company-s-story
> *Note: The sample company (`Tarangini Packaging Private Limited`) and all figures in `src/data/filings.json` are fictional.*

---

## The problem

Raw company filings are long, technical, and often messy: duplicate entries, mixed money units, revised accounts, missing years, and doubtful dates. Plotting raw data directly misleads the reader.

A first-time reader only wants to know three things quickly:
1. How big is the company, and did sales go up or down?
2. Is it making a profit or a loss?
3. What in this file should I double-check before trusting it?

## What this app does

- **Plain-English summary:** Headline sentences, key figures, and years covered at the top of the page.
- **"Check before relying on this" callout:** Highlights the total issue count and the 3 most important warnings with direct jump links.
- **Separate Sales and Profit charts:** Custom CSS/SVG-free bar charts with printed values (no hover required), a zero line for losses, hatched gaps for missing years, amber `*` markers on unit-adjusted values, horizontal bars on phones (`360px`), vertical bars on laptops (`1280px`), and a Table view toggle.
- **Year-by-year timeline:** Newest-first spine showing each financial year's figures, plain sentence, filings, and visible hatched break for missing years.
- **Full data issues register:** Filterable by severity (`Check`, `Adjusted`, `Missing`, `Skipped`). Every merge, conversion, revision, or gap shows the **original value**, **value used**, **reason**, **confidence**, and **filing IDs**.
- **Try another file:** Drag-and-drop or upload a `.json` file (max 2 MB), or paste raw JSON. Everything runs strictly in the browser — files never leave the device.
- **Responsive UI & loading states:** Sticky section navigation, elevated register cards, smooth staggered animations, and shimmer skeleton transitions across category switches (respects `prefers-reduced-motion: reduce`).

---

## How it works

All processing lives in `src/core/` as pure TypeScript functions. UI components only render the result.

```text
Sample JSON / Upload / Paste
  -> parse      (text to JSON, 2 MB limit, friendly errors)
  -> validate   (keep valid records, reject/flag bad rows)
  -> normalise  (dates to ISO YYYY-MM-DD, money to integer rupees)
  -> reconcile  (duplicates, revisions, unit sanity, date order, gaps)
  -> story      (year timeline, chart series, plain-English headline)
  -> UI         (summary, charts, timeline, issues, file input)
```

### General detection rules (and what they find in the sample)

| Rule | General logic | Found in sample |
|---|---|---|
| **Duplicate** | Same ID and identical content after normalising -> keep one. Same ID, different content -> keep both and flag. | `S1081` appears twice (one date formatted as `29/10/2019`). |
| **Date format** | Accepts ISO (`YYYY-MM-DD`) and `DD/MM/YYYY`; flags anything else. | `S1081` normalised from `29/10/2019` to `2019-10-29`. |
| **Mixed units** | Converts `rupees`, `lakhs`, and `crores` to integer rupees. | Three units used (`S1014`, `S1042`–`S1266`, `S1204`). |
| **Wrong unit label** | If a `lakhs` value is under `1/20` of neighbouring years and `x100` brings it back in range -> treat as `crores`, mark `likely`, show both values. | `S1239` (FY 2023-24) labelled `8.91` / `0.77` lakhs; read as crores (`891 L` / `77 L`). |
| **Revision** | Multiple `Accounts` filings for the same year -> use latest by date, record old and new values. | FY 2021-22: `S1166` (`402.9 L` / `31.5 L`) replaced by `S1171` (`412.9 L` / `29.8 L`). |
| **Impossible date order** | Loan repaid dated before matching loan registered -> flag as doubtful without guessing the true date. | `S1190` dated `2019-06-30` before `S1102` (`2020-01-20`). |
| **Missing accounts** | Gap between first and latest accounts year -> leave blank with a hatched gap. | `FY 2020-21`. |
| **Missing annual returns** | Accounts year with no Annual return in this file. | Only FY 2016-17, FY 2017-18, FY 2022-23 present. |
| **Latest ended year** | Ended financial year with no accounts in this file -> noted neutrally as "not in this file". | `FY 2025-26`. |

---

## Core principles & key decisions

- **No backend or database:** Nothing needs to be stored, hosting is free, and uploaded company files stay completely private in the browser.
- **No runtime LLM calls:** Fixed, deterministic rules produce the same answer every time, making findings testable and traceable.
- **Integer rupees everywhere:** Avoids floating-point rounding errors; formatted into lakh/crore only at display time.
- **Never change data silently or invent numbers:** Missing years stay visible gaps. Every correction records original value, value used, reason, and confidence.
- **Neutral wording:** Avoids claiming a company "defaulted", was "late", or is "non-compliant" — states only what the file shows.
- **Zero chart/UI library dependencies:** Full control over hatched missing-year gaps, diverging loss bars, amber correction links, and mobile layout with a small bundle.

---

## Project structure

```text
src/
  core/
    types.ts           # Shared data types (Issue, YearRecord, StoryResult)
    format.ts          # Indian rupee, lakh/crore, date, and FY formatting
    parse.ts           # Safe JSON parsing & 2 MB size guard
    validate.ts        # Record-level checks & safe rejection of bad rows
    normalise.ts       # ISO/DMY dates & rupee/lakh/crore conversion
    reconcile.ts       # Deduplication, revisions, unit sanity, date order, gaps
    story.ts           # Timeline assembly & plain-English headline generator
    index.ts           # Public pipeline exports
    __tests__/
      pipeline.test.ts # Unit tests (sample data, invariants, bad inputs)
  components/
    Summary.tsx        # Hero card, KPI boxes, "Check before relying on this"
    RevenueChart.tsx   # Sales chart with gap, amber marker & table toggle
    ProfitChart.tsx    # Diverging profit/loss chart with zero line & table toggle
    Timeline.tsx       # Year spine, newest first, hatched break for gaps
    IssueList.tsx      # Filterable issues with original vs value used
    FileInput.tsx      # Drag-and-drop upload, JSON paste, privacy note
    LoadingSkeleton.tsx# Shimmer skeletons for category & file transitions
    EmptyState.tsx     # Fallback when no displayable story exists
  data/
    filings.json       # Fictional sample company filings
  App.tsx              # Sticky nav, state & jump-to-issue wiring
  styles.css           # Register palette, responsive layout & animations
docs/
  PROBLEM.md           # Problem statement & goals
  ARCHITECTURE.md      # Pipeline design, rules & edge cases
  DESIGN.md            # Visual system, charts & phone/accessibility rules
  PLAN.md              # Build phases & submission checklist
  WORKFLOW.md          # Task execution workflow
```

---

## Tech stack

- **React 19** + **TypeScript** (strict mode)
- **Vite 6** (build & dev server)
- **Plain CSS** with custom properties (no Tailwind, no chart library)
- **Vitest 3** (unit tests)
- **Vercel** (static deployment)

---

## Running locally

```bash
npm install
npm run dev        # Start local dev server
npm test           # Run Vitest unit tests (17 tests)
npm run typecheck  # Strict TypeScript check (tsc -b)
npm run build      # Typecheck + production build into dist/
```

### What tests cover
- Exact sample figures (sales in lakhs: `18.4, 96.4, 214.7, 198.3, gap, 412.9, 638, 891, 1124.6`; profit in lakhs: `-3.1, 4.1, 18.2, -22.6, gap, 29.8, 54, 77, 102.3`).
- Duplicate removal & `DD/MM/YYYY` normalisation (`S1081`).
- Wrong unit label detection (`S1239`), revised accounts (`S1166`/`S1171`), and loan date order (`S1190`/`S1102`).
- Invariance when all filing IDs are renamed and all years are shifted.
- Bad input safety: empty text, broken JSON, `{}`, `[]`, files over 2 MB, single filing, conflicting duplicate ID, unknown form types, and unknown units.
- Forbidden-word guard (`defaulted`, `late`, `non-compliant`).

---

## Out of scope

Login, database storage, PDF parsing, live MCA API integration, and legal or investment advice.
