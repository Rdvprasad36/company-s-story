# Design

## Goal
In one minute the reader knows: how big the company became, whether it makes money,
and what to be careful about.

## Page order
1. Company name, years covered, and a generated 2-3 sentence summary.
2. "Check before relying on this": count of issues, the 3 most important, link to all.
3. Revenue chart, then profit chart (separate, so small profits stay readable).
4. Year by year, newest first: one plain sentence, the figures, the events.
5. All data issues: what we found, what we did, original value.
6. "Try another file": upload or paste.

## Look
A clean company register: quiet, precise, trustworthy.
- Colours: paper #FFFFFF, wash #F3F6F8, ink #17242F, blue #1F4E79,
  profit #17735A, loss #B3372F, doubt #9A5B00.
- Type: Source Serif 4 for headlines, Source Sans 3 for text. Tabular figures.
- Spacing on a 4/8px grid. Text column about 68 characters. Few boxes, more rules
  and whitespace.
- The one memorable element: a year spine. The missing year is a visible hatched
  gap, in both the charts and the timeline.

## Charts
Own SVG/CSS bars. Value printed on or above each bar (no hover needed). Loss bars go
below a zero line. Missing year: hatched, labelled "Not filed in this data".
Corrected value: amber marker linking to its issue. Provide a table view too.

## Phone (360px)
Single column. Charts become horizontal bars, one row per year. Tap targets 44px.
No sideways page scroll.

## Accessibility
Never rely on colour alone (use signs, icons, words). Visible focus. AA contrast.

## Words
"Sales grew from ₹18 lakh to ₹11.2 crore" rather than "Revenue CAGR".
First year is partial (incorporated July 2016): say so, and avoid growth % from it.
No year-on-year % across the missing year.
