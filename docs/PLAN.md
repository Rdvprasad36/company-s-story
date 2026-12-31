# Plan and workflow

Deadline: Saturday 2 January, 11:59 pm IST. Aim to submit by 6 pm.

## Loop for every task
Ask for a short plan -> you correct it -> test -> build -> you check in the browser
-> commit. Commit history then shows how you worked.

## Phases (about 3 hours of build)
| # | Time | Task | You check |
|---|---|---|---|
| 0 | 15m | Read the JSON yourself. Write your own list of problems | Compare with ARCHITECTURE.md; challenge it |
| 1 | 15m | Scaffold, add docs, first deploy | Live link opens in a private window |
| 2 | 45m | types, parse, validate, normalise, reconcile, with tests | Recalculate 3 figures by hand |
| 3 | 20m | story builder and summary sentences | Every sentence is true |
| 4 | 45m | Layout, charts, timeline, issue list | 360px and 1280px |
| 5 | 20m | Upload/paste and all bad-input states | Try to break it |
| 6 | 20m | Real phone, keyboard, README, redeploy | Ask someone to explain the company after 1 minute |

Then: record the video and export chats.

## Prompts to start each phase
0. Use docs/START_PROMPT.md.
1. "Scaffold phase 1 only. Stop when the build passes."
2. "Write tests for the duplicate and unit rules first. Show me the failures, then implement."
3. "Build story.ts. For each sentence, list which data it came from."
4. "Build the page from DESIGN.md, phone first. Don't add sections."
5. "Act as a tester. Give me 10 files that could break this, then fix real failures."
6. "Review as a CA seeing this for the first time. What is unclear or overclaimed?"

## Test list
- Sample gives 8 filing years on the chart plus 1 visible gap (FY 2020-21).
- Revenue in lakhs: 18.4, 96.4, 214.7, 198.3, gap, 412.9, 638, 891, 1124.6.
- Profit in lakhs: -3.1, 4.1, 18.2, -22.6, gap, 29.8, 54, 77, 102.3.
- Renaming ids or shifting all years still finds the same problems.
- {}, [], "", broken JSON and a single filing all show a helpful message.

## Submit
- [ ] Live link, no sign-in
- [ ] Public GitHub repo, all code pushed
- [ ] Every AI chat, unedited, as Markdown in ai-chats/ (include this one). Open each
      file and check your own messages are complete. Share links too.
- [ ] Video, 5 to 10 minutes, camera and screen, no script
- [ ] Send from the "Send your work" tab

## Video points (your own words, not a script)
Demo; trace S1239 from JSON to chart; one decision (no backend: nothing to store,
data stays in the browser); one thing you rejected; one real AI mistake you caught.
Note mistakes as they happen.
