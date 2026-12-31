# Architecture

## Flow
    sample file / upload / paste
      -> parse      (text to JSON, friendly errors)
      -> validate   (check each record; keep good ones, report bad ones)
      -> normalise  (dates to ISO, money to integer rupees)
      -> reconcile  (duplicates, revisions, unit sanity, date order, gaps)
      -> story      (year timeline, series, headline sentences)
      -> UI

Each step is a pure function: input in, output plus Issue[] out.

## Folders
    src/core/     types, parse, validate, normalise, reconcile, story, format
    src/core/__tests__/
    src/components/  Summary, RevenueChart, ProfitChart, Timeline, IssueList,
                     FileInput, EmptyState
    src/data/filings.json
    src/App.tsx

## Model
    Issue { id, severity: 'fixed'|'check'|'missing'|'rejected', title, detail,
            filingIds[], year?, original?, used?, confidence: 'certain'|'likely'|'unknown' }
    Year  { fy, events[], revenue?, profit?, issueIds[] }
    Story { company, headline, years[], issues[] }

Financial year is April to March. Events with no financial_year are placed by date.
If an event's date is in doubt, show it with a warning, not as settled fact.

## Rules and what they should find in the sample
| Rule | General logic | In the sample |
|---|---|---|
| Duplicate | Same id and same content after normalising: keep one. Same id, different content: flag, do not merge | S1081 twice, one date as 29/10/2019 |
| Date format | Accept ISO and DD/MM/YYYY; anything else is flagged | S1081 |
| Units | Convert rupees, lakhs, crores to rupees | Three units used |
| Wrong unit label | After conversion, a value under 1/20 of its neighbouring years, where x100 brings it back in range: correct, mark "likely", show both | S1239 (FY 2023-24) says lakhs, reads as crores |
| Revision | Same year, later accounts: use latest, show old and new | FY 2021-22: revenue 402.9 to 412.9 L, profit 31.5 to 29.8 L |
| Impossible order | Repayment dated before the matching loan: flag, do not guess the date | S1190 dated 2019, loan registered 2020. Id order suggests the year is wrong |
| Missing accounts | Gap between first and latest year | FY 2020-21 |
| Missing returns | Year with accounts activity but no annual return | Only FY17, FY18, FY23 present |
| Latest year | Year ended but no accounts in the file | FY 2025-26: "not in this file", may be due |

Trap: FY 2019-20 accounts were filed on 12 Jan 2021. MCA extended AGM dates that
year to 31 Dec 2020, so AOC-4 could be filed up to about 30 Jan 2021. Do not call
it late. (Confirm against the MCA order before stating it on the page.)

## Edge cases
Empty text, invalid JSON, wrong shape, zero filings, one year only, unknown form
type (show as "Other filing"), negative or non-numeric money, unknown unit (exclude
from charts and say so), very long names (wrap), 30+ years (chart scrolls inside its
box, timeline collapses older years), 500+ issues or filings (group and collapse),
file over 2 MB (refuse with a message).

Uploaded files stay in the browser. Say so next to the upload button.
Never render file content as HTML.
