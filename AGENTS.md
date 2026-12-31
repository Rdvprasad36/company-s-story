# AGENTS.md

## Project
One web page that turns a company's filings (JSON) into a story a business owner
understands in one minute. Audience: owners, CAs, lawyers. Phone and laptop equally.
Before coding read docs/PROBLEM.md, ARCHITECTURE.md, DESIGN.md, PLAN.md and WORKFLOW.md.

## Stack
Vite, React, TypeScript (strict), plain CSS with variables, Vitest. No backend, no
database, no runtime LLM calls, no chart library. Deploy as a static site.

## Commands
- `npm run dev`
- `npm test`
- `npm run typecheck` (`tsc -b`)
- `npm run build`

## Hard rules
1. All logic lives in `src/core/` as pure functions. Components only display.
2. Never hardcode a filing id, year, company name or expected answer in `src/`.
   Every finding must come from a general rule that works on other files.
3. Never change data silently. Every merge, conversion or correction creates an
   Issue with: original value, value used, reason, confidence.
4. Never invent data. A missing year stays missing: no interpolation, no zero.
5. Do not say "defaulted", "late" or "non-compliant". Say what this file shows.
6. All money is stored as integer rupees. Format as lakh/crore only in the UI.
7. Bad input must never give a blank screen or a crash.
8. Plain English. Explain any term a business owner may not know.

## Way of working
- One task from PLAN.md at a time. State your approach in 3-5 lines first.
- For core rules, write the failing test first.
- After each task run tests and typecheck, then commit with a clear message.
- Ask before adding a dependency or changing the data model.
- If a rule is ambiguous or the data contradicts an assumption, stop and ask.
- Report what you did not verify.

## Done means
Tests and build pass, checked at 360px and 1280px, keyboard usable, no console errors.
