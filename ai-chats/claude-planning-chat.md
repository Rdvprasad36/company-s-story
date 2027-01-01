# Claude Planning Chat

Share link: https://claude.ai/share/bfa66d6e-3ad4-4d58-8ec5-7c7239a79759

*(Saved verbatim from the pasted conversation. For the full original view including generated downloadable attachments, see the share link above.)*

---

## User

filings3.2 kB
A company’s story Thank you for applying to FileSure. This is your take-home project: one task, about 3 hours. FileSure (filesure.in) holds the official records of every Indian company and LLP: master data, directors, financials, filings an
Pasted · 56 lines
i am in the between round of file sure between the rounds of that i have tobuild a project. think tha u are an professional full stac k developer. qnd give agents md workflow design and archtecture for this.... and detail plan too

## Assistant

I'll check the filings for problems first, then write the agent instructions, architecture, design and plan around what's actually in the data.
I've written four files: AGENTS.md, ARCHITECTURE.md, DESIGN.md and PLAN.md. Put AGENTS.md in the repo root and the other three in docs/.
The design is a static React + TypeScript page with no backend. All the rules are plain functions with tests, so they also work on empty, broken or different files.
These are the main problems in the data. Check each one in the JSON yourself before building:
Filing S1081 appears twice, with two date formats.
Figures are in rupees, lakhs and crores.
FY 2023-24 is labelled lakhs but looks like crores. This is an inference, so the page should say "likely".
FY 2021-22 accounts were revised.
A loan is shown as repaid before it was registered.
FY 2020-21 accounts are missing, several annual returns aren't in the file, and there's nothing yet for FY 2025-26.
One thing to avoid: the FY 2019-20 accounts, filed in January 2021, look late but probably weren't. MCA [extended that year's AGM date to 31 December 2020](https://taxguru.in/?p=746425), which moved the accounts filing date to about 30 January 2021.
For your submission: FileSure asks for every AI chat, unedited, so export this one too. Change anything in these files you disagree with, and be ready to explain why. That gives you real examples of steering the AI for your video.
Start with phase 0 in PLAN.md: read the JSON and write your own list of problems, then compare it with mine.
AGENTS
Document·MD
ARCHITECTURE
Document·MD
DESIGN
Document·MD
PLAN
Document·MD

## User

also give docs about this project.. whats the problem and how we will solve that.. and detail workflow md and a prompt to bgein this with antigravity.. so give me final folder.. with all documnts

## Assistant

I'll check how Antigravity reads project instructions, then package everything into one folder.
filesure-story.zip is your project folder. It has the problem and solution doc, the workflow, the start prompt, the earlier design docs and the sample data. It has no app code yet.
To begin:
Unzip it and open the filesure-story folder in Antigravity.
Paste the message from docs/START_PROMPT.md.
Read the agent's findings and plan, correct what you disagree with, then say "go".
For later phases, try /phase 2, /phase 3 and so on. If the command doesn't appear, type "Follow docs/WORKFLOW.md for phase 2".
Recent Antigravity versions [should read AGENTS.md automatically](https://thepromptshelf.dev/blog/google-antigravity-agents-md-rules-guide-2026/), and Google's codelab uses [.agents/workflows/ for slash commands](https://codelabs.developers.google.com/autonomous-ai-developer-pipelines-antigravity). I haven't tested this folder in Antigravity, so check both on your version.
Test chat export before you build. FileSure won't review the project without your AI chats, and I couldn't confirm that Antigravity has a built-in export. Send one test message, find a way to save that conversation as Markdown, and check that your own words appear in full. If you can't, consider a tool where you can.
Also save this chat into ai-chats/. The deadline is Saturday 2 January at 11:59 pm India time, so aim to have the first version online by tomorrow.
Filesure story
