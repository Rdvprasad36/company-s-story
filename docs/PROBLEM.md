# Problem and solution

## The problem
Companies file forms every year. The raw list is long, technical and hard to read.
A business owner, CA or lawyer wants to know quickly:
- What happened, year by year?
- Did sales and profit go up or down?
- Is there anything I should not trust?

The data is also imperfect: repeats, mixed units, revisions, gaps and doubtful
dates. Plotting it as it stands would mislead the reader.

## Our solution
A single web page. It reads the filings, checks and cleans them with fixed rules,
and shows:
1. A short summary in plain English.
2. A warning box with what to check first.
3. Revenue and profit charts.
4. A year-by-year timeline.
5. Every problem found, what we did about it, and the original value.
6. Upload or paste, to try another file.

## Principles
- Honest: never hide or invent a number.
- Traceable: each figure links back to its filing id.
- Clear: useful in one minute with no instructions.
- Private: files are processed in the browser only.

## Key decisions
| Choice | Why | Given up |
|---|---|---|
| No backend | Nothing needs storing; free static hosting | No saved history or sharing of uploads |
| Fixed rules, no LLM at runtime | Same input gives same answer; testable | Less fluent summaries |
| Own SVG/CSS charts | Control over gaps and warnings, small page | More code than a chart library |
| Flag doubtful dates, don't fix them | We cannot know the true date | Reader has to check it |

## Success means
A first-time reader can say how big the company is, whether it is profitable and
what is doubtful, on a phone, within a minute.

## Out of scope
Login, database, PDF reading, live MCA data, investment or legal advice.
