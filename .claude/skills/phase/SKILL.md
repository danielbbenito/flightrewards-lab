---
name: phase
description: Run one roadmap phase (or a big slice of one) of FlightRewards Lab end to end - plan, tests first, build, verify, teach, record, commit. Use when Daniel says "next phase", "continue the project", or names a phase number.
---

# Phase routine

One phase per session. If this session already finished a phase, stop and tell Daniel to start a new session (fresh context = better quality, fewer tokens).

## 1. Load only what you need
- Read `CLAUDE.md` (auto-loaded) and `docs/PROGRESS.md` (current phase + next step).
- Read only the `docs/PROJECT_BRIEF.md` section for this phase, and only the source files this phase touches. No codebase tours, no web research unless a fact is genuinely unknown.

## 2. Plan before code (big tasks only)
For a phase or anything touching 3+ files, write a short plan first and get Daniel's OK:
objective → files new/changed → dependencies (justify any new one) → DB changes → request flow → how it will be verified → which 1–2 new concepts Daniel will learn.
Skip the plan for small edits (typos, renames, one-line fixes).

## 3. Tests first, then implement
- Write the tests for the important behaviour first (validation rules, SQL filters, status codes), watch them fail, then implement until they pass. Don't test every line.
- Test runner: Node's built-in `node --test` (no extra dependency) unless the brief/Daniel decides otherwise.
- Keep code minimal: no layers, helpers or options the phase doesn't need.

## 4. Verify (required before saying "done")
- From the project root: `.\scripts\verify.ps1` must print "All checks passed." (types for both apps, tests, 3 services running, health OK).
- Exercise the new feature for real: curl/Invoke-RestMethod the endpoint (good AND bad input), or for UI changes open http://localhost:5173 in the browser pane and screenshot.
- Report written vs executed vs verified separately. Never claim a check you didn't run.

## 5. Teach the actual code
Plain definition → Unity/C# comparison (and where it breaks) → why we need it → walk the real code path. Max 1–2 new concepts. Explain any new term the moment it appears.

## 6. Record
- `docs/PROGRESS.md`: replace the "Current phase" block (files, decisions, verified results, next step). Keep the file short; git holds history.
- `docs/ARCHITECTURE.md`: fix anything the phase made untrue.
- Cheat sheet: add only things actually built/used to `docs/CHEATSHEET.md`, then regenerate the HTML: `node scripts/cheatsheet-html.mjs docs/CHEATSHEET.md docs/cheatsheet.html`. Sync the Google Doc copy only when Daniel asks.

## 7. Review and commit
- Optional for larger phases: run the pre-installed `/code-review` (bugs) or `/simplify` (bloat) on the diff before committing.
- Small logical commits (feat / fix / docs / chore), never one giant commit.

## 8. Close
End the reply with 1–2 questions about what was just built (see CLAUDE.md), and say: "Next phase → new session."
