# Workflow

One phase of PLAN.md at a time. You approve each step.

## Steps
1. **Read**: agent reads AGENTS.md, the docs for this phase and the current code.
2. **Plan**: agent lists files to change, approach, risks and open questions.
   No code yet.
3. **Approve**: you read the plan, correct it, then say "go".
4. **Test first** (core logic): write tests, run them, see them fail.
5. **Build**: smallest change that passes. No extra features.
6. **Verify**: `npm test`, `npm run typecheck`, `npm run build`. For UI, check
   360px and 1280px in the browser.
7. **Report**: what changed, what was verified, what was not.
8. **You check**: open the page, recalculate one figure, try one bad input.
9. **Commit**: small, clear message. Push.
10. **Note**: add any AI mistake to ai-chats/mistakes.md in your own words.

## When something goes wrong
- Give the evidence: what you did, what you expected, what happened, screenshot.
- Ask for the cause before the fix.
- After two failed fixes, revert to the last commit and give a narrower task.
- If the agent weakens or deletes a test to pass, reject the change.

## Do not
Accept large unreviewed changes, add dependencies without a reason, or hardcode
sample answers.
